// Browser core secret-key operations run in vendored noble libraries (audited); cross-check against OpenSSL / src/*.js and reject bad inputs.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as nodeCrypto from 'node:crypto';
import { loadCore } from '../tools/app-local.mjs';
import { pqIdentity, setMlkemBackend, NATIVE_MLKEM } from '../src/pq.js';
import { newIdentity } from '../src/keys.js';
import { secretFromRunes, publicFromPrivate } from '../src/crypto.js';

const V = loadCore();
const u8 = (b) => new Uint8Array(b);

test('noble ML-KEM-768 in the app == node/OpenSSL for the same seed (ek) and decapsulates OpenSSL ciphertexts', { skip: !NATIVE_MLKEM }, () => {
  setMlkemBackend('native');
  for (let i = 0; i < 4; i++) {
    const sk = secretFromRunes(newIdentity().secret), id = pqIdentity(sk);
    const kp = V.MLKEM.keygenFromSeed(u8(id.mlkemSeed));
    assert.deepEqual(Buffer.from(kp.publicKey), id.ek, 'same ek from the same seed');
    const r = nodeCrypto.encapsulate(nodeCrypto.createPublicKey({ key: Buffer.concat([Buffer.from('308204b2300b0609608648016503040402038204a100', 'hex'), id.ek]), format: 'der', type: 'spki' }));
    assert.deepEqual(Buffer.from(V.MLKEM.decapsulate(kp.secretKey, u8(r.ciphertext))), Buffer.from(r.sharedKey));
    const e = V.MLKEM.encapsulate(kp.publicKey);
    assert.deepEqual(Buffer.from(nodeCrypto.decapsulate(id.mlkemNative, Buffer.from(e.cipherText))), Buffer.from(e.sharedSecret));
  }
});

test('ML-KEM: non-canonical encapsulation key (coefficient >= q) and wrong lengths are rejected', () => {
  const kp = V.MLKEM.keygen(), bad = u8(kp.publicKey);
  bad[0] = 0xff; bad[1] |= 0x0f; // first coefficient = 4095 > 3328
  assert.throws(() => V.MLKEM.checkEncapsulationKey(bad));
  assert.throws(() => V.MLKEM.encapsulate(bad));
  assert.throws(() => V.MLKEM.checkEncapsulationKey(u8(kp.publicKey).subarray(1)));
  assert.throws(() => V.MLKEM.decapsulate(kp.secretKey, u8(10)));
  V.MLKEM.checkEncapsulationKey(kp.publicKey);
});

test('X25519: browser == node, and low-order / zero points give a rejected (weak) shared secret', () => {
  const a = newIdentity(), b = newIdentity(), as = secretFromRunes(a.secret), bs = secretFromRunes(b.secret);
  assert.deepEqual(Buffer.from(V.pubFromPriv(u8(as))), publicFromPrivate(as));
  const zero = u8(32), one = u8(32); one[0] = 1;
  assert.throws(() => V.dh(u8(as), zero), /weak/);
  assert.throws(() => V.dh(u8(bs), one), /weak/);
});

test('relay SSRF guard: internal / private hop targets are refused, public hosts allowed', async () => {
  const { isInternalHost } = await import('../relay/relay-core.mjs');
  for (const h of ['localhost', '127.0.0.1', '10.1.2.3', '192.168.0.5', '172.20.0.1', '169.254.169.254', '[::1]', 'fd00::1', 'intranet', 'db.internal', '0.0.0.0', '100.64.0.1']) assert.equal(isInternalHost(h), true, h);
  for (const h of ['valknet-app.valknet.workers.dev', 'relay.example.org', '8.8.8.8', '172.32.0.1']) assert.equal(isInternalHost(h), false, h);
});
