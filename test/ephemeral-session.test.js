// Ephemeral quantum sessions: hybrid X25519 + ML-KEM-768 handshake, HKDF key schedule, symmetric ratchet, rotation, burn, runes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadCore } from '../tools/app-local.mjs';

const V = loadCore();
const J = (o) => JSON.parse(JSON.stringify(o)); // state must survive save()/load() as JSON
function pair() {
  const a = V.sesNew(); const b = V.sesAccept(null, J(a.wire)); assert.ok(b);
  assert.equal(V.sesFinish(a.state, J(b.wire)), true);
  return { A: J(a.state), B: J(b.state) };
}

test('session: both sides derive the same chains (A send = B receive) and identical 6-rune string', () => {
  const { A, B } = pair();
  assert.equal(A.cur.cs, B.cur.cr); assert.equal(A.cur.cr, B.cur.cs); assert.equal(A.cur.root, B.cur.root); assert.notEqual(A.cur.cs, A.cur.cr);
  const ra = V.sesRunes(A), rb = V.sesRunes(B);
  assert.equal(ra, rb); assert.equal([...ra].length, V.SES_RUNES);
  assert.ok([...ra].every((r) => V.FUTHARK24.includes(r)));
  assert.equal(A.pend, null);
});

test('session: rune determinism, and a different session gives different runes', () => {
  const { A } = pair(), { A: A2 } = pair();
  assert.equal(V.sesRunes(A), V.sesRunes(J(A)));
  assert.notEqual(A.cur.th, A2.cur.th);
});

test('session: messages both ways; ratchet advances so each message key is single-use', () => {
  const { A, B } = pair();
  for (let i = 0; i < 5; i++) {
    const before = A.cur.cs, w = V.sesEncrypt(A, 'hi ' + i);
    assert.notEqual(A.cur.cs, before); assert.equal(w.n, i);
    assert.equal(V.sesDecrypt(B, J(w)), 'hi ' + i);
    assert.throws(() => V.sesDecrypt(B, J(w)), /replayed/); // key already used and erased
    assert.equal(V.sesDecrypt(A, J(V.sesEncrypt(B, 're ' + i))), 're ' + i);
  }
});

test('session: forward secrecy — the current chain key cannot open earlier messages', () => {
  const { A, B } = pair();
  const old = V.sesEncrypt(A, 'secret'); V.sesDecrypt(B, J(old));
  const leaked = J(B); // attacker steals B's state after the fact
  assert.throws(() => V.sesDecrypt(leaked, J(old)));
});

test('session: out-of-order delivery and tampering', () => {
  const { A, B } = pair();
  const ws = [0, 1, 2, 3].map((i) => V.sesEncrypt(A, 'm' + i));
  assert.equal(V.sesDecrypt(B, J(ws[2])), 'm2'); assert.equal(V.sesDecrypt(B, J(ws[0])), 'm0');
  assert.equal(V.sesDecrypt(B, J(ws[3])), 'm3'); assert.equal(V.sesDecrypt(B, J(ws[1])), 'm1');
  const t = J(V.sesEncrypt(A, 'x')); const c = V.b64uDec(t.c); c[3] ^= 1; t.c = V.b64u(c);
  const snap = JSON.stringify(B); assert.throws(() => V.sesDecrypt(B, t)); assert.equal(JSON.stringify(B), snap, 'failed decrypt must not change state');
  const big = J(V.sesEncrypt(A, 'y')); big.n += V.SES_MAX_SKIP + 5; assert.throws(() => V.sesDecrypt(B, big), /skipped/);
});

test('session: rotation changes keys and runes, mixes the old root, and old-epoch stragglers still open', () => {
  const { A, B } = pair();
  const r0 = V.sesRunes(A), straggler = V.sesEncrypt(B, 'late');
  const init = V.sesRotate(B); assert.equal(init.ep, 1);
  const acc = V.sesAccept(A, J(init)); assert.ok(acc);
  assert.equal(V.sesFinish(B, J(acc.wire)), true);
  assert.equal(A.cur.ep, 1); assert.equal(B.cur.ep, 1); assert.equal(A.cur.root, B.cur.root);
  assert.notEqual(V.sesRunes(A), r0); assert.equal(V.sesRunes(A), V.sesRunes(B));
  assert.equal(V.sesDecrypt(A, J(straggler)), 'late');
  assert.equal(V.sesDecrypt(B, J(V.sesEncrypt(A, 'new epoch'))), 'new epoch');
  assert.equal(V.sesAccept(A, J(init)), null, 'replayed rotation is ignored');
});

test('session: simultaneous start / rotation resolve to one initiator', () => {
  const a = V.sesNew(), b = V.sesNew();
  const ra = V.sesAccept(a.state, J(b.wire)), rb = V.sesAccept(b.state, J(a.wire));
  assert.ok((ra === null) !== (rb === null), 'exactly one side accepts');
  const { A, B } = pair(); const ia = V.sesRotate(A), ib = V.sesRotate(B);
  const xa = V.sesAccept(A, J(ib)), xb = V.sesAccept(B, J(ia));
  assert.ok((xa === null) !== (xb === null));
  if (xa) { assert.ok(V.sesFinish(B, J(xa.wire))); } else { assert.ok(V.sesFinish(A, J(xb.wire))); }
  assert.equal(V.sesRunes(A), V.sesRunes(B));
});

test('session: burn wipes every key and the chat cannot be read afterwards', () => {
  const { A, B } = pair();
  const w = V.sesEncrypt(A, 'burn me');
  assert.equal(V.sesBurn(B), null);
  assert.deepEqual(Object.keys(B), ['burned']);
  assert.ok(!/[0-9a-f]{64}/.test(JSON.stringify(B)), 'no key material left');
  assert.throws(() => V.sesDecrypt(B, J(w)));
  assert.equal(V.sesRunes(B), '');
  assert.throws(() => V.sesEncrypt(B, 'x'));
});

test('session: handshake travels inside a normal signed PQ envelope', () => {
  const skA = V.rnd(32), skB = V.rnd(32), cB = V.myContact(skB);
  const a = V.sesNew();
  const pkt = V.sealEnvelope({ k: 'ses', f: 'x', ts: 1, ...a.wire }, skA, cB);
  const o = V.openEnvelope(pkt, skB);
  assert.equal(o.body.k, 'ses'); assert.equal(o.sig.ok, true);
  assert.ok(V.sesAccept(null, o.body));
});
