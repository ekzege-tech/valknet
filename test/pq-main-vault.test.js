// Main vault (the user's own balance lives in a WinterWallet vault): key schedule, one-time-key safety (a failed spend is
// re-sent byte-for-byte, never re-signed), vault→vault payment instructions, faucet/swap routing into the vault.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadCore } from '../tools/app-local.mjs';

const V = loadCore();
const hex = (b) => Buffer.from(b).toString('hex');
const SK = new Uint8Array(32).fill(7);

/** Minimal fake Solana RPC holding one vault account; `failNext` makes the next sendTransaction throw (network error). */
function fakeChain(v, startPos = 1) {
  const st = { pos: startPos, sent: [], failNext: 0, lamports: { } };
  const acctData = () => { const d = V.cat(v.id, V.vaultKeyAt(v, st.pos).root, Uint8Array.of(255)); return Buffer.from(d).toString('base64'); };
  V.APP.sleep = async () => {};
  V.APP.fetch = async (_u, init) => {
    const { method, params } = JSON.parse(init.body); let result;
    if (method === 'getLatestBlockhash') result = { value: { blockhash: V.b58enc(new Uint8Array(32).fill(st.sent.length + 1)), lastValidBlockHeight: 1 } };
    else if (method === 'getAccountInfo') result = { value: params[0] === v.address ? { owner: V.WINTER_PROGRAM, lamports: 5000000, data: [acctData(), 'base64'] } : null };
    else if (method === 'getBalance') result = { value: st.lamports[params[0]] ?? 1000000000 };
    else if (method === 'getSignatureStatuses') result = { value: [{ confirmationStatus: 'confirmed', err: null }] };
    else if (method === 'sendTransaction') {
      if (st.failNext) { st.failNext--; return { ok: true, json: async () => ({ error: { message: 'network blip' } }) }; }
      const raw = Buffer.from(params[0], 'base64'); st.sent.push(raw);
      if (raw.includes(Buffer.from(V.WINTER_PROGRAM_BYTES || V.b58dec(V.WINTER_PROGRAM))) && raw.length > 900) { // an Advance landed
        if (!raw.includes(Buffer.from(V.vaultKeyAt(v, st.pos + 1).root))) st.bad = (st.bad || 0) + 1; // signed with a key that is not the current one
        st.pos++;
      }
      result = 'sig';
    } else throw new Error('unexpected rpc ' + method);
    return { ok: true, json: async () => ({ result }) };
  };
  return st;
}

test('main-vault: deterministic, distinct from stealth vaults, every position derivable by the owner only', () => {
  const a = V.mainVaultOf(SK), b = V.mainVaultOf(SK), c = V.mainVaultOf(new Uint8Array(32).fill(8));
  assert.equal(a.address, b.address); assert.notEqual(a.address, c.address); assert.ok(a.main);
  assert.equal(a.ata, V.ataOf(a.address, V.APP.mint));
  const roots = new Set([0, 1, 2, 3, 40].map((k) => hex(V.vaultKeyAt(a, k).root))); assert.equal(roots.size, 5);
  assert.equal(hex(V.vaultKeyAt(a, 0).root), hex(a.id));
  const f = V.vaultFindPositionHint(a, V.vaultKeyAt(a, 70).root, 68); assert.equal(f.k, 70);
  assert.equal(V.vaultFindPositionHint(a, V.vaultKeyAt(a, 7).root, 1).k, 7);
});

test('main-vault: a failed spend is persisted and replayed byte-for-byte — a WOTS key never signs two messages', async () => {
  const v = V.mainVaultOf(SK), chain = fakeChain(v, 3), fee = V.edKeypair(new Uint8Array(32).fill(1));
  const st = { pos: 3, pending: null }; const saved = [];
  const persist = (s) => saved.push(JSON.parse(JSON.stringify(s)));
  const to1 = V.edKeypair(new Uint8Array(32).fill(2)).address, to2 = V.edKeypair(new Uint8Array(32).fill(3)).address;
  chain.failNext = 1;
  await assert.rejects(V.vaultExec(v, st, [V.winterWithdrawIx(v.address, to1, 1000n)], { feeKp: fee, persist }));
  assert.equal(st.pending.pos, 3); assert.ok(saved.some((s) => s.pending && s.pending.pos === 3), 'persisted before sending');
  const pendingData = Buffer.from(V.b64uDec(st.pending.ix.d));
  // the user now tries a DIFFERENT spend; the old signed one must go out first, unchanged, then the new one at the next key
  const r = await V.vaultRun(v, st, () => [V.winterWithdrawIx(v.address, to2, 2000n)], { feeKp: fee, persist });
  assert.equal(r.txs.length, 2); assert.equal(r.txs[0].replayed, true); assert.equal(r.txs[1].replayed, false);
  assert.ok(chain.sent[0].includes(pendingData), 'replayed exactly the persisted signed instruction');
  assert.ok(!chain.sent[1].includes(pendingData));
  assert.equal(st.pos, 5); assert.equal(st.pending, null); assert.equal(chain.pos, 5);
  // the new spend carries a different WOTS signature (key 4), never a second signature from key 3
  assert.ok(!chain.sent[1].includes(pendingData.subarray(1, 769)));
});

test('main-vault: stale hint and chain moved — position is found from the chain root, pending for another key is dropped', async () => {
  const v = V.mainVaultOf(SK), chain = fakeChain(v, 9), fee = V.edKeypair(new Uint8Array(32).fill(1));
  const st = { pos: 2, pending: { pos: 4, ix: { p: V.WINTER_PROGRAM, k: [], d: '' }, pre: [] } };
  const r = await V.vaultExec(v, st, [], { feeKp: fee });
  assert.equal(r.replayed, false); assert.equal(st.pos, 10); assert.equal(chain.pos, 10);
});

test('main-vault: vault→vault payment moves VALK main.ata → recipient stealth-vault ata, change stays in the vault', async () => {
  const me = V.mainVaultOf(SK), rsk = new Uint8Array(32).fill(9), rcpt = V.myContact(rsk);
  const pqMeta = rcpt.metaPQ || rcpt.meta; assert.ok(pqMeta.startsWith('valk-stealth-pq:'));
  const s = V.stealthCreatePQ(pqMeta), rv = V.vaultOf(s.vseed);
  const ix = V.vaultAdvanceIx(me, V.vaultKeyAt(me, 1), V.vaultKeyAt(me, 2).root, [V.vaultTokenTransfer(me.ata, rv.ata, me.address, 5n)]);
  const accts = ix.keys.map((k) => k.pubkey);
  assert.ok(accts.includes(me.ata) && accts.includes(rv.ata)); assert.ok(!accts.includes(s.address), 'one-time Ed25519 address is not involved');
  // the recipient opens the cheque and derives the same vault; sweeping into its own main vault is an owner-key Advance
  const note = V.buildNote({ E: s.E, ct: s.ct, address: s.address, mint: V.APP.mint, amount: '5', memo: '', sig: null, vault: rv.address });
  const opened = V.stealthOpenNote(note, rsk); assert.equal(V.vaultOf(opened.vseed).address, rv.address);
  const rMain = V.mainVaultOf(rsk), ov = V.vaultOf(opened.vseed, rsk);
  const sweep = V.vaultAdvanceIx(ov, V.vaultKeyAt(ov, 1), V.vaultKeyAt(ov, 2).root, [V.vaultTokenTransfer(ov.ata, V.ataOf(rMain.address, V.APP.mint), ov.address, 5n), V.vaultCloseToken(ov.ata, rMain.address, ov.address), V.winterCloseIx(ov.address, rMain.address)]);
  assert.ok(sweep.data.length < 1232 - 300, 'fits in a transaction');
});

test('main-vault: faucet and swap can route VALK straight to the vault token account', () => {
  const user = V.edKeypair(new Uint8Array(32).fill(4)).address, faucet = V.edKeypair(new Uint8Array(32).fill(5)).address, vault = V.mainVaultOf(SK).address;
  const ixs = V.sponsoredFaucetIxs(user, faucet, 10n, 6n, vault);
  const all = ixs.flatMap((i) => i.keys.map((k) => k.pubkey));
  assert.ok(all.includes(V.ataOf(vault, V.APP.mint))); assert.ok(!all.includes(V.ataOf(user, V.APP.mint)));
  const sw = V.swapIxs(user, faucet, 'SOL', 1000000n, vault).flatMap((i) => i.keys.map((k) => k.pubkey));
  assert.ok(sw.includes(V.ataOf(vault, V.APP.mint))); assert.ok(!sw.includes(V.ataOf(user, V.APP.mint)));
  const p = V.parseSwapRequest({ action: 'swap', address: user, symbol: 'SOL', blockhash: V.b58enc(new Uint8Array(32).fill(1)), amount: '1000000', dest: vault });
  assert.equal(p.dest, vault);
  assert.throws(() => V.parseSwapRequest({ action: 'swap', address: user, symbol: 'SOL', blockhash: V.b58enc(new Uint8Array(32).fill(1)), amount: '1000000', dest: 'nope' }));
});

test('rpc: HTTP 429 from the public RPC is retried with backoff, then succeeds', async () => {
  let n = 0; V.APP.sleep = async () => {};
  V.APP.fetch = async () => (++n < 3 ? { ok: false, status: 429, json: async () => ({}) } : { ok: true, status: 200, json: async () => ({ result: 42 }) });
  assert.equal(await V.rpc('getSlot'), 42); assert.equal(n, 3);
  n = -100; await assert.rejects(V.rpc('getSlot'), /429/);
});

test('lock: secrets at rest are AES-GCM sealed under a PBKDF2 password key; wrong password, tampering and silly parameters fail', async () => {
  const S = { sk: 'valk-sk:secret', sol: 'base58secret', contacts: { a: 1 } };
  const { blob, key, salt, iter } = await V.lockWithPassword(S, 'correct horse', 100000);
  assert.ok(V.isLockBlob(blob)); assert.ok(!JSON.stringify(blob).includes('secret'));
  const o = await V.unlockWithPassword(blob, 'correct horse'); assert.deepEqual(JSON.parse(JSON.stringify(o.obj)), S);
  await assert.rejects(V.unlockWithPassword(blob, 'wrong'), /Wrong password/);
  const t = { ...blob, ct: (blob.ct[0] === 'A' ? 'B' : 'A') + blob.ct.slice(1) }; // flip the first char: trailing base64 chars may carry unused padding bits (flaky before) await assert.rejects(V.unlockWithPassword(t, 'correct horse'), /Wrong password/);
  await assert.rejects(V.unlockWithPassword({ ...blob, iter: 10 }, 'correct horse'), /parameters/);
  const again = await V.sealJson(key, salt, iter, { ...S, more: 1 }); assert.notEqual(again.iv, blob.iv, 'fresh IV per save');
  assert.equal((await V.unlockWithPassword(again, 'correct horse')).obj.more, 1);
});

test('wots: fast hash chain == generic SHA-256 iteration; keys are cached', () => {
  const x = new Uint8Array(32).map((_, i) => i * 7); let c = x; for (let i = 0; i < 9; i++) c = V.sha256(c);
  const v = V.mainVaultOf(new Uint8Array(32).fill(11));
  const t0 = performance.now(); V.vaultKeyAt(v, 3); const t1 = performance.now(); V.vaultKeyAt(v, 3); const t2 = performance.now();
  assert.ok(t2 - t1 < (t1 - t0) / 5, 'cached');
  const k = V.wotsKey(new Uint8Array(32).fill(1)); assert.equal(k.pk.length, 24);
  assert.equal(hex(V.wotsChain(x, 9)), hex(c)); assert.equal(hex(V.wotsChain(x, 0)), hex(x)); assert.equal(hex(V.wotsChain(x, 1)), hex(V.sha256(x)));
});

test('vault ops are serialized: a background top-up racing a payment never signs twice with one WOTS key', async () => {
  const v = V.mainVaultOf(SK), chain = fakeChain(v, 5), fee = V.edKeypair(new Uint8Array(32).fill(1));
  const st = { pos: 5, pending: null }, to = V.edKeypair(new Uint8Array(32).fill(2)).address;
  const stale = await V.vaultAccount(v.address); stale._ops = st._ops || 0; // prefetched before the other op
  const a = V.vaultExec(v, st, [V.winterWithdrawIx(v.address, to, 1n)], { feeKp: fee });
  const b = V.vaultExec(v, st, [V.winterWithdrawIx(v.address, to, 2n)], { feeKp: fee, acct: stale });
  const [ra, rb] = await Promise.all([a, b]);
  assert.equal(ra.position, 6); assert.equal(rb.position, 7); assert.equal(chain.pos, 7);
  assert.ok(!chain.bad, 'every Advance used the current one-time key exactly once');
});

test('vault: a chain view lagging behind our own last spend is waited out, never re-signed with the used key', async () => {
  const v = V.mainVaultOf(SK), chain = fakeChain(v, 3), fee = V.edKeypair(new Uint8Array(32).fill(1));
  const st = { pos: 4, pending: null }; let reads = 0; const f0 = V.APP.fetch;
  V.APP.fetch = async (u, init) => { const m = JSON.parse(init.body).method; if (m === 'getAccountInfo' && ++reads === 3) chain.pos = 4; return f0(u, init); };
  const r = await V.vaultExec(v, st, [], { feeKp: fee });
  assert.equal(r.position, 5); assert.ok(reads >= 3); assert.ok(!chain.bad);
  chain.pos = 2; await assert.rejects(V.vaultExec(v, { pos: 9, pending: null }, [], { feeKp: fee, staleWaitMs: 1 }), /settling/);
});
