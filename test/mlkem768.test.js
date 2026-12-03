// ML-KEM-768 (FIPS 203): чистый JS (src/mlkem768.js) ⇄ нативный OpenSSL 3.5 (node:crypto) — байт-в-байт.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as nodeCrypto from 'node:crypto';
import { createHash, randomBytes } from 'node:crypto';
import * as M from '../src/mlkem768.js';
import { NATIVE_MLKEM, nativeMlkem } from '../src/pq.js';

const hex = (b) => Buffer.from(b).toString('hex');
const nativeSkip = NATIVE_MLKEM ? false : 'нет нативного ml-kem-768 (нужен Node ≥ 24 / OpenSSL ≥ 3.5)';

test('Keccak: SHA3-256/512, SHAKE128/256 совпадают с node:crypto на границах блоков', () => {
  for (const len of [0, 1, 71, 72, 73, 135, 136, 137, 167, 168, 169, 1000]) {
    const m = randomBytes(len);
    assert.equal(hex(M.sha3_256(m)), createHash('sha3-256').update(m).digest('hex'), `sha3-256 len ${len}`);
    assert.equal(hex(M.sha3_512(m)), createHash('sha3-512').update(m).digest('hex'), `sha3-512 len ${len}`);
    assert.equal(hex(M.shake128(m, 507)), createHash('shake128', { outputLength: 507 }).update(m).digest('hex'), `shake128 len ${len}`);
    assert.equal(hex(M.shake256(m, 333)), createHash('shake256', { outputLength: 333 }).update(m).digest('hex'), `shake256 len ${len}`);
  }
  // известный вектор FIPS 202: SHA3-256("abc")
  assert.equal(hex(M.sha3_256(new TextEncoder().encode('abc'))), '3a985da74fe225b2045c172d6bd390bd855f086e3e9d525b46bfe24511431532');
});

test('ML-KEM-768: точные размеры FIPS 203 — ek 1184, dk 2400, ct 1088, ss 32, seed 64', () => {
  assert.deepEqual([M.EK_BYTES, M.DK_BYTES, M.CT_BYTES, M.SS_BYTES, M.SEED_BYTES], [1184, 2400, 1088, 32, 64]);
  const kp = M.keygen();
  assert.equal(kp.publicKey.length, 1184); assert.equal(kp.secretKey.length, 2400); assert.equal(kp.seed.length, 64);
  const e = M.encapsulate(kp.publicKey);
  assert.equal(e.cipherText.length, 1088); assert.equal(e.sharedSecret.length, 32);
});

test('ML-KEM-768: round-trip, детерминизм KeyGen(seed), разные ss на каждую инкапсуляцию', () => {
  const seed = randomBytes(64);
  const a = M.keygenFromSeed(seed), b = M.keygenFromSeed(seed);
  assert.equal(hex(a.publicKey), hex(b.publicKey)); assert.equal(hex(a.secretKey), hex(b.secretKey));
  // структура dk = dk_PKE ‖ ek ‖ H(ek) ‖ z
  assert.equal(hex(a.secretKey.subarray(1152, 2336)), hex(a.publicKey));
  assert.equal(hex(a.secretKey.subarray(2336, 2368)), hex(M.sha3_256(a.publicKey)));
  assert.equal(hex(a.secretKey.subarray(2368)), hex(seed.subarray(32)));
  const seen = new Set();
  for (let i = 0; i < 8; i++) {
    const e = M.encapsulate(a.publicKey);
    assert.equal(hex(M.decapsulate(a.secretKey, e.cipherText)), hex(e.sharedSecret));
    seen.add(hex(e.sharedSecret));
  }
  assert.equal(seen.size, 8);
  // детерминированная инкапсуляция при фиксированном m (Encaps_internal)
  const m = randomBytes(32);
  assert.equal(hex(M.encapsulate(a.publicKey, m).cipherText), hex(M.encapsulate(a.publicKey, m).cipherText));
});

test('ML-KEM-768: неявный отказ — подменённый шифртекст даёт J(z ‖ c), а не исключение', () => {
  const kp = M.keygen(), e = M.encapsulate(kp.publicKey);
  const z = kp.secretKey.subarray(2368);
  for (const i of [0, 1, 500, 959, 960, 1087]) {
    const bad = Uint8Array.from(e.cipherText); bad[i] ^= 0x01;
    const ss = M.decapsulate(kp.secretKey, bad);
    assert.notEqual(hex(ss), hex(e.sharedSecret), `байт ${i}`);
    assert.equal(hex(ss), hex(M.shake256(Buffer.concat([z, bad]), 32)), 'K̄ = J(z ‖ c) (FIPS 203, алг. 18)');
  }
  // чужой ключ тоже «молча» даёт другой секрет
  assert.notEqual(hex(M.decapsulate(M.keygen().secretKey, e.cipherText)), hex(e.sharedSecret));
});

test('ML-KEM-768: проверки входов FIPS 203 §7 (модульная проверка ek, хэш в dk, длины)', () => {
  const kp = M.keygen();
  const badEk = Uint8Array.from(kp.publicKey); badEk[0] = 0xff; badEk[1] |= 0x0f; // коэффициент 4095 ≥ q
  assert.throws(() => M.encapsulate(badEk), /модульную/);
  assert.throws(() => M.encapsulate(kp.publicKey.subarray(1)), /1184/);
  const badDk = Uint8Array.from(kp.secretKey); badDk[1500] ^= 1;
  assert.throws(() => M.decapsulate(badDk, M.encapsulate(kp.publicKey).cipherText), /хэша/);
  assert.throws(() => M.decapsulate(kp.secretKey, new Uint8Array(1087)), /1088/);
});

test('ML-KEM-768 ⇄ OpenSSL: ek из одного seed совпадает байт-в-байт (20 случайных seed)', { skip: nativeSkip }, () => {
  for (let i = 0; i < 20; i++) {
    const seed = randomBytes(64);
    const priv = nativeMlkem.privateFromSeed(seed);
    assert.equal(hex(M.keygenFromSeed(seed).publicKey), hex(nativeMlkem.ekFromPrivate(priv)), `seed #${i}`);
    assert.equal(hex(priv.export({ format: 'raw-seed' })), hex(seed));
  }
});

test('ML-KEM-768 ⇄ OpenSSL: Encaps(JS) → Decaps(OpenSSL) и Encaps(OpenSSL) → Decaps(JS)', { skip: nativeSkip }, () => {
  for (let i = 0; i < 10; i++) {
    const seed = randomBytes(64), priv = nativeMlkem.privateFromSeed(seed), kp = M.keygenFromSeed(seed);
    const js = M.encapsulate(kp.publicKey);
    assert.equal(hex(nodeCrypto.decapsulate(priv, Buffer.from(js.cipherText))), hex(js.sharedSecret));
    const nat = nodeCrypto.encapsulate(nodeCrypto.createPublicKey(priv));
    assert.equal(nat.ciphertext.length, 1088);
    assert.equal(hex(M.decapsulate(kp.secretKey, new Uint8Array(nat.ciphertext))), hex(nat.sharedKey));
  }
});

test('ML-KEM-768 ⇄ OpenSSL: неявный отказ совпадает байт-в-байт на подменённых шифртекстах', { skip: nativeSkip }, () => {
  const seed = randomBytes(64), priv = nativeMlkem.privateFromSeed(seed), kp = M.keygenFromSeed(seed);
  const e = M.encapsulate(kp.publicKey);
  for (const i of [0, 77, 640, 959, 960, 1087]) {
    const bad = Uint8Array.from(e.cipherText); bad[i] ^= 0x80;
    assert.equal(hex(M.decapsulate(kp.secretKey, bad)), hex(nodeCrypto.decapsulate(priv, Buffer.from(bad))), `байт ${i}`);
  }
});
