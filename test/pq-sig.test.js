// Hybrid Ed25519 + ML-DSA-65 identity signatures: vendored noble ML-DSA in app/core.js == npm @noble/post-quantum,
// signed chat/cheque envelopes, key pinning signals, rune fingerprint v2 and the hybrid-signed relay registry.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ml_dsa65 } from '@noble/post-quantum/ml-dsa.js';
import { loadCore } from '../tools/app-local.mjs';
import { RELAY_MAX_BYTES } from '../relay/relay-core.mjs';
import { signRegistry, verifyRegistryPq, corePqHash } from '../tools/registry-sign.mjs';
import crypto from 'node:crypto';

const V = loadCore();
const u8 = (b) => new Uint8Array(b);
const enc = (s) => new TextEncoder().encode(s);

test('pq-sig: vendored ML-DSA-65 == @noble/post-quantum (same keys from seed, cross-verify both ways)', () => {
  const seed = crypto.randomBytes(32), a = V.MLDSA.keygen(u8(seed)), b = ml_dsa65.keygen(u8(seed));
  assert.equal(Buffer.from(a.publicKey).toString('hex'), Buffer.from(b.publicKey).toString('hex'));
  assert.equal(a.publicKey.length, 1952);
  const m = enc('ᚠ valknet'), s1 = V.MLDSA.sign(m, a.secretKey), s2 = ml_dsa65.sign(m, b.secretKey);
  assert.equal(s1.length, 3309);
  assert.ok(ml_dsa65.verify(u8(s1), m, b.publicKey)); assert.ok(V.MLDSA.verify(s2, m, a.publicKey));
  assert.ok(!ml_dsa65.verify(u8(s1), enc('ᚠ valknef'), b.publicKey));
});

test('pq-sig: hybrid signature needs BOTH Ed25519 and ML-DSA-65 halves; key id binds the blob', () => {
  const sid = V.sigIdOf(V.rnd(32)), m = enc('hello');
  assert.equal(sid.pk.length, V.SIGPK_LEN); assert.equal(sid.pk.length, 32 + 1952);
  const sig = V.hybridSign(sid, m); assert.equal(sig.length, V.HSIG_LEN);
  assert.ok(V.hybridVerify(sid.pk, m, sig));
  const badEd = sig.slice(); badEd[3] ^= 1; assert.ok(!V.hybridVerify(sid.pk, m, badEd), 'Ed25519 half tampered');
  const badPq = sig.slice(); badPq[100] ^= 1; assert.ok(!V.hybridVerify(sid.pk, m, badPq), 'ML-DSA half tampered');
  const other = V.sigIdOf(V.rnd(32)), mixed = V.cat(sig.subarray(0, 64), V.hybridSign(other, m).subarray(64));
  assert.ok(!V.hybridVerify(sid.pk, m, mixed));
  assert.ok(!V.hybridVerify(sid.pk, enc('hellp'), sig));
  assert.equal(Buffer.from(V.sigPkHash(sid.pk)).toString('hex'), Buffer.from(sid.h).toString('hex'));
  assert.equal(Buffer.from(V.sigIdOf(V.secretOf ? V.rnd(32) : V.rnd(32)).h).length, 32);
});

test('pq-sig: envelopes are hybrid-signed; pinned key without pk, unknown key, ack of my key', () => {
  const a = V.rnd(32), b = V.rnd(32), A = V.myContact(a), B = V.myContact(b), sa = V.sigIdOf(a), sb = V.sigIdOf(b);
  const p1 = V.sealEnvelope({ k: 'msg', b: 'hail', f: A.id, ts: 1 }, a, B);
  const o1 = V.openEnvelope(p1, b);
  assert.equal(o1.body.b, 'hail'); assert.equal(o1.body.a, undefined);
  assert.equal(o1.sig.ok, true); assert.equal(o1.sig.h, V.hexOf(sa.h)); assert.equal(o1.sig.ackMine, false);
  // second message: pk omitted (peer acknowledged), acknowledges B's key
  const p2 = V.sealEnvelope({ k: 'msg', b: 'again', f: A.id, ts: 2 }, a, B, { peerSigH: sb.h, includePk: false });
  assert.ok(p2.length < p1.length);
  assert.equal(V.openEnvelope(p2, b).sig.ok, null, 'unknown key without pinning');
  const o2 = V.openEnvelope(p2, b, { pkOf: (h) => (h === o1.sig.h ? o1.sig.pk : null) });
  assert.equal(o2.sig.ok, true); assert.equal(o2.sig.ackMine, true);
  // an impostor signs with its own key: verifies, but under a different key id than the pinned one
  const evil = V.rnd(32), o3 = V.openEnvelope(V.sealEnvelope({ k: 'msg', b: 'pay me', f: A.id, ts: 3 }, evil, B), b);
  assert.equal(o3.sig.ok, true); assert.notEqual(o3.sig.h, o1.sig.h);
});

test('pq-sig: a signature cannot be lifted onto another body or recipient', () => {
  const a = V.rnd(32), b = V.rnd(32), c = V.rnd(32), A = V.myContact(a), B = V.myContact(b), C = V.myContact(c);
  const o = V.openEnvelope(V.sealEnvelope({ k: 'msg', b: 'x', f: A.id, ts: 1 }, a, B), b);
  const sid = V.sigIdOf(a), body = JSON.stringify({ v: 1, k: 'msg', b: 'x', f: A.id, ts: 1 });
  const sig = V.hybridSign(sid, V.envelopeSigMsg(A.route.x, B.route.x, body, sid.h, null));
  assert.ok(V.hybridVerify(sid.pk, V.envelopeSigMsg(A.route.x, B.route.x, body, sid.h, null), sig));
  assert.ok(!V.hybridVerify(sid.pk, V.envelopeSigMsg(A.route.x, C.route.x, body, sid.h, null), sig), 'other recipient');
  assert.ok(!V.hybridVerify(sid.pk, V.envelopeSigMsg(A.route.x, B.route.x, body.replace('"x"', '"y"'), sid.h, null), sig), 'other body');
  assert.equal(o.sig.ok, true);
});

test('pq-sig: signed cheque envelope (with public key) stays under the relay size limit', () => {
  const a = V.rnd(32), b = V.rnd(32), A = V.myContact(a), B = V.myContact(b), s = V.stealthCreatePQ(B.meta);
  const note = V.buildNote({ E: s.E, ct: s.ct, address: s.address, mint: V.VALK_MINT, amount: '1000000000', memo: 'x'.repeat(90), sig: V.b58enc(V.rnd(64)), vault: V.vaultOf(s.vseed).address });
  const p = V.sealEnvelope({ k: 'cheque', note, f: A.id, ts: Date.now(), exp: Date.now() + 1000 }, a, B);
  assert.ok(Buffer.byteLength(p) < RELAY_MAX_BYTES, `${Buffer.byteLength(p)} B`);
  assert.equal(V.openEnvelope(p, b).sig.ok, true);
});

test('pq-sig: longest chat message (2000 runes) still fits the relay: the public key is dropped if needed', () => {
  const a = V.rnd(32), b = V.rnd(32), A = V.myContact(a), B = V.myContact(b);
  const p = V.sealEnvelope({ k: 'msg', b: 'ᚠ'.repeat(2000), f: A.id, ts: Date.now() }, a, B);
  assert.ok(Buffer.byteLength(p) <= RELAY_MAX_BYTES, `${Buffer.byteLength(p)} B`);
  const o = V.openEnvelope(p, b); assert.equal(o.body.b.length, 2000); assert.equal(o.sig.ok, null, 'key omitted, not pinned');
  const sid = V.sigIdOf(a); assert.equal(V.openEnvelope(p, b, { pkOf: (h) => (h === V.hexOf(sid.h) ? V.b64u(sid.pk) : null) }).sig.ok, true);
});

test('pq-sig: legacy unsigned envelopes still open (sig = null)', () => {
  const a = V.rnd(32), b = V.rnd(32), B = V.myContact(b);
  const p = V.encryptPacketPQ(JSON.stringify({ v: 1, k: 'msg', b: 'old', ts: 1 }), a, B.route).packet;
  const o = V.openEnvelope(p, b); assert.equal(o.body.b, 'old'); assert.equal(o.sig, null);
});

test('pq-sig: rune fingerprint v2 covers both signing-key ids, symmetric, v1 unchanged without them', () => {
  const a = V.myContact(V.rnd(32)).route, b = V.myContact(V.rnd(32)).route, ha = V.rnd(32), hb = V.rnd(32);
  const v1 = V.runeFingerprint(a, b), v2 = V.runeFingerprint({ ...a, sigH: ha }, { ...b, sigH: hb });
  assert.equal(V.runeFingerprint(b, a), v1);
  assert.equal(V.runeFingerprint({ ...b, sigH: hb }, { ...a, sigH: ha }), v2);
  assert.notEqual(v1, v2);
  assert.equal(V.runeFingerprint({ ...a, sigH: ha }, b), v1, 'v2 only when both ids are known');
  assert.notEqual(V.runeFingerprint({ ...a, sigH: V.rnd(32) }, { ...b, sigH: hb }), v2, 'swapped signing key changes runes');
  assert.equal(V.parseRuneFp(v2).length, 20);
  assert.notEqual(V.selfRuneFingerprint({ ...a, sigH: ha }), V.selfRuneFingerprint(a));
});

test('pq-sig: relay registry needs Ed25519 AND ML-DSA-65 (pinned key hash)', () => {
  const doc = JSON.parse(fs.readFileSync(new URL('../playground/relays.json', import.meta.url), 'utf8'));
  assert.equal(corePqHash(), V.REGISTRY_PQ_HASH);
  assert.ok(verifyRegistryPq(doc, V.REGISTRY_PQ_HASH));
  assert.ok(V.verifyRegistry(doc).relays.length >= 2);
  const { pqsig, pqpub, ...edOnly } = doc;
  assert.throws(() => V.verifyRegistry(edOnly), /ML-DSA/);
  const sig = Buffer.from(pqsig, 'base64'); sig[10] ^= 1;
  assert.throws(() => V.verifyRegistry({ ...doc, pqsig: sig.toString('base64') }), /bad ML-DSA/);
  const kp = ml_dsa65.keygen(u8(crypto.randomBytes(32)));
  assert.throws(() => V.verifyRegistry({ ...doc, pqpub: Buffer.from(kp.publicKey).toString('base64') }), /key mismatch/);
  assert.ok(pqpub.length > 2000);
});
