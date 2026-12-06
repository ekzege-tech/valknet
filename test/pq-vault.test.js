// PQ vault: Winternitz (WOTS) keys/signatures in app/core.js must match Blueshift's winterwallet-core (Rust) bit-for-bit,
// and the stealth → vault key schedule must give the sender and the recipient the same vault, with owner-only rotation keys.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadCore } from '../tools/app-local.mjs';

const V = loadCore();
const hx = (h) => Uint8Array.from(Buffer.from(h, 'hex'));
const hex = (b) => Buffer.from(b).toString('hex');
const fx = (n) => JSON.parse(fs.readFileSync(new URL(`./fixtures/${n}`, import.meta.url), 'utf8'));
const session = fx('winterwallet-signing-session.json'), tokenFx = fx('winterwallet-advance-token-transfer.json');
const sha = (b) => new Uint8Array(Buffer.from(V.sha256(b)));

test('pq-vault: WOTS recover + merklize == winterwallet-core golden signing session (4 positions)', () => {
  for (const s of session.sessions) {
    const pk = V.wotsRecover(hx(s.signature), null, hx(s.digest));
    assert.equal(hex(V.wotsMerklize(pk)), s.current_root, 'position ' + s.position);
  }
});

test('pq-vault: Advance preimage + payload encoding == winterwallet client (withdraw/token/close sessions)', () => {
  for (const s of session.sessions.filter((x) => x.payload)) {
    const parts = [new TextEncoder().encode('WINTERWALLET_ADVANCE'), hx(session.wallet_id), hx(s.current_root), hx(s.new_root), ...s.passthrough_accounts.map((a) => V.b58dec(a.pubkey)), hx(s.payload)];
    assert.equal(hex(V.sha256(V.cat(...parts))), s.digest, 'position ' + s.position);
  }
  // rebuild the token-transfer session with our instruction builder
  const s = session.sessions.find((x) => x.position === 2), v = { id: hx(session.wallet_id), address: session.wallet_pda };
  const dummy = { root: hx(s.current_root), sk: Array.from({ length: 24 }, () => new Uint8Array(32)) };
  const ix = V.vaultAdvanceIx(v, dummy, hx(s.new_root), [V.vaultTokenTransfer(session.source_ata, session.destination_ata, session.wallet_pda, BigInt(session.token_amount), session.token_program)]);
  assert.equal(hex(ix.data.subarray(1 + 768 + 32)), s.payload);
  assert.deepEqual([...ix.keys.slice(1).map((k) => k.pubkey)], s.passthrough_accounts.map((a) => a.pubkey));
  assert.equal(hex(V.sha256(V.cat(...ix.parts))), s.digest);
  assert.equal(ix.data.length, tokenFx.advance_instruction_data_len);
});

test('pq-vault: PDA derivation == winterwallet find_wallet_address', () => {
  assert.equal(V.vaultPda(hx(session.wallet_id)), session.wallet_pda);
  assert.equal(V.vaultPda(hx(tokenFx.wallet_id)), tokenFx.wallet_pda);
  assert.equal(V.WINTER_PROGRAM, 'winter5vMwvf51xrSVPTxbAAD6qiSTmPeRTSizMCQCa');
});

test('pq-vault: WOTS sign/verify round-trip, wrong message or tampered signature fails, 768-byte signature', () => {
  const k = V.wotsKey(V.rnd(32)), m = [new TextEncoder().encode('hello'), V.rnd(40)];
  const sig = V.wotsSign(k, m);
  assert.equal(sig.length, 768); assert.equal(V.WOTS_SIG_LEN, 768);
  assert.ok(V.wotsVerify(sig, m, k.root));
  assert.ok(!V.wotsVerify(sig, [new TextEncoder().encode('hellp'), m[1]], k.root));
  const bad = sig.slice(); bad[5] ^= 1; assert.ok(!V.wotsVerify(bad, m, k.root));
  assert.ok(!V.wotsVerify(sig.subarray(0, 700), m, k.root));
});

test('pq-vault: sender and recipient derive the same vault from a PQ cheque; owner keys need the identity secret', () => {
  const sk = V.rnd(32), meta = V.metaPQOf(sk), s = V.stealthCreatePQ(meta), v = V.vaultOf(s.vseed);
  const note = V.buildNote({ E: s.E, ct: s.ct, address: s.address, mint: V.VALK_MINT, amount: '1000000000', memo: 'pq', sig: null, vault: v.address });
  const opened = V.stealthOpenNote(note, sk);
  assert.equal(opened.note.vault, v.address);
  const mine = V.vaultOf(opened.vseed, sk);
  assert.equal(mine.address, v.address); assert.equal(hex(mine.id), hex(v.id));
  assert.equal(hex(V.vaultKeyAt(mine, 1).root), hex(V.vaultKeyAt(v, 1).root), 'claim key shared with the sender');
  assert.throws(() => V.vaultKeyAt(v, 2), /owner secret/);
  const other = V.vaultOf(opened.vseed, V.rnd(32));
  assert.notEqual(hex(V.vaultKeyAt(mine, 2).root), hex(V.vaultKeyAt(other, 2).root));
  assert.throws(() => V.stealthOpenNote(note, V.rnd(32)));
  // the vault PDA is off-curve: no Ed25519 private key exists for it
  assert.equal(V.isOnCurve(V.b58dec(v.address)), false);
});

test('pq-vault: Initialize instruction proves the id (recovered root == id) and commits root(position 1)', () => {
  const v = V.vaultOf(V.rnd(32)), payer = V.edKeypair(V.rnd(32)).address, ix = V.vaultInitIx(payer, v);
  assert.equal(ix.data[0], 0); assert.equal(ix.data.length, 1 + 768 + 32);
  const pk = V.wotsRecover(ix.data.slice(1, 769), [new TextEncoder().encode('WINTERWALLET_INITIALIZE')]);
  assert.equal(hex(V.wotsMerklize(pk)), hex(v.id));
  assert.equal(hex(ix.data.slice(769)), hex(V.vaultKeyAt(v, 1).root));
  assert.deepEqual([...ix.keys.map((k) => k.pubkey)], [payer, v.address, '11111111111111111111111111111111']);
});

test('pq-vault: Advance verifies against the current root and fits a legacy transaction (≤ 1232 B) with transfer + close', () => {
  const sk = V.rnd(32), v = V.vaultOf(V.rnd(32), sk), cur = V.vaultKeyAt(v, 1), next = V.vaultKeyAt(v, 2), fee = V.edKeypair(V.rnd(32)), dest = V.edKeypair(V.rnd(32)).address;
  const inner = [V.vaultTokenTransfer(v.ata, V.ataOf(dest), v.address, 5n), V.vaultCloseToken(v.ata, dest, v.address)];
  const ix = V.vaultAdvanceIx(v, cur, next.root, inner);
  assert.ok(V.wotsVerify(ix.sig, ix.parts, cur.root));
  assert.ok(!V.wotsVerify(ix.sig, ix.parts, next.root));
  const tx = V.signTx(fee.address, [V.IX.computeLimit(700000), { programId: ix.programId, keys: ix.keys, data: ix.data }], '11111111111111111111111111111111', [fee]);
  assert.ok(tx.raw.length <= 1232, 'tx ' + tx.raw.length);
  // the vault never signs at the transaction level — only the fee payer does
  assert.equal(tx.raw[0], 1);
  assert.ok(ix.keys.every((k) => !k.isSigner));
});

test('pq-vault: position finder walks claim key → owner-only keys', () => {
  const sk = V.rnd(32), v = V.vaultOf(V.rnd(32), sk);
  assert.equal(V.vaultFindPosition(v, V.vaultKeyAt(v, 1).root).k, 1);
  assert.equal(V.vaultFindPosition(v, V.vaultKeyAt(v, 3).root, 4).k, 3);
  assert.equal(V.vaultFindPosition(v, V.rnd(32), 3), null);
  assert.equal(V.vaultFindPosition(V.vaultOf(v.seed), V.vaultKeyAt(v, 2).root), null, 'sender cannot reach owner positions');
});

test('pq-vault: notes without a PQ cheque cannot carry a vault field', () => {
  assert.throws(() => V.buildNote({ E: V.rnd(32), address: V.edKeypair(V.rnd(32)).address, mint: V.VALK_MINT, amount: '1', memo: '', vault: V.edKeypair(V.rnd(32)).address }), /PQ/);
  const bad = JSON.stringify({ v: 1, k: 'valk-stealth/1', e: V.b58enc(V.rnd(32)), a: V.edKeypair(V.rnd(32)).address, m: V.VALK_MINT, n: '1', d: 9, x: '', s: null, c: 'devnet', w: V.edKeypair(V.rnd(32)).address });
  assert.throws(() => V.parseNote(bad));
});
