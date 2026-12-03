// ML-KEM-768 (NIST FIPS 203, август 2024) — чистый JavaScript, без зависимостей.
//
// Один и тот же файл работает в Node.js и в браузере (только Uint8Array + crypto.getRandomValues):
// playground вставляет его как есть (см. tools/build-playground.mjs), а тесты Node сверяют его
// байт-в-байт с нативным `ml-kem-768` из OpenSSL 3.5 (node:crypto).
//
// Содержимое:
//   Keccak-f[1600] → SHA3-256, SHA3-512, SHAKE128, SHAKE256 (FIPS 202)
//   K-PKE (алг. 13–15) и ML-KEM (алг. 16–21): KeyGen / Encaps / Decaps с неявным отказом (implicit rejection)
// Параметры ML-KEM-768: k = 3, η1 = η2 = 2, du = 10, dv = 4  →  ek 1184 Б, dk 2400 Б, ct 1088 Б, ss 32 Б.
//
// Честно: это эталонная (reference) реализация для прозрачности и работы в браузере. Она не гарантирует
// постоянное время исполнения (JS-движки этого не дают). В Node ValkNet по умолчанию использует нативный
// OpenSSL ML-KEM-768, а эта реализация служит браузеру и для перекрёстной проверки.

// ───────────────────────── Keccak-f[1600] (64-битные «полосы» как пары uint32 lo/hi) ─────────────────────────
const KECCAK_RC = (() => {
  const rc = new Uint32Array(48); let R = 1;
  for (let round = 0; round < 24; round++) {
    let lo = 0, hi = 0;
    for (let j = 0; j < 7; j++) {
      R = ((R << 1) ^ ((R >> 7) * 0x71)) & 0xff;
      if (R & 2) { const pos = (1 << j) - 1; if (pos < 32) lo ^= 1 << pos; else hi ^= 1 << (pos - 32); }
    }
    rc[2 * round] = lo >>> 0; rc[2 * round + 1] = hi >>> 0;
  }
  return rc;
})();
// ρ и π: обход (x, y) → (y, 2x + 3y) — как в компактной эталонной реализации Keccak
const KECCAK_PI = new Uint8Array(24), KECCAK_ROT = new Uint8Array(24);
(() => { let x = 1, y = 0; for (let t = 0; t < 24; t++) { [x, y] = [y, (2 * x + 3 * y) % 5]; KECCAK_PI[t] = x + 5 * y; KECCAK_ROT[t] = ((t + 1) * (t + 2) / 2) % 64; } })();

function keccakF1600(s) { // s: Uint32Array(50), полоса i = (s[2i] lo, s[2i+1] hi)
  const C = new Uint32Array(10);
  for (let round = 0; round < 24; round++) {
    // θ
    for (let x = 0; x < 5; x++) {
      C[2 * x] = s[2 * x] ^ s[2 * x + 10] ^ s[2 * x + 20] ^ s[2 * x + 30] ^ s[2 * x + 40];
      C[2 * x + 1] = s[2 * x + 1] ^ s[2 * x + 11] ^ s[2 * x + 21] ^ s[2 * x + 31] ^ s[2 * x + 41];
    }
    for (let x = 0; x < 5; x++) {
      const x1 = (x + 1) % 5, x4 = (x + 4) % 5;
      const dLo = C[2 * x4] ^ ((C[2 * x1] << 1) | (C[2 * x1 + 1] >>> 31));
      const dHi = C[2 * x4 + 1] ^ ((C[2 * x1 + 1] << 1) | (C[2 * x1] >>> 31));
      for (let y = 0; y < 25; y += 5) { s[2 * (x + y)] ^= dLo; s[2 * (x + y) + 1] ^= dHi; }
    }
    // ρ + π
    let curLo = s[2], curHi = s[3];
    for (let t = 0; t < 24; t++) {
      const j = KECCAK_PI[t], n = KECCAK_ROT[t];
      const tLo = s[2 * j], tHi = s[2 * j + 1];
      let rLo, rHi;
      if (n === 0) { rLo = curLo; rHi = curHi; }
      else if (n < 32) { rLo = (curLo << n) | (curHi >>> (32 - n)); rHi = (curHi << n) | (curLo >>> (32 - n)); }
      else if (n === 32) { rLo = curHi; rHi = curLo; }
      else { const m = n - 32; rLo = (curHi << m) | (curLo >>> (32 - m)); rHi = (curLo << m) | (curHi >>> (32 - m)); }
      s[2 * j] = rLo; s[2 * j + 1] = rHi; curLo = tLo; curHi = tHi;
    }
    // χ
    for (let y = 0; y < 25; y += 5) {
      for (let h = 0; h < 2; h++) {
        const a0 = s[2 * y + h], a1 = s[2 * (y + 1) + h], a2 = s[2 * (y + 2) + h], a3 = s[2 * (y + 3) + h], a4 = s[2 * (y + 4) + h];
        s[2 * y + h] = a0 ^ (~a1 & a2); s[2 * (y + 1) + h] = a1 ^ (~a2 & a3); s[2 * (y + 2) + h] = a2 ^ (~a3 & a4);
        s[2 * (y + 3) + h] = a3 ^ (~a4 & a0); s[2 * (y + 4) + h] = a4 ^ (~a0 & a1);
      }
    }
    // ι
    s[0] ^= KECCAK_RC[2 * round]; s[1] ^= KECCAK_RC[2 * round + 1];
  }
}

/** Губка Keccak: absorb(input) с доменным суффиксом, затем squeeze(n) сколько угодно раз (для XOF). */
function keccakSponge(rate, suffix, input) {
  const s = new Uint32Array(50), st = new Uint8Array(s.buffer);
  const le = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;
  // на big-endian платформах байтовый вид Uint32Array другой — переводим вручную
  const xorByte = le ? (i, b) => { st[i] ^= b; } : (i, b) => { s[i >> 2] ^= b << (8 * (i & 3)); };
  const getByte = le ? (i) => st[i] : (i) => (s[i >> 2] >>> (8 * (i & 3))) & 0xff;
  let off = 0;
  for (let i = 0; i < input.length; i++) { xorByte(off++, input[i]); if (off === rate) { keccakF1600(s); off = 0; } }
  xorByte(off, suffix); xorByte(rate - 1, 0x80); keccakF1600(s);
  let pos = 0;
  return {
    squeeze(n) {
      const out = new Uint8Array(n);
      for (let i = 0; i < n; i++) { if (pos === rate) { keccakF1600(s); pos = 0; } out[i] = getByte(pos++); }
      return out;
    },
  };
}
const sha3_256 = (m) => keccakSponge(136, 0x06, m).squeeze(32);
const sha3_512 = (m) => keccakSponge(72, 0x06, m).squeeze(64);
const shake128 = (m, n) => keccakSponge(168, 0x1f, m).squeeze(n);
const shake256 = (m, n) => keccakSponge(136, 0x1f, m).squeeze(n);

// ───────────────────────── параметры ML-KEM-768 ─────────────────────────
const N = 256, Q = 3329, K = 3, ETA1 = 2, ETA2 = 2, DU = 10, DV = 4;
const EK_BYTES = 384 * K + 32;                 // 1184
const DK_BYTES = 768 * K + 96;                 // 2400
const CT_BYTES = 32 * (DU * K + DV);           // 1088
const SS_BYTES = 32;
const SEED_BYTES = 64;                         // d ‖ z (формат «seed» FIPS 203 / OpenSSL)

const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let p = 0; for (const x of a) { o.set(x, p); p += x.length; } return o; };
const randomBytes = (n) => globalThis.crypto.getRandomValues(new Uint8Array(n));
const bitRev7 = (i) => { let r = 0; for (let b = 0; b < 7; b++) r |= ((i >> b) & 1) << (6 - b); return r; };
const powQ = (b, e) => { let r = 1; for (let i = 0; i < e; i++) r = (r * b) % Q; return r; };
const ZETAS = Uint16Array.from({ length: 128 }, (_, i) => powQ(17, bitRev7(i)));
const GAMMAS = Uint16Array.from({ length: 128 }, (_, i) => powQ(17, 2 * bitRev7(i) + 1));
const modQ = (a) => { const r = a % Q; return r < 0 ? r + Q : r; };

// ───────────────────────── NTT (алг. 9–12) ─────────────────────────
function ntt(f) {
  const a = Uint16Array.from(f); let i = 1;
  for (let len = 128; len >= 2; len >>= 1) {
    for (let start = 0; start < N; start += 2 * len) {
      const z = ZETAS[i++];
      for (let j = start; j < start + len; j++) { const t = (z * a[j + len]) % Q; a[j + len] = modQ(a[j] - t); a[j] = (a[j] + t) % Q; }
    }
  }
  return a;
}
function nttInv(f) {
  const a = Uint16Array.from(f); let i = 127;
  for (let len = 2; len <= 128; len <<= 1) {
    for (let start = 0; start < N; start += 2 * len) {
      const z = ZETAS[i--];
      for (let j = start; j < start + len; j++) { const t = a[j]; a[j] = (t + a[j + len]) % Q; a[j + len] = (z * modQ(a[j + len] - t)) % Q; }
    }
  }
  for (let j = 0; j < N; j++) a[j] = (a[j] * 3303) % Q; // 3303 = 128⁻¹ mod q
  return a;
}
function multiplyNTTs(f, g) {
  const h = new Uint16Array(N);
  for (let i = 0; i < 128; i++) {
    const a0 = f[2 * i], a1 = f[2 * i + 1], b0 = g[2 * i], b1 = g[2 * i + 1];
    h[2 * i] = (a0 * b0 + ((a1 * b1) % Q) * GAMMAS[i]) % Q;
    h[2 * i + 1] = (a0 * b1 + a1 * b0) % Q;
  }
  return h;
}
const polyAdd = (a, b) => Uint16Array.from(a, (x, i) => (x + b[i]) % Q);
const polySub = (a, b) => Uint16Array.from(a, (x, i) => modQ(x - b[i]));

// ───────────────────────── кодирование (алг. 3–6), сжатие (§4.2.1) ─────────────────────────
function byteEncode(F, d) {
  const out = new Uint8Array(32 * d); let acc = 0, bits = 0, p = 0;
  for (let i = 0; i < N; i++) {
    acc |= F[i] << bits; bits += d;
    while (bits >= 8) { out[p++] = acc & 0xff; acc >>>= 8; bits -= 8; }
  }
  return out;
}
function byteDecode(B, d) {
  const F = new Uint16Array(N), mask = (1 << d) - 1; let acc = 0, bits = 0, p = 0;
  for (let i = 0; i < N; i++) {
    while (bits < d) { acc |= B[p++] << bits; bits += 8; }
    F[i] = acc & mask; acc >>>= d; bits -= d;
  }
  if (d === 12) for (let i = 0; i < N; i++) F[i] %= Q; // m = q при d = 12
  return F;
}
const compress = (F, d) => Uint16Array.from(F, (x) => Math.floor((x * (1 << (d + 1)) + Q) / (2 * Q)) & ((1 << d) - 1));
const decompress = (F, d) => Uint16Array.from(F, (y) => Math.floor((Q * y * 2 + (1 << d)) / (1 << (d + 1))));

// ───────────────────────── выборка (алг. 7–8) ─────────────────────────
function sampleNTT(rho, j, i) {
  const xof = keccakSponge(168, 0x1f, cat(rho, Uint8Array.of(j, i)));
  const a = new Uint16Array(N); let n = 0;
  while (n < N) {
    const C = xof.squeeze(168);
    for (let p = 0; p + 3 <= C.length && n < N; p += 3) {
      const d1 = C[p] + 256 * (C[p + 1] & 15), d2 = (C[p + 1] >> 4) + 16 * C[p + 2];
      if (d1 < Q) a[n++] = d1;
      if (d2 < Q && n < N) a[n++] = d2;
    }
  }
  return a;
}
function samplePolyCBD(B, eta) {
  const f = new Uint16Array(N), bit = (k) => (B[k >> 3] >> (k & 7)) & 1;
  for (let i = 0; i < N; i++) {
    let x = 0, y = 0;
    for (let j = 0; j < eta; j++) { x += bit(2 * i * eta + j); y += bit(2 * i * eta + eta + j); }
    f[i] = modQ(x - y);
  }
  return f;
}
const PRF = (eta, s, b) => shake256(cat(s, Uint8Array.of(b)), 64 * eta);
const G = (c) => { const h = sha3_512(c); return [h.subarray(0, 32), h.subarray(32, 64)]; };
const H = sha3_256;
const J = (s) => shake256(s, 32);

// ───────────────────────── K-PKE (алг. 13–15) ─────────────────────────
function kpkeKeyGen(d) {
  const [rho, sigma] = G(cat(d, Uint8Array.of(K)));
  let nonce = 0;
  const A = Array.from({ length: K }, (_, i) => Array.from({ length: K }, (_, j) => sampleNTT(rho, j, i)));
  const s = Array.from({ length: K }, () => ntt(samplePolyCBD(PRF(ETA1, sigma, nonce++), ETA1)));
  const e = Array.from({ length: K }, () => ntt(samplePolyCBD(PRF(ETA1, sigma, nonce++), ETA1)));
  const t = Array.from({ length: K }, (_, i) => {
    let acc = e[i]; for (let j = 0; j < K; j++) acc = polyAdd(acc, multiplyNTTs(A[i][j], s[j])); return acc;
  });
  return { ekPKE: cat(...t.map((p) => byteEncode(p, 12)), rho), dkPKE: cat(...s.map((p) => byteEncode(p, 12))) };
}
function kpkeEncrypt(ek, m, r) {
  const tHat = Array.from({ length: K }, (_, i) => byteDecode(ek.subarray(384 * i, 384 * (i + 1)), 12));
  const rho = ek.subarray(384 * K, 384 * K + 32);
  const A = Array.from({ length: K }, (_, i) => Array.from({ length: K }, (_, j) => sampleNTT(rho, j, i)));
  let nonce = 0;
  const y = Array.from({ length: K }, () => ntt(samplePolyCBD(PRF(ETA1, r, nonce++), ETA1)));
  const e1 = Array.from({ length: K }, () => samplePolyCBD(PRF(ETA2, r, nonce++), ETA2));
  const e2 = samplePolyCBD(PRF(ETA2, r, nonce), ETA2);
  const u = Array.from({ length: K }, (_, i) => {
    let acc = new Uint16Array(N); for (let j = 0; j < K; j++) acc = polyAdd(acc, multiplyNTTs(A[j][i], y[j])); // Âᵀ
    return polyAdd(nttInv(acc), e1[i]);
  });
  const mu = decompress(byteDecode(m, 1), 1);
  let tv = new Uint16Array(N); for (let i = 0; i < K; i++) tv = polyAdd(tv, multiplyNTTs(tHat[i], y[i]));
  const v = polyAdd(polyAdd(nttInv(tv), e2), mu);
  return cat(...u.map((p) => byteEncode(compress(p, DU), DU)), byteEncode(compress(v, DV), DV));
}
function kpkeDecrypt(dkPKE, c) {
  const u = Array.from({ length: K }, (_, i) => decompress(byteDecode(c.subarray(32 * DU * i, 32 * DU * (i + 1)), DU), DU));
  const v = decompress(byteDecode(c.subarray(32 * DU * K, 32 * (DU * K + DV)), DV), DV);
  const sHat = Array.from({ length: K }, (_, i) => byteDecode(dkPKE.subarray(384 * i, 384 * (i + 1)), 12));
  let acc = new Uint16Array(N); for (let i = 0; i < K; i++) acc = polyAdd(acc, multiplyNTTs(sHat[i], ntt(u[i])));
  return byteEncode(compress(polySub(v, nttInv(acc)), 1), 1);
}

// ───────────────────────── ML-KEM (алг. 16–21) ─────────────────────────
const u8 = (x, len, what) => {
  if (!(x instanceof Uint8Array) || (len !== undefined && x.length !== len)) throw new Error(`ML-KEM-768: ${what} должен быть Uint8Array[${len}]`);
  return x;
};
/** Проверка ключа инкапсуляции (FIPS 203 §7.2): тип/длина и «модульная» проверка коэффициентов < q. */
function checkEncapsulationKey(ek) {
  u8(ek, EK_BYTES, 'ek');
  for (let i = 0; i < K; i++) {
    const chunk = ek.subarray(384 * i, 384 * (i + 1));
    const re = byteEncode(byteDecode(chunk, 12), 12);
    for (let j = 0; j < 384; j++) if (re[j] !== chunk[j]) throw new Error('ML-KEM-768: ek не прошёл модульную проверку');
  }
  return ek;
}
/** Проверка ключа декапсуляции (FIPS 203 §7.3): длина и H(ek) == h. */
function checkDecapsulationKey(dk) {
  u8(dk, DK_BYTES, 'dk');
  const h = H(dk.subarray(384 * K, 768 * K + 32)), h0 = dk.subarray(768 * K + 32, 768 * K + 64);
  for (let j = 0; j < 32; j++) if (h[j] !== h0[j]) throw new Error('ML-KEM-768: dk не прошёл проверку хэша');
  return dk;
}
/** ML-KEM.KeyGen_internal(d, z) — детерминированно. seed = d ‖ z (64 байта, формат OpenSSL «raw-seed»). */
function keygenFromSeed(seed) {
  u8(seed, SEED_BYTES, 'seed');
  const d = seed.subarray(0, 32), z = seed.subarray(32, 64);
  const { ekPKE, dkPKE } = kpkeKeyGen(d);
  return { publicKey: ekPKE, secretKey: cat(dkPKE, ekPKE, H(ekPKE), z) };
}
/** ML-KEM.KeyGen() → { publicKey: ek (1184), secretKey: dk (2400), seed (64) } */
function keygen(seed = randomBytes(SEED_BYTES)) { return { ...keygenFromSeed(seed), seed: Uint8Array.from(seed) }; }
/** ML-KEM.Encaps(ek[, m]) → { cipherText (1088), sharedSecret (32) }. m (32 байта) — только для тестов/KAT. */
function encapsulate(ek, m = randomBytes(32)) {
  checkEncapsulationKey(ek); u8(m, 32, 'm');
  const [Kss, r] = G(cat(m, H(ek)));
  return { cipherText: kpkeEncrypt(ek, m, r), sharedSecret: Uint8Array.from(Kss) };
}
/** ML-KEM.Decaps(dk, c) → sharedSecret (32). Неявный отказ: при подменённом c возвращает J(z ‖ c), а не ошибку. */
function decapsulate(dk, c) {
  checkDecapsulationKey(dk); u8(c, CT_BYTES, 'ciphertext');
  const dkPKE = dk.subarray(0, 384 * K), ek = dk.subarray(384 * K, 768 * K + 32);
  const h = dk.subarray(768 * K + 32, 768 * K + 64), z = dk.subarray(768 * K + 64, 768 * K + 96);
  const m2 = kpkeDecrypt(dkPKE, c);
  const [K2, r2] = G(cat(m2, h));
  const Kbar = J(cat(z, c));
  const c2 = kpkeEncrypt(ek, m2, r2);
  let diff = 0; for (let i = 0; i < CT_BYTES; i++) diff |= c[i] ^ c2[i];
  const mask = -((diff | -diff) >>> 31) & 0xff; // 0xff, если шифртексты различаются
  return Uint8Array.from(K2, (b, i) => (b & ~mask) | (Kbar[i] & mask));
}

const ML_KEM_768 = Object.freeze({
  name: 'ML-KEM-768', standard: 'NIST FIPS 203',
  EK_BYTES, DK_BYTES, CT_BYTES, SS_BYTES, SEED_BYTES,
  keygen, keygenFromSeed, encapsulate, decapsulate, checkEncapsulationKey, checkDecapsulationKey,
});

export { ML_KEM_768, keygen, keygenFromSeed, encapsulate, decapsulate, checkEncapsulationKey, checkDecapsulationKey, EK_BYTES, DK_BYTES, CT_BYTES, SS_BYTES, SEED_BYTES, sha3_256, sha3_512, shake128, shake256 };
