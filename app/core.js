// ValkNet App core — browser + Node (vm) compatible plain script. Crypto is the same code as playground/index.html,
// cross-checked against src/*.js by test/app.test.js. Only Uint8Array, BigInt, TextEncoder, crypto.getRandomValues, fetch.
'use strict';
// ───────────────────────── руны (как в src/runes.js) ─────────────────────────
const ALPHABET = [...'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ' + 'ᚪᚫᚣᛠᛡᛢᛣᛤ'];
const INDEX = new Map(ALPHABET.map((r, i) => [r, i]));
const DELIM = '᛫', MAGIC = 'ᚹᚨᛚᚲ', ADDR = 'valk:', SKP = 'valk-sk:', VERSION = 2, BUCKET = 512;
const enc8 = new TextEncoder(), dec8 = new TextDecoder('utf-8', { fatal: true });
const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let p = 0; for (const x of a) { o.set(x, p); p += x.length; } return o; };
const eq = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
const rnd = (n) => crypto.getRandomValues(new Uint8Array(n));
function encodeRunes(bytes) {
  let out = '', acc = 0, bits = 0;
  for (const b of bytes) { acc = (acc << 8) | b; bits += 8; while (bits >= 5) { bits -= 5; out += ALPHABET[(acc >> bits) & 31]; } acc &= (1 << bits) - 1; }
  if (bits > 0) out += ALPHABET[(acc << (5 - bits)) & 31];
  return out;
}
function decodeRunes(str) {
  let acc = 0, bits = 0; const out = [];
  for (const r of [...str.replace(/\s+/g, '')]) {
    const v = INDEX.get(r); if (v === undefined) throw new Error('rune');
    acc = (acc << 5) | v; bits += 5;
    if (bits >= 8) { bits -= 8; out.push((acc >> bits) & 255); }
    acc &= (1 << bits) - 1;
  }
  if (bits >= 5 || acc !== 0) throw new Error('tail');
  return Uint8Array.from(out);
}
const checksum = (bytes, n) => sha256(cat(enc8.encode('valknet-checksum-v1'), bytes)).subarray(0, n);
const encodeWithChecksum = (bytes, n = 4) => encodeRunes(bytes) + DELIM + encodeRunes(checksum(bytes, n));
function decodeWithChecksum(str, n = 4) {
  const parts = str.replace(/\s+/g, '').split(DELIM); if (parts.length !== 2) throw new Error('delim');
  const bytes = decodeRunes(parts[0]), chk = decodeRunes(parts[1]);
  if (chk.length !== n || !eq(chk, checksum(bytes, n))) throw new Error('checksum');
  return bytes;
}

// ───────────────────────── SHA-256 / HMAC / HKDF ─────────────────────────
const K256 = new Uint32Array([0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]);
function sha256(data) {
  const h = new Uint32Array([0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]);
  const l = data.length, padLen = ((l + 9 + 63) >> 6) << 6, m = new Uint8Array(padLen);
  m.set(data); m[l] = 0x80;
  const dv = new DataView(m.buffer); dv.setUint32(padLen - 8, Math.floor(l / 0x20000000)); dv.setUint32(padLen - 4, (l << 3) >>> 0);
  const w = new Uint32Array(64), rotr = (x, n) => (x >>> n) | (x << (32 - n));
  for (let o = 0; o < padLen; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4);
    for (let i = 16; i < 64; i++) { const a = w[i-15], b = w[i-2]; w[i] = (w[i-16] + (rotr(a,7)^rotr(a,18)^(a>>>3)) + w[i-7] + (rotr(b,17)^rotr(b,19)^(b>>>10))) >>> 0; }
    let [a,b,c,d,e,f,g,hh] = h;
    for (let i = 0; i < 64; i++) {
      const t1 = (hh + (rotr(e,6)^rotr(e,11)^rotr(e,25)) + ((e&f)^(~e&g)) + K256[i] + w[i]) >>> 0;
      const t2 = ((rotr(a,2)^rotr(a,13)^rotr(a,22)) + ((a&b)^(a&c)^(b&c))) >>> 0;
      hh = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    h[0]+=a; h[1]+=b; h[2]+=c; h[3]+=d; h[4]+=e; h[5]+=f; h[6]+=g; h[7]+=hh;
  }
  const out = new Uint8Array(32), ov = new DataView(out.buffer); h.forEach((v, i) => ov.setUint32(i * 4, v)); return out;
}
function hmac(key, msg) {
  if (key.length > 64) key = sha256(key);
  const k = new Uint8Array(64); k.set(key);
  return sha256(cat(k.map(b => b ^ 0x5c), sha256(cat(k.map(b => b ^ 0x36), msg))));
}
function hkdf(ikm, salt, info, len) {
  const prk = hmac(salt, ikm); let prev = new Uint8Array(0), out = new Uint8Array(0);
  for (let i = 1; out.length < len; i++) { prev = hmac(prk, cat(prev, info, Uint8Array.of(i))); out = cat(out, prev); }
  return out.subarray(0, len);
}

// ───────────────────────── X25519 (RFC 7748) ─────────────────────────
const P = (1n << 255n) - 19n, A24 = 121665n;
const mod = (a) => { const r = a % P; return r >= 0n ? r : r + P; };
function powmod(b, e) { let r = 1n; b = mod(b); while (e > 0n) { if (e & 1n) r = mod(r * b); b = mod(b * b); e >>= 1n; } return r; }
const inv = (a) => powmod(a, P - 2n);
const leToBig = (b) => b.reduce((n, v, i) => n | (BigInt(v) << BigInt(8 * i)), 0n);
function bigToLe(n, len) { const o = new Uint8Array(len); for (let i = 0; i < len; i++) { o[i] = Number(n & 255n); n >>= 8n; } return o; }
function x25519(k, u) {
  const s = Uint8Array.from(k); s[0] &= 248; s[31] &= 127; s[31] |= 64;
  const uc = Uint8Array.from(u); uc[31] &= 127;
  const kk = leToBig(s), uu = leToBig(uc);
  const x1 = mod(uu); let x2 = 1n, z2 = 0n, x3 = x1, z3 = 1n, swap = 0n;
  for (let t = 254; t >= 0; t--) {
    const kt = (kk >> BigInt(t)) & 1n; swap ^= kt;
    if (swap) { [x2, x3] = [x3, x2]; [z2, z3] = [z3, z2]; } swap = kt;
    const A = mod(x2 + z2), AA = mod(A * A), B = mod(x2 - z2), BB = mod(B * B), E = mod(AA - BB), C = mod(x3 + z3), D = mod(x3 - z3);
    const DA = mod(D * A), CB = mod(C * B);
    x3 = mod((DA + CB) ** 2n); z3 = mod(x1 * mod((DA - CB) ** 2n)); x2 = mod(AA * BB); z2 = mod(E * (AA + A24 * E));
  }
  if (swap) { [x2, x3] = [x3, x2]; [z2, z3] = [z3, z2]; }
  return bigToLe(mod(x2 * inv(z2)), 32);
}
const BASE = (() => { const b = new Uint8Array(32); b[0] = 9; return b; })();
const pubFromPriv = (sk) => x25519(sk, BASE);
function dh(sk, pk) { const s = x25519(sk, pk); if (s.every(b => b === 0)) throw new Error('weak'); return s; }

// ───────────────────────── ChaCha20-Poly1305 (RFC 8439) ─────────────────────────
function chachaBlock(key, counter, nonce) {
  const s = new Uint32Array(16), dv = (b, o) => new DataView(b.buffer, b.byteOffset).getUint32(o, true);
  s.set([0x61707865, 0x3320646e, 0x79622d32, 0x6b206574]);
  for (let i = 0; i < 8; i++) s[4 + i] = dv(key, i * 4);
  s[12] = counter; for (let i = 0; i < 3; i++) s[13 + i] = dv(nonce, i * 4);
  const x = Uint32Array.from(s), rl = (v, n) => (v << n) | (v >>> (32 - n));
  const qr = (a, b, c, d) => { x[a] += x[b]; x[d] = rl(x[d] ^ x[a], 16); x[c] += x[d]; x[b] = rl(x[b] ^ x[c], 12); x[a] += x[b]; x[d] = rl(x[d] ^ x[a], 8); x[c] += x[d]; x[b] = rl(x[b] ^ x[c], 7); };
  for (let i = 0; i < 10; i++) { qr(0,4,8,12); qr(1,5,9,13); qr(2,6,10,14); qr(3,7,11,15); qr(0,5,10,15); qr(1,6,11,12); qr(2,7,8,13); qr(3,4,9,14); }
  const out = new Uint8Array(64), ov = new DataView(out.buffer);
  for (let i = 0; i < 16; i++) ov.setUint32(i * 4, (x[i] + s[i]) >>> 0, true); return out;
}
function chachaXor(key, nonce, counter, data) {
  const out = new Uint8Array(data.length);
  for (let o = 0; o < data.length; o += 64) { const ks = chachaBlock(key, counter++, nonce); for (let i = 0; i < 64 && o + i < data.length; i++) out[o + i] = data[o + i] ^ ks[i]; }
  return out;
}
function poly1305(key, msg) {
  const r = leToBig(key.subarray(0, 16)) & 0x0ffffffc0ffffffc0ffffffc0fffffffn, s = leToBig(key.subarray(16, 32)), p = (1n << 130n) - 5n;
  let acc = 0n;
  for (let o = 0; o < msg.length; o += 16) { const blk = msg.subarray(o, o + 16); acc = ((acc + leToBig(blk) + (1n << BigInt(8 * blk.length))) * r) % p; }
  return bigToLe((acc + s) & ((1n << 128n) - 1n), 16);
}
function aeadTag(key, nonce, aad, ct) {
  const pad16 = (n) => new Uint8Array((16 - (n % 16)) % 16), lens = new Uint8Array(16), dv = new DataView(lens.buffer);
  dv.setBigUint64(0, BigInt(aad.length), true); dv.setBigUint64(8, BigInt(ct.length), true);
  return poly1305(chachaBlock(key, 0, nonce).subarray(0, 32), cat(aad, pad16(aad.length), ct, pad16(ct.length), lens));
}
const kdf = (ikm, salt, info) => { const o = hkdf(ikm, salt, info, 44); return { key: o.slice(0, 32), nonce: o.slice(32, 44) }; };
function seal({ key, nonce }, aad, data) { const ct = chachaXor(key, nonce, 1, data); return cat(ct, aeadTag(key, nonce, aad, ct)); }
function open({ key, nonce }, aad, data) {
  if (data.length < 16) throw new Error('short');
  const ct = data.subarray(0, -16), tag = data.subarray(-16), exp = aeadTag(key, nonce, aad, ct);
  let d = 0; for (let i = 0; i < 16; i++) d |= tag[i] ^ exp[i];
  if (d) throw new Error('auth'); return chachaXor(key, nonce, 1, ct);
}

// ───────────────────────── протокол ValkNet v2 (совместим с src/crypto.js) ─────────────────────────
const LABEL = enc8.encode('valknet/v1/');
const addrOf = (pub) => ADDR + encodeWithChecksum(pub, 2);
const secretOf = (sk) => SKP + encodeWithChecksum(sk, 2);
const fingerprint = (pub) => encodeRunes(sha256(pub).subarray(0, 4));
function pubFromAddr(a) {
  a = a.trim(); if (!a.startsWith(ADDR)) throw new Error('addr');
  const b = decodeWithChecksum(a.slice(ADDR.length), 2); if (b.length !== 32) throw new Error('addr'); return b;
}
function secretFrom(s) { const b = decodeWithChecksum(s.slice(SKP.length), 2); if (b.length !== 32) throw new Error('sk'); return b; }
function pad(text, receipt, minB = 1) {
  const msg = enc8.encode(text), out = new Uint8Array(Math.max(minB, Math.ceil((20 + msg.length) / BUCKET)) * BUCKET);
  out.set(receipt, 0); new DataView(out.buffer).setUint32(16, msg.length); out.set(msg, 20); return out;
}
function unpad(buf) {
  if (buf.length < 20 || buf.length % BUCKET) throw new Error('pad');
  const len = new DataView(buf.buffer, buf.byteOffset).getUint32(16); if (20 + len > buf.length) throw new Error('pad');
  return dec8.decode(buf.subarray(20, 20 + len));
}
function encryptPacket(text, skS, pkR) {
  const S = pubFromPriv(skS), e = rnd(32), E = pubFromPriv(e);
  const dhe = dh(e, pkR), dhs = dh(skS, pkR), salt = cat(E, pkR), header = cat(Uint8Array.of(VERSION), E), aad = cat(header, pkR);
  const inner = seal(kdf(cat(dhe, dhs), salt, cat(LABEL, enc8.encode('B'))), aad, pad(text, rnd(16)));
  const outer = seal(kdf(dhe, salt, cat(LABEL, enc8.encode('A'))), aad, cat(S, inner));
  const frame = cat(header, outer);
  return { packet: MAGIC + encodeWithChecksum(frame), frame };
}
function openPacket(packet, skR) {
  const p = packet.replace(/\s+/g, ''); if (!p.startsWith(MAGIC)) throw new Error('magic');
  const frame = decodeWithChecksum(p.slice(MAGIC.length));
  if (frame[0] !== VERSION || frame.length < 97) throw new Error('frame');
  const R = pubFromPriv(skR), header = frame.subarray(0, 33), eph = frame.subarray(1, 33), outer = frame.subarray(33);
  const aad = cat(header, R), salt = cat(eph, R), dhe = dh(skR, eph);
  const a = open(kdf(dhe, salt, cat(LABEL, enc8.encode('A'))), aad, outer);
  const S = a.slice(0, 32);
  const plain = open(kdf(cat(dhe, dh(skR, S)), salt, cat(LABEL, enc8.encode('B'))), aad, a.subarray(32));
  return { sender: addrOf(S), senderPub: S, text: unpad(plain) };
}
function tamperPacket(packet, idx = 40) {
  const p = packet.replace(/\s+/g, ''), mg = p.startsWith(PQ_MAGIC) ? PQ_MAGIC : MAGIC;
  const f = Uint8Array.from(decodeWithChecksum(p.slice(mg.length)));
  f[Math.min(mg === PQ_MAGIC ? 600 : idx, f.length - 1)] ^= 1; return mg + encodeWithChecksum(f); // PQ: портим байт внутри шифртекста ML-KEM
}

// ───────────────────────── ML-KEM-768 (NIST FIPS 203) — тот же код, что src/mlkem768.js ─────────────────────────
// ═══ BEGIN src/mlkem768.js (вставлено tools/build-playground.mjs — не редактировать вручную) ═══
const MLKEM = (() => {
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
return { ML_KEM_768, keygen, keygenFromSeed, encapsulate, decapsulate, checkEncapsulationKey, checkDecapsulationKey, EK_BYTES, DK_BYTES, CT_BYTES, SS_BYTES, SEED_BYTES, sha3_256, sha3_512, shake128, shake256 };
})();
// ═══ END src/mlkem768.js ═══

// ───────────────────────── v2-PQ: гибрид X25519 + ML-KEM-768 (совместим с src/pq.js) ─────────────────────────
const PQ_MAGIC = 'ᛩᚹᚨᛚᚲ', PQ_ADDR = 'valk-pq:', PQ_VERSION = 3, PQ_HDR = 1 + 32 + 1088;
const INFO_PQSEED = enc8.encode('valknet/pq/v2/ml-kem-768/seed'), PQ_COMBINER = enc8.encode('ValkNet-PQ-v2-X25519-MLKEM768');
const PQ_LA = enc8.encode('valknet/pq/v2/A'), PQ_LB = enc8.encode('valknet/pq/v2/B');
const hexOf = (b) => [...b].map(x => x.toString(16).padStart(2, '0')).join('');
const pqCache = new Map();
/** valk-sk → { sk, x, ek, dk } : ML-KEM seed = HKDF-SHA256(sk, "", "valknet/pq/v2/ml-kem-768/seed", 64) = d ‖ z */
function pqIdOf(sk) {
  const k = hexOf(sk); let v = pqCache.get(k); if (v) return v;
  const kp = MLKEM.keygenFromSeed(hkdf(sk, new Uint8Array(0), INFO_PQSEED, 64));
  v = { sk, x: pubFromPriv(sk), ek: kp.publicKey, dk: kp.secretKey }; pqCache.set(k, v); return v;
}
const pqAddrOf = (sk) => { const i = pqIdOf(sk); return PQ_ADDR + encodeWithChecksum(cat(i.x, i.ek), 4); };
function parsePQAddr(a) {
  a = a.trim(); if (!a.startsWith(PQ_ADDR)) throw new Error('addr');
  const b = decodeWithChecksum(a.slice(PQ_ADDR.length), 4); if (b.length !== 32 + 1184) throw new Error('addr');
  const ek = b.slice(32); MLKEM.checkEncapsulationKey(ek); return { x: b.slice(0, 32), ek };
}
const pqCombine = (ssX, ssM, ct, E, X, ek) => hkdf(cat(ssX, ssM), cat(X, MLKEM.sha3_256(ek)), cat(PQ_COMBINER, ct, E), 32);
function hybridEnc(R) { // R = { x, ek }
  const e = rnd(32), E = pubFromPriv(e), ssX = dh(e, R.x), m = MLKEM.encapsulate(R.ek);
  return { E, ct: m.cipherText, ss: pqCombine(ssX, m.sharedSecret, m.cipherText, E, R.x, R.ek) };
}
function hybridDec(sk, E, ct) {
  const i = pqIdOf(sk); return pqCombine(dh(sk, E), MLKEM.decapsulate(i.dk, ct), ct, E, i.x, i.ek);
}
function encryptPacketPQ(text, skS, R, minB = 1) {
  const S = pubFromPriv(skS), h = hybridEnc(R), header = cat(Uint8Array.of(PQ_VERSION), h.E, h.ct), aad = cat(header, R.x), salt = cat(h.E, R.x);
  const inner = seal(kdf(cat(h.ss, dh(skS, R.x)), salt, PQ_LB), aad, pad(text, rnd(16), minB));
  const outer = seal(kdf(h.ss, salt, PQ_LA), aad, cat(S, inner));
  const frame = cat(header, outer);
  return { packet: PQ_MAGIC + encodeWithChecksum(frame), frame, pq: true };
}
function openFramePQ(frame, skR) {
  if (frame[0] !== PQ_VERSION || frame.length < PQ_HDR + 64) throw new Error('frame');
  const R = pubFromPriv(skR), header = frame.subarray(0, PQ_HDR), E = frame.slice(1, 33), ct = frame.slice(33, PQ_HDR);
  const aad = cat(header, R), salt = cat(E, R), ss = hybridDec(skR, E, ct);
  const a = open(kdf(ss, salt, PQ_LA), aad, frame.subarray(PQ_HDR)), S = a.slice(0, 32);
  const plain = open(kdf(cat(ss, dh(skR, S)), salt, PQ_LB), aad, a.subarray(32));
  return { sender: addrOf(S), senderPub: S, text: unpad(plain), pq: true };
}
function openAny(packet, sk) {
  const p = packet.replace(/\s+/g, '');
  if (p.startsWith(PQ_MAGIC)) return openFramePQ(decodeWithChecksum(p.slice(PQ_MAGIC.length)), sk);
  return openPacket(p, sk);
}
const openFrameAny = (frame, sk) => frame[0] === PQ_VERSION ? openFramePQ(frame, sk) : openPacket(MAGIC + encodeWithChecksum(frame), sk);

const K512 = [0x428a2f98d728ae22n,0x7137449123ef65cdn,0xb5c0fbcfec4d3b2fn,0xe9b5dba58189dbbcn,0x3956c25bf348b538n,0x59f111f1b605d019n,0x923f82a4af194f9bn,0xab1c5ed5da6d8118n,0xd807aa98a3030242n,0x12835b0145706fben,0x243185be4ee4b28cn,0x550c7dc3d5ffb4e2n,0x72be5d74f27b896fn,0x80deb1fe3b1696b1n,0x9bdc06a725c71235n,0xc19bf174cf692694n,0xe49b69c19ef14ad2n,0xefbe4786384f25e3n,0x0fc19dc68b8cd5b5n,0x240ca1cc77ac9c65n,0x2de92c6f592b0275n,0x4a7484aa6ea6e483n,0x5cb0a9dcbd41fbd4n,0x76f988da831153b5n,0x983e5152ee66dfabn,0xa831c66d2db43210n,0xb00327c898fb213fn,0xbf597fc7beef0ee4n,0xc6e00bf33da88fc2n,0xd5a79147930aa725n,0x06ca6351e003826fn,0x142929670a0e6e70n,0x27b70a8546d22ffcn,0x2e1b21385c26c926n,0x4d2c6dfc5ac42aedn,0x53380d139d95b3dfn,0x650a73548baf63den,0x766a0abb3c77b2a8n,0x81c2c92e47edaee6n,0x92722c851482353bn,0xa2bfe8a14cf10364n,0xa81a664bbc423001n,0xc24b8b70d0f89791n,0xc76c51a30654be30n,0xd192e819d6ef5218n,0xd69906245565a910n,0xf40e35855771202an,0x106aa07032bbd1b8n,0x19a4c116b8d2d0c8n,0x1e376c085141ab53n,0x2748774cdf8eeb99n,0x34b0bcb5e19b48a8n,0x391c0cb3c5c95a63n,0x4ed8aa4ae3418acbn,0x5b9cca4f7763e373n,0x682e6ff3d6b2b8a3n,0x748f82ee5defb2fcn,0x78a5636f43172f60n,0x84c87814a1f0ab72n,0x8cc702081a6439ecn,0x90befffa23631e28n,0xa4506cebde82bde9n,0xbef9a3f7b2c67915n,0xc67178f2e372532bn,0xca273eceea26619cn,0xd186b8c721c0c207n,0xeada7dd6cde0eb1en,0xf57d4f7fee6ed178n,0x06f067aa72176fban,0x0a637dc5a2c898a6n,0x113f9804bef90daen,0x1b710b35131c471bn,0x28db77f523047d84n,0x32caab7b40c72493n,0x3c9ebe0a15c9bebcn,0x431d67c49c100d4cn,0x4cc5d4becb3e42b6n,0x597f299cfc657e2an,0x5fcb6fab3ad6faecn,0x6c44198c4a475817n];
const H512 = [0x6a09e667f3bcc908n,0xbb67ae8584caa73bn,0x3c6ef372fe94f82bn,0xa54ff53a5f1d36f1n,0x510e527fade682d1n,0x9b05688c2b3e6c1fn,0x1f83d9abfb41bd6bn,0x5be0cd19137e2179n];
// ───────────────────────── Stealth VALK (совместимо с src/stealth.js) ─────────────────────────
const SHA512_CONST = { K: K512, H: H512 };
function sha512(data) {
  const M = (1n << 64n) - 1n, rotr = (x, n) => ((x >> n) | (x << (64n - n))) & M;
  const l = data.length, padLen = ((l + 17 + 127) >> 7) << 7, m = new Uint8Array(padLen);
  m.set(data); m[l] = 0x80; const dv = new DataView(m.buffer); dv.setBigUint64(padLen - 8, BigInt(l) * 8n);
  const h = [...SHA512_CONST.H], w = new Array(80);
  for (let o = 0; o < padLen; o += 128) {
    for (let i = 0; i < 16; i++) w[i] = dv.getBigUint64(o + i * 8);
    for (let i = 16; i < 80; i++) {
      const a = w[i - 15], b = w[i - 2];
      w[i] = (w[i - 16] + (rotr(a, 1n) ^ rotr(a, 8n) ^ (a >> 7n)) + w[i - 7] + (rotr(b, 19n) ^ rotr(b, 61n) ^ (b >> 6n))) & M;
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 80; i++) {
      const t1 = (hh + (rotr(e, 14n) ^ rotr(e, 18n) ^ rotr(e, 41n)) + ((e & f) ^ ((~e & M) & g)) + SHA512_CONST.K[i] + w[i]) & M;
      const t2 = ((rotr(a, 28n) ^ rotr(a, 34n) ^ rotr(a, 39n)) + ((a & b) ^ (a & c) ^ (b & c))) & M;
      hh = g; g = f; f = e; e = (d + t1) & M; d = c; c = b; b = a; a = (t1 + t2) & M;
    }
    [a, b, c, d, e, f, g, hh].forEach((v, i) => { h[i] = (h[i] + v) & M; });
  }
  const out = new Uint8Array(64), ov = new DataView(out.buffer); h.forEach((v, i) => ov.setBigUint64(i * 8, v)); return out;
}
// Ed25519 (RFC 8032): публичный ключ из seed — нужен, чтобы получить адрес Solana
const ED_D = mod(-121665n * inv(121666n)), ED_D2 = mod(2n * ED_D);
const ED_G = [15112221349535400772501151409588531511454012693041857206046113283949847762202n, 46316835694926478169428394003475163141307993866256225615783033603165251855960n];
ED_G.push(1n, mod(ED_G[0] * ED_G[1]));
function edAdd(p, q) {
  const A = mod((p[1] - p[0]) * (q[1] - q[0])), B = mod((p[1] + p[0]) * (q[1] + q[0])), C = mod(p[3] * ED_D2 * q[3]), D = mod(2n * p[2] * q[2]);
  const E = B - A, F = D - C, G = D + C, H = B + A;
  return [mod(E * F), mod(G * H), mod(F * G), mod(E * H)];
}
function edMul(k, pt) { let r = [0n, 1n, 1n, 0n], a = pt; while (k > 0n) { if (k & 1n) r = edAdd(r, a); a = edAdd(a, a); k >>= 1n; } return r; }
function edPubFromSeed(seed) {
  const s = sha512(seed).slice(0, 32); s[0] &= 248; s[31] &= 127; s[31] |= 64;
  const pt = edMul(leToBig(s), ED_G), zi = inv(pt[2]), x = mod(pt[0] * zi), y = mod(pt[1] * zi), out = bigToLe(y, 32);
  out[31] |= Number(x & 1n) << 7; return out;
}
// Base58 (алфавит Solana)
const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
function b58enc(b) { let n = 0n; for (const x of b) n = (n << 8n) | BigInt(x); let s = ''; while (n > 0n) { s = B58[Number(n % 58n)] + s; n /= 58n; } for (const x of b) { if (x === 0) s = '1' + s; else break; } return s; }
function b58dec(str) {
  let n = 0n; for (const c of str) { const i = B58.indexOf(c); if (i < 0) throw new Error('b58'); n = n * 58n + BigInt(i); }
  let hex = n.toString(16); if (hex.length % 2) hex = '0' + hex; const body = n === 0n ? [] : hex.match(/../g).map(h => parseInt(h, 16));
  let lead = 0; for (const c of str) { if (c === '1') lead++; else break; } return Uint8Array.from([...new Array(lead).fill(0), ...body]);
}
const isSolAddr = (s) => { try { return b58dec(s).length === 32; } catch (_) { return false; } };

const META = 'valk-stealth:', INFO_SCAN = enc8.encode('valknet/stealth/v1/scan'), INFO_SEED = enc8.encode('valknet/stealth/v1/ed25519-seed');
const NOTE_KIND = 'valk-stealth/1', NOTE_MAX = BUCKET - 20, MEMO_MAX = 100, VALK_MINT = '8LBPjSjXZ4MCRb8XsroUPsJV4r9BMcbwez9CU65ELgPq';
const TOKEN22 = 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb', DEVNET_RPC = 'https://api.devnet.solana.com';
const scanOf = (sk) => { const s = hkdf(sk, new Uint8Array(0), INFO_SCAN, 32); return { sk: s, pk: pubFromPriv(s) }; };
const metaOf = (sk) => META + encodeWithChecksum(cat(pubFromPriv(sk), scanOf(sk).pk), 2);
function parseMeta(m) {
  m = m.trim(); if (!m.startsWith(META)) throw new Error('meta');
  const b = decodeWithChecksum(m.slice(META.length), 2); if (b.length !== 64) throw new Error('meta'); return { route: b.slice(0, 32), scan: b.slice(32) };
}
const seedOf = (shared, E, scanPk) => hkdf(shared, cat(E, scanPk), INFO_SEED, 32);
function stealthCreate(meta) {
  const { route, scan } = parseMeta(meta), e = rnd(32), E = pubFromPriv(e);
  return { E, route, address: b58enc(edPubFromSeed(seedOf(dh(e, scan), E, scan))) };
}
function stealthDerive(sk, E) {
  const sc = scanOf(sk), seed = seedOf(dh(sc.sk, E), E, sc.pk), pub = edPubFromSeed(seed);
  return { seed, pub, address: b58enc(pub) };
}
// ── v2-PQ стелс (как src/stealth.js): мета = route(X25519 ‖ ek) ‖ scan(X25519 ‖ ek); seed из гибридного секрета ──
const META_PQ = 'valk-stealth-pq:', NOTE_KIND_PQ = 'valk-stealth/2-pq', PQ_NOTE_BUCKETS = 4, NOTE_PQ_MAX = PQ_NOTE_BUCKETS * BUCKET - 20;
const INFO_SEED_PQ = enc8.encode('valknet/stealth/pq/v2/ed25519-seed');
const metaPQOf = (sk) => { const r = pqIdOf(sk), c = pqIdOf(scanOf(sk).sk); return META_PQ + encodeWithChecksum(cat(r.x, r.ek, c.x, c.ek), 4); };
function parseMetaPQ(m) {
  m = m.trim(); if (!m.startsWith(META_PQ)) throw new Error('meta');
  const b = decodeWithChecksum(m.slice(META_PQ.length), 4); if (b.length !== 2 * 1216) throw new Error('meta');
  const route = { x: b.slice(0, 32), ek: b.slice(32, 1216) }, scan = { x: b.slice(1216, 1248), ek: b.slice(1248) };
  MLKEM.checkEncapsulationKey(route.ek); MLKEM.checkEncapsulationKey(scan.ek); return { route, scan };
}
function stealthCreatePQ(meta) {
  const { route, scan } = parseMetaPQ(meta), h = hybridEnc(scan);
  return { E: h.E, ct: h.ct, route, pq: true, address: b58enc(edPubFromSeed(hkdf(h.ss, cat(h.E, scan.x), INFO_SEED_PQ, 32))) };
}
function stealthDerivePQ(sk, E, ct) {
  const sc = scanOf(sk), seed = hkdf(hybridDec(sc.sk, E, ct), cat(E, sc.pk), INFO_SEED_PQ, 32), pub = edPubFromSeed(seed);
  return { seed, pub, address: b58enc(pub) };
}
const b64u = (b) => { let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const b64uDec = (s) => { s = String(s).replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); };
function toBase(ui, dec = 9) {
  const m = /^(\d+)(?:\.(\d+))?$/.exec(ui.trim()); if (!m || (m[2] || '').length > dec) throw new Error('amount');
  return (BigInt(m[1]) * 10n ** BigInt(dec) + BigInt((m[2] || '').padEnd(dec, '0') || '0')).toString();
}
function fromBase(b, dec = 9) { const s = BigInt(b).toString().padStart(dec + 1, '0'), f = s.slice(s.length - dec).replace(/0+$/, ''); return s.slice(0, s.length - dec) + (f ? '.' + f : ''); }
function buildNote({ E, address, mint, amount, memo, sig, ct }) {
  const text = ct ? JSON.stringify({ v: 2, k: NOTE_KIND_PQ, e: b58enc(E), q: b64u(ct), a: address, m: mint, n: amount, d: 9, x: memo, s: sig || null, c: 'devnet' })
    : JSON.stringify({ v: 1, k: NOTE_KIND, e: b58enc(E), a: address, m: mint, n: amount, d: 9, x: memo, s: sig || null, c: 'devnet' });
  if (enc8.encode(memo).length > MEMO_MAX) throw new Error('memo');
  if (enc8.encode(text).length > (ct ? NOTE_PQ_MAX : NOTE_MAX)) throw new Error('size'); return text;
}
function parseNote(text) {
  const o = JSON.parse(text), pq = !!o && o.k === NOTE_KIND_PQ && o.v === 2;
  if (!o || (!pq && (o.k !== NOTE_KIND || o.v !== 1)) || !isSolAddr(o.e) || !isSolAddr(o.a)) throw new Error('note');
  let ct = null; if (pq) { try { ct = b64uDec(o.q); } catch (_) { throw new Error('note'); } if (ct.length !== 1088) throw new Error('note'); }
  if (o.m !== 'SOL' && !isSolAddr(o.m)) throw new Error('note');
  if (o.s && b58dec(o.s).length !== 64) throw new Error('note');
  if (!/^\d+$/.test(String(o.n))) throw new Error('note');
  return { E: b58dec(o.e), address: o.a, mint: o.m, amount: String(o.n), decimals: Number.isInteger(o.d) && o.d >= 0 && o.d <= 18 ? o.d : 9, memo: String(o.x || ''), sig: o.s || null, pq, ct };
}
// луковые слои (как src/onion.js): classic ᛚᚢᚲ (X25519) и PQ ᛩᛚᚢᚲ (X25519 + ML-KEM-768 на каждом слое)
const OMAGIC = 'ᛚᚢᚲ', PQ_OMAGIC = 'ᛩᛚᚢᚲ', MAXL = 4, SLOT = 320, PHDR = 1 + 32 + 2 + SLOT, STEP = 32 + 16 + PHDR, PQ_STEP = 32 + 1088 + 16 + PHDR;
const INFO_O = enc8.encode('valknet/onion/v1'), INFO_OPQ = enc8.encode('valknet/onion/pq/v2');
const SUITE_C = {
  magic: OMAGIC, hdr: 32, step: STEP, id: (n) => n,
  wrap(n, payload) { const e = rnd(32), E = pubFromPriv(e); return cat(E, seal(kdf(dh(e, n), cat(E, n), INFO_O), cat(enc8.encode(OMAGIC), E, n), payload)); },
  key(sk, f) { const me = pubFromPriv(sk), E = f.slice(0, 32); return { k: kdf(dh(sk, E), cat(E, me), INFO_O), aad: cat(enc8.encode(OMAGIC), E, me) }; },
};
const SUITE_PQ = {
  magic: PQ_OMAGIC, hdr: 32 + 1088, step: PQ_STEP, id: (n) => n.x,
  wrap(n, payload) { const h = hybridEnc(n); return cat(h.E, h.ct, seal(kdf(h.ss, cat(h.E, n.x), INFO_OPQ), cat(enc8.encode(PQ_OMAGIC), h.E, n.x), payload)); },
  key(sk, f) { const me = pubFromPriv(sk), E = f.slice(0, 32), ct = f.slice(32, 1120); return { k: kdf(hybridDec(sk, E, ct), cat(E, me), INFO_OPQ), aad: cat(enc8.encode(PQ_OMAGIC), E, me) }; },
};
function onionWrap(core, recipient, relays, suite = SUITE_C) {
  const L = relays.length + 1, W = MAXL * suite.step + core.length, lenBuf = (n) => Uint8Array.of(n >> 8, n & 255), z = (n) => new Uint8Array(n);
  let payload = cat(Uint8Array.of(2), z(32), lenBuf(core.length), z(SLOT), core);
  payload = cat(payload, z(W - (L - 1) * suite.step - (suite.hdr + 16) - payload.length));
  let layer = suite.wrap(recipient, payload), next = suite.id(recipient);
  for (let i = relays.length - 1; i >= 0; i--) { payload = cat(Uint8Array.of(1), next, lenBuf(layer.length), z(SLOT), layer); layer = suite.wrap(relays[i], payload); next = suite.id(relays[i]); }
  const frame = cat(layer, rnd(W - layer.length));
  return { onion: suite.magic + encodeWithChecksum(frame), size: frame.length, next };
}
function onionPeel(onion, sk) {
  const p = onion.replace(/\s+/g, ''), suite = p.startsWith(PQ_OMAGIC) ? SUITE_PQ : SUITE_C; if (!p.startsWith(suite.magic)) throw new Error('magic');
  const frame = decodeWithChecksum(p.slice(suite.magic.length)), W = frame.length;
  if (W <= suite.hdr + 16) throw new Error('layer');
  let key; try { key = suite.key(sk, frame); } catch (_) { throw new Error('layer'); }
  for (let d = 0; d < MAXL; d++) {
    const S = W - d * suite.step; if (S <= suite.hdr + 16) break; let pl; try { pl = open(key.k, key.aad, frame.subarray(suite.hdr, S)); } catch (_) { continue; }
    const len = (pl[33] << 8) | pl[34], inner = pl.subarray(PHDR, PHDR + len); if (inner.length !== len) break;
    if (pl[0] === 2) return { type: 'deliver', frame: inner.slice(), pq: suite === SUITE_PQ };
    if (pl[0] === 1) return { type: 'forward', next: addrOf(pl.slice(1, 33)), onion: suite.magic + encodeWithChecksum(cat(inner, rnd(W - inner.length))), size: W };
    break;
  }
  throw new Error('layer');
}

// ═════════════════════════ ValkNet App additions (wallet · Solana devnet · relay chat) ═════════════════════════
// ── Ed25519 signing (RFC 8032) — needed to sign Solana transactions on-device ──
const ED_L = (1n << 252n) + 27742317777372353535851937790883648493n;
const modL = (x) => { const r = x % ED_L; return r >= 0n ? r : r + ED_L; };
function edEncode(pt) { const zi = inv(pt[2]), x = mod(pt[0] * zi), y = mod(pt[1] * zi), out = bigToLe(y, 32); out[31] |= Number(x & 1n) << 7; return out; }
/** seed(32) → Solana keypair { address, publicKey, secretKey(64, solana-keygen format), sign(msg) } */
function edKeypair(seed) {
  seed = Uint8Array.from(seed); if (seed.length !== 32) throw new Error('seed');
  const h = sha512(seed), s = h.slice(0, 32); s[0] &= 248; s[31] &= 127; s[31] |= 64;
  const a = leToBig(s), prefix = h.slice(32), publicKey = edEncode(edMul(a, ED_G));
  const sign = (msg) => {
    const r = modL(leToBig(sha512(cat(prefix, msg)))), R = edEncode(edMul(r, ED_G));
    const k = modL(leToBig(sha512(cat(R, publicKey, msg))));
    return cat(R, bigToLe(modL(r + k * a), 32));
  };
  return { seed, publicKey, address: b58enc(publicKey), secretKey: cat(seed, publicKey), sign };
}
/** Import a Solana secret: JSON array of 64 (solana-keygen), Base58 64-byte secret (Phantom export) or 32-byte seed. */
function parseSolanaSecret(input) {
  const s = String(input).trim(); let b;
  if (s.startsWith('[')) { const a = JSON.parse(s); if (!Array.isArray(a)) throw new Error('key'); b = Uint8Array.from(a); }
  else b = b58dec(s);
  if (b.length !== 64 && b.length !== 32) throw new Error('key');
  const kp = edKeypair(b.slice(0, 32));
  if (b.length === 64 && !eq(kp.publicKey, b.slice(32))) throw new Error('key-mismatch');
  return kp;
}

// ── Solana: PDA / ATA / transactions (same layout as src/solana-stealth.js) ──
const SYSTEM_PROGRAM = '11111111111111111111111111111111', ATA_PROGRAM = 'ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL';
const LAMPORTS_PER_SIG = 5000n, GAS_LAMPORTS = 3000000n, VALK_DECIMALS = 9;
/** Ed25519 point decoding and signature verification (RFC 8032, cofactorless), for the signed relay registry. */
function edDecode(bytes) {
  const b = Uint8Array.from(bytes); if (b.length !== 32) return null; const sign = b[31] >> 7; b[31] &= 0x7f; const y = leToBig(b); if (y >= P) return null;
  const y2 = mod(y * y), u = mod(y2 - 1n), v = mod(ED_D * y2 + 1n), x2 = mod(u * inv(v));
  let x = powmod(x2, (P + 3n) / 8n);
  if (mod(x * x) !== x2) { x = mod(x * powmod(2n, (P - 1n) / 4n)); if (mod(x * x) !== x2) return null; }
  if (x === 0n && sign) return null; if (Number(x & 1n) !== sign) x = P - x;
  return [x, y, 1n, mod(x * y)];
}
function edVerify(publicKey, msg, sig) {
  try {
    publicKey = Uint8Array.from(publicKey); sig = Uint8Array.from(sig); if (publicKey.length !== 32 || sig.length !== 64) return false;
    const A = edDecode(publicKey), R = edDecode(sig.subarray(0, 32)), s = leToBig(sig.slice(32)); if (!A || !R || s >= ED_L) return false;
    const k = modL(leToBig(sha512(cat(sig.subarray(0, 32), publicKey, msg))));
    return eq(edEncode(edMul(s, ED_G)), edEncode(edAdd(R, edMul(k, A))));
  } catch (_) { return false; }
}
function isOnCurve(bytes) {
  const b = Uint8Array.from(bytes); b[31] &= 0x7f; const y = leToBig(b); if (y >= P) return false;
  const y2 = mod(y * y), u = mod(y2 - 1n), v = mod(ED_D * y2 + 1n), x2 = mod(u * inv(v));
  if (x2 === 0n) return true; return powmod(x2, (P - 1n) / 2n) === 1n;
}
function findPDA(seeds, programId) {
  const pid = b58dec(programId);
  for (let bump = 255; bump >= 0; bump--) { const h = sha256(cat(...seeds, Uint8Array.of(bump), pid, enc8.encode('ProgramDerivedAddress'))); if (!isOnCurve(h)) return b58enc(h); }
  throw new Error('pda');
}
const ataOf = (owner, mint = APP.mint, prog = TOKEN22) => findPDA([b58dec(owner), b58dec(prog), b58dec(mint)], ATA_PROGRAM);
const cu16 = (n) => { const o = []; do { let b = n & 0x7f; n >>= 7; if (n) b |= 0x80; o.push(b); } while (n); return Uint8Array.from(o); };
const u64le = (n) => { const b = new Uint8Array(8); new DataView(b.buffer).setBigUint64(0, BigInt(n), true); return b; };
const am = (pubkey, isSigner, isWritable) => ({ pubkey, isSigner, isWritable });
const IX = {
  systemTransfer: (from, to, lamports) => ({ programId: SYSTEM_PROGRAM, keys: [am(from, true, true), am(to, false, true)], data: cat(Uint8Array.of(2, 0, 0, 0), u64le(lamports)) }),
  createAtaIdempotent: (payer, ata, owner, mint, prog = TOKEN22) => ({ programId: ATA_PROGRAM,
    keys: [am(payer, true, true), am(ata, false, true), am(owner, false, false), am(mint, false, false), am(SYSTEM_PROGRAM, false, false), am(prog, false, false)], data: Uint8Array.of(1) }),
  transferChecked: (src, mint, dst, authority, amount, decimals, prog = TOKEN22) => ({ programId: prog,
    keys: [am(src, false, true), am(mint, false, false), am(dst, false, true), am(authority, true, false)], data: cat(Uint8Array.of(12), u64le(amount), Uint8Array.of(decimals)) }),
  closeAccount: (account, dest, owner, prog = TOKEN22) => ({ programId: prog, keys: [am(account, false, true), am(dest, false, true), am(owner, true, false)], data: Uint8Array.of(9) }),
};
function compileMessage(feePayer, instructions, blockhash) {
  const acc = new Map();
  const add = (k, s, w) => { const e = acc.get(k); if (e) { e.s ||= s; e.w ||= w; } else acc.set(k, { k, s, w }); };
  add(feePayer, true, true);
  for (const i of instructions) { for (const m of i.keys) add(m.pubkey, m.isSigner, m.isWritable); add(i.programId, false, false); }
  const all = [...acc.values()], rank = (a) => (a.k === feePayer ? 0 : a.s && a.w ? 1 : a.s ? 2 : a.w ? 3 : 4);
  all.sort((a, b) => rank(a) - rank(b));
  const keys = all.map((a) => a.k), idx = new Map(keys.map((k, i) => [k, i])), nSig = all.filter((a) => a.s).length;
  const header = Uint8Array.of(nSig, all.filter((a) => a.s && !a.w).length, all.filter((a) => !a.s && !a.w).length);
  const compiled = instructions.map((i) => cat(Uint8Array.of(idx.get(i.programId)), cu16(i.keys.length), Uint8Array.from(i.keys.map((m) => idx.get(m.pubkey))), cu16(i.data.length), i.data));
  return { message: cat(header, cu16(keys.length), ...keys.map(b58dec), b58dec(blockhash), cu16(compiled.length), ...compiled), signerKeys: keys.slice(0, nSig) };
}
function signTx(feePayer, instructions, blockhash, signers) {
  const { message, signerKeys } = compileMessage(feePayer, instructions, blockhash);
  const sigs = signerKeys.map((k) => { const s = signers.find((x) => x.address === k); if (!s) throw new Error('missing signer ' + k); return s.sign(message); });
  return { raw: cat(cu16(sigs.length), ...sigs, message), signature: b58enc(sigs[0]), message };
}
const b64std = (b) => { let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); };

// ── RPC (devnet only) ──
const APP = { rpc: DEVNET_RPC, relay: '', mint: VALK_MINT, fetch: (...a) => fetch(...a), sleep: (ms) => new Promise((r) => setTimeout(r, ms)) };
async function rpc(method, params = []) {
  const res = await APP.fetch(APP.rpc, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) });
  if (!res.ok) throw new Error(`RPC ${method}: HTTP ${res.status}`);
  const j = await res.json(); if (j.error) throw new Error(`RPC ${method}: ${j.error.message}`); return j.result;
}
async function getBalances(address, mint = APP.mint) {
  const [bal, toks] = await Promise.all([rpc('getBalance', [address, { commitment: 'confirmed' }]),
    rpc('getTokenAccountsByOwner', [address, { mint }, { encoding: 'jsonParsed', commitment: 'confirmed' }])]);
  let amount = 0n, decimals = VALK_DECIMALS;
  for (const a of toks.value) { const ta = a.account.data.parsed.info.tokenAmount; amount += BigInt(ta.amount); decimals = ta.decimals; }
  return { lamports: BigInt(bal.value), valk: amount, decimals };
}
async function confirmSig(signature, timeoutMs = 60000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    const { value: [st] } = await rpc('getSignatureStatuses', [[signature], { searchTransactionHistory: true }]);
    if (st?.err) throw new Error('transaction failed: ' + JSON.stringify(st.err));
    if (st && (st.confirmationStatus === 'confirmed' || st.confirmationStatus === 'finalized')) return signature;
    await APP.sleep(1200);
  }
  throw new Error('confirmation timeout ' + signature);
}
async function sendIxs(payerKp, instructions, extra = []) {
  const { value } = await rpc('getLatestBlockhash', [{ commitment: 'confirmed' }]);
  const { raw, signature } = signTx(payerKp.address, instructions, value.blockhash, [payerKp, ...extra]);
  await rpc('sendTransaction', [b64std(raw), { encoding: 'base64', preflightCommitment: 'confirmed' }]);
  await confirmSig(signature);
  return signature;
}
async function airdrop(address, lamports = 1000000000n) { const sig = await rpc('requestAirdrop', [address, Number(lamports)]); await confirmSig(sig); return sig; }
const explorerTx = (sig) => `https://explorer.solana.com/tx/${sig}?cluster=devnet`;
const explorerAddr = (a) => `https://explorer.solana.com/address/${a}?cluster=devnet`;
async function sendSol(kp, to, lamports) { if (!isSolAddr(to)) throw new Error('address'); return sendIxs(kp, [IX.systemTransfer(kp.address, to, BigInt(lamports))]); }
/** Public VALK transfer: creates the recipient's Token-2022 ATA if needed (paid by sender). */
async function sendValkPublic(kp, toOwner, amountBase) {
  if (!isSolAddr(toOwner)) throw new Error('address');
  const src = ataOf(kp.address), dst = ataOf(toOwner);
  return sendIxs(kp, [IX.createAtaIdempotent(kp.address, dst, toOwner, APP.mint), IX.transferChecked(src, APP.mint, dst, kp.address, BigInt(amountBase), VALK_DECIMALS)]);
}
/** Stealth instructions: fund a fresh one-time address (ATA + VALK + a little SOL "gas" so the recipient can claim without linking wallets). */
function stealthFundIxs(payer, oneTime, amountBase, gas = GAS_LAMPORTS, mint = APP.mint) {
  const dst = ataOf(oneTime, mint);
  return [IX.createAtaIdempotent(payer, dst, oneTime, mint), IX.transferChecked(ataOf(payer, mint), mint, dst, payer, BigInt(amountBase), VALK_DECIMALS),
    ...(gas > 0n ? [IX.systemTransfer(payer, oneTime, gas)] : [])];
}
/** Sender side: meta (valk-stealth-pq:… or valk-stealth:…) → one-time address, fund it on devnet, return the signed cheque (note). */
async function stealthSend(kp, meta, amountBase, memo = '') {
  const s = meta.trim().startsWith(META_PQ) ? stealthCreatePQ(meta) : stealthCreate(meta);
  const signature = await sendIxs(kp, stealthFundIxs(kp.address, s.address, amountBase));
  const note = buildNote({ E: s.E, ct: s.ct, address: s.address, mint: APP.mint, amount: String(amountBase), memo, sig: signature });
  return { note, signature, address: s.address, route: s.route, pq: !!s.pq };
}
/** Recipient side: note → one-time keypair (throws if the cheque is not for this identity). */
function stealthOpenNote(noteText, sk) {
  const n = parseNote(noteText), d = n.pq ? stealthDerivePQ(sk, n.E, n.ct) : stealthDerive(sk, n.E);
  if (d.address !== n.address) throw new Error('cheque is not for this identity');
  return { note: n, keypair: edKeypair(d.seed) };
}
/** Sweep a one-time address into dest (token first, account closed, then the SOL remainder). Fees paid by the one-time "gas". */
async function stealthClaim(oneKp, dest, mint = APP.mint) {
  const txs = [], b = await getBalances(oneKp.address, mint);
  if (b.lamports < LAMPORTS_PER_SIG) throw new Error('no SOL for the fee on the one-time address');
  if (b.valk > 0n) {
    const src = ataOf(oneKp.address, mint), dst = ataOf(dest, mint);
    txs.push({ kind: 'token', signature: await sendIxs(oneKp, [IX.createAtaIdempotent(oneKp.address, dst, dest, mint),
      IX.transferChecked(src, mint, dst, oneKp.address, b.valk, b.decimals), IX.closeAccount(src, dest, oneKp.address)]) });
  }
  const lamports = BigInt((await rpc('getBalance', [oneKp.address, { commitment: 'confirmed' }])).value), out = lamports - LAMPORTS_PER_SIG;
  if (out > 0n) txs.push({ kind: 'sol', signature: await sendIxs(oneKp, [IX.systemTransfer(oneKp.address, dest, out)]) });
  if (!txs.length) throw new Error('nothing to claim');
  return txs;
}

// ── Chat & cheque envelopes over the ciphertext-only relay ──
// mailbox id = SHA-256("valknet/app/v1/mailbox" ‖ X25519 route key)[0..16] — the relay sees only this id and opaque runes.
const MBOX_INFO = enc8.encode('valknet/app/v1/mailbox');
const mailboxOf = (routeX) => hexOf(sha256(cat(MBOX_INFO, routeX)).subarray(0, 16));
const contactIdOf = (meta) => hexOf(sha256(enc8.encode(meta.replace(/\s+/g, ''))).subarray(0, 16));
/** Contact = the PQ stealth meta-address (route X25519+ML-KEM ‖ scan X25519+ML-KEM): one string for chat AND private payments. */
function parseContact(str) {
  const meta = String(str).replace(/\s+/g, ''); const { route, scan } = parseMetaPQ(meta);
  return { meta, route, scan, id: contactIdOf(meta), mbox: mailboxOf(route.x), fp: fingerprint(route.x) };
}

// ── Contact safety runes (display only — encryption is unchanged) ──
// Elder Futhark, 24 runes of the U+16A0 block. This is a pairwise verification fingerprint
// (like Signal safety numbers): both parties independently derive the same 20-rune string
// from their X25519 + ML-KEM-768 public keys. 20 × log2(24) ≈ 91.73 bits (≥ 80).
// Construction: SHA-256("valknet-rune-fp-v1" ‖ lo ‖ hi) where lo, hi are the two parties'
// (X25519 ‖ ML-KEM-768 ek) blobs sorted lexicographically, then unbiased base-24 encoding
// by rejection sampling (skip bytes ≥ 240 = 24×10). Extra SHA-256(digest ‖ counter) blocks
// are only used if the first digest doesn't yield 20 accepted bytes.
const FUTHARK24 = [...'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ'];
const RUNE_FP_TAG = 'valknet-rune-fp-v1', RUNE_FP_SELF_TAG = 'valknet-rune-fp-self-v1', RUNE_FP_LEN = 20;
function cmpBytes(a, b) {
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return a.length - b.length;
}
function partyKeyBlob(party) {
  if (!party || !(party.x instanceof Uint8Array) || party.x.length !== 32 || !(party.ek instanceof Uint8Array) || party.ek.length !== 1184) throw new Error('party keys');
  return cat(party.x, party.ek);
}
/** Unbiased map of a digest onto n Elder Futhark runes (rejection sampling). */
function encodeFuthark24(seed, n = RUNE_FP_LEN) {
  let out = '', i = 0, round = 0, buf = seed;
  while (out.length < n) {
    if (i >= buf.length) { round++; if (round > 32) throw new Error('rune encode'); buf = sha256(cat(seed, Uint8Array.of(round))); i = 0; }
    const b = buf[i++];
    if (b >= 240) continue;
    out += FUTHARK24[b % 24];
  }
  return out;
}
function formatRuneFp(runes) {
  const s = [...String(runes)].filter((r) => r !== ' ' && r !== '\u00a0').join('');
  const parts = [];
  for (let i = 0; i < s.length; i += 5) parts.push(s.slice(i, i + 5));
  return parts.join(' ');
}
function parseRuneFp(s) {
  const r = [...String(s || '')].filter((c) => c !== ' ' && c !== '\u00a0');
  if (r.length !== RUNE_FP_LEN || r.some((c) => !FUTHARK24.includes(c))) throw new Error('rune fingerprint');
  return r.join('');
}
function runeFingerprint(a, b) {
  const A = partyKeyBlob(a), B = partyKeyBlob(b);
  const [lo, hi] = cmpBytes(A, B) <= 0 ? [A, B] : [B, A];
  return formatRuneFp(encodeFuthark24(sha256(cat(enc8.encode(RUNE_FP_TAG), lo, hi))));
}
function selfRuneFingerprint(party) {
  return formatRuneFp(encodeFuthark24(sha256(cat(enc8.encode(RUNE_FP_SELF_TAG), partyKeyBlob(party)))));
}
function myContact(sk) { const meta = metaPQOf(sk); return { ...parseContact(meta), mbox: mailboxOf(pubFromPriv(sk)) }; }
/** Seal {k:'msg'|'cheque', ...} for a contact: PQ hybrid packet (sealed sender, padded). */
function sealEnvelope(body, skS, contact) { return encryptPacketPQ(JSON.stringify({ v: 1, ...body }), skS, contact.route).packet; }
/** Open an envelope with my sk → { body, senderPub, sender } (throws if not for me / tampered). */
function openEnvelope(packet, sk) {
  const r = openAny(packet, sk); const body = JSON.parse(r.text);
  if (!body || body.v !== 1 || (body.k !== 'msg' && body.k !== 'cheque')) throw new Error('envelope');
  return { body, senderPub: r.senderPub, sender: r.sender };
}
/** The sender's claimed contact must belong to the key that actually sealed the packet. */
function verifySender(contact, senderPub) { return eq(contact.route.x, senderPub); }
async function relayJson(path, init) {
  const res = await APP.fetch(APP.relay + path, init); const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.error || `relay HTTP ${res.status}`); return j;
}
const RELAY_MAX_TTL_MS = 14 * 24 * 3600 * 1000;
const CHAT_TTL = { off: 0, '1h': 3600_000, '24h': 86_400_000, '7d': 7 * 86_400_000 };
function clampRelayExp(exp, now = Date.now()) {
  const e = Number(exp);
  if (!Number.isFinite(e) || e <= now) return 0;
  return Math.min(Math.floor(e), now + RELAY_MAX_TTL_MS);
}
function purgeExpiredMsgs(msgs, now = Date.now()) {
  if (!Array.isArray(msgs)) return [];
  return msgs.filter((m) => !(m && m.exp && Number(m.exp) <= now));
}
/** Parse a scanned QR / pasted string: invite or pay link, stealth meta, or Solana address. */
function parseScannedText(raw) {
  const s = String(raw || '').trim();
  if (!s) return null;
  const hashAt = s.indexOf('#');
  const hash = hashAt >= 0 ? s.slice(hashAt) : (/^(pay|c)=/i.test(s) ? '#' + s : '');
  const link = hash ? parseLink(hash) : null;
  if (link) return { kind: link.type, link, text: s };
  if (s.startsWith('valk-stealth-pq:')) return { kind: 'meta', text: s };
  if (typeof isSolAddr === 'function' && isSolAddr(s)) return { kind: 'address', text: s };
  return { kind: 'unknown', text: s };
}
const relayPost = (mbox, packet, exp) => {
  const e = clampRelayExp(exp);
  if (e) return relayJson(`/api/mbox/${mbox}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ data: packet, exp: e }) });
  return relayJson(`/api/mbox/${mbox}`, { method: 'POST', headers: { 'content-type': 'text/plain;charset=utf-8' }, body: packet });
};
const relayFetch = (mbox, after = 0) => relayJson(`/api/mbox/${mbox}?after=${after}`);
const dirPut = (meta) => relayJson('/api/dir', { method: 'POST', headers: { 'content-type': 'text/plain;charset=utf-8' }, body: meta });
async function dirGet(id) {
  const j = await relayJson(`/api/dir/${id}`); if (contactIdOf(j.meta) !== id) throw new Error('directory entry does not match its id');
  return parseContact(j.meta);
}
/** Send a chat message or a cheque to a contact through the relay. */
async function sendEnvelope(body, sk, contact, exp) { const e = clampRelayExp(exp); const packet = sealEnvelope(e ? { ...body, exp: e } : body, sk, contact); return { ...(await relayPostMulti(contact.mbox, packet, e || undefined)), packet, exp: e || undefined }; }

// ── Open relay network: several independent ciphertext-only relays (home relay + signed registry + your own) ──
// Senders post the same sealed packet to N relays (rendezvous-ranked per mailbox, home first for backward compatibility);
// recipients poll every known relay (≤ 8), merge, and dedupe by the ciphertext hash. A relay that is down is skipped.
const REGISTRY_PUB = '4b1a45462c38214d1e08528010948645fd1b9c0cd5804b00d64d807d6629ff6f';
const REGISTRY_URLS = ['/relays.json', 'https://valknet-playground.valknet.workers.dev/relays.json'];
const RELAY_POLL_MAX = 8, RELAY_TIMEOUT_MS = 6000;
Object.assign(APP, { homeUrl: '', registry: [], custom: [], fanout: 3, receipts: true, health: {} });
const normRelayUrl = (url) => { const u = new URL(String(url).trim()); if (!/^https?:$/.test(u.protocol)) throw new Error('relay URL must start with https://'); return u.origin; };
const relayKey = (url) => (url || APP.homeUrl || 'home');
const relayBase = (url) => (!url || url === APP.homeUrl ? '' : url);
const relayOrigin = (url) => (relayBase(url) || APP.homeUrl);
async function fetchT(url, init = {}, ms = RELAY_TIMEOUT_MS) {
  const ac = typeof AbortController === 'function' ? new AbortController() : null, t = ac && setTimeout(() => ac.abort(), ms);
  try { return await APP.fetch(url, ac ? { ...init, signal: ac.signal } : init); } finally { if (t) clearTimeout(t); }
}
async function relayJsonAt(url, path, init) {
  const t0 = Date.now(), k = relayKey(url);
  try {
    const res = await fetchT(relayBase(url) + path, init); const j = await res.json().catch(() => ({}));
    if (!res.ok && res.status >= 500) throw new Error(j.error || `relay HTTP ${res.status}`);
    APP.health[k] = { ...(APP.health[k] || {}), ok: true, ms: Date.now() - t0, at: Date.now(), err: '' };
    if (!res.ok) throw Object.assign(new Error(j.error || `relay HTTP ${res.status}`), { status: res.status });
    return j;
  } catch (e) { if (!e.status) APP.health[k] = { ...(APP.health[k] || {}), ok: false, at: Date.now(), err: String(e.message || e).slice(0, 80) }; throw e; }
}
/** All relays this client knows: home first, then registry, then custom (deduped). */
function relayPool() {
  const out = [''], seen = new Set([relayKey('')]);
  for (const r of [...APP.registry, ...APP.custom]) { let u; try { u = normRelayUrl(r.url || r); } catch (_) { continue; } const k = relayKey(relayBase(u)); if (!seen.has(k)) { seen.add(k); out.push(relayBase(u)); } }
  return out;
}
/** Rendezvous ranking: home first, others by SHA-256(mailbox ‖ relay). Deterministic, so every sender ranks a mailbox's relays the same way. */
function pickRelays(mbox, pool = relayPool(), n = APP.fanout) {
  const home = pool.includes('') ? [''] : [];
  const rest = pool.filter((u) => u !== '').map((u) => [hexOf(sha256(enc8.encode(mbox + '|' + relayKey(u)))), u]).sort((a, b) => (a[0] < b[0] ? -1 : 1)).map((x) => x[1]);
  return [...home, ...rest].map((u, i) => ({ url: u, rank: i, primary: i < Math.max(1, n) }));
}
function relayPostAt(url, mbox, packet, exp) {
  const e = clampRelayExp(exp);
  if (e) return relayJsonAt(url, `/api/mbox/${mbox}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ data: packet, exp: e }) });
  return relayJsonAt(url, `/api/mbox/${mbox}`, { method: 'POST', headers: { 'content-type': 'text/plain;charset=utf-8' }, body: packet });
}
/** Post one packet to N relays; on failure fall over to the next-ranked relay. Throws only if no relay accepted it. */
async function relayPostMulti(mbox, packet, exp, n = APP.fanout) {
  const ranked = pickRelays(mbox, relayPool(), n), want = Math.min(Math.max(1, n), ranked.length), delivered = [], failed = [];
  let first = null, i = 0;
  while (delivered.length < want && i < ranked.length) {
    const batch = ranked.slice(i, i + (want - delivered.length)); i += batch.length;
    const res = await Promise.allSettled(batch.map((r) => relayPostAt(r.url, mbox, packet, exp)));
    res.forEach((r, j) => { if (r.status === 'fulfilled') { delivered.push(relayKey(batch[j].url)); first ||= r.value; } else failed.push({ relay: relayKey(batch[j].url), error: String(r.reason && r.reason.message || r.reason) }); });
  }
  if (!delivered.length) throw new Error('no relay accepted the message' + (failed[0] ? ': ' + failed[0].error : ''));
  return { ...first, delivered, failed };
}
const packetHash = (data) => hexOf(sha256(enc8.encode(String(data))));
/** Poll every known relay (≤ 8). Returns merged items (deduped by ciphertext hash, oldest first) and updated per-relay cursors. */
async function relayFetchMulti(mbox, cursors = {}) {
  const pool = relayPool().slice(0, RELAY_POLL_MAX), next = { ...cursors }, byHash = new Map(), errors = [];
  await Promise.all(pool.map(async (url) => {
    const k = relayKey(url);
    try {
      for (let guard = 0; guard < 10; guard++) {
        const r = await relayJsonAt(url, `/api/mbox/${mbox}?after=${next[k] || 0}`);
        if ((next[k] || 0) > (r.last || 0)) next[k] = 0; // relay was reset → start over (dedupe protects us)
        for (const it of r.items || []) { const h = it.h || packetHash(it.data); const prev = byHash.get(h); const one = { ...it, h, relay: k, relays: prev ? [...prev.relays, { relay: k, seq: it.seq }] : [{ relay: k, seq: it.seq }] }; byHash.set(h, prev ? { ...prev, relays: one.relays } : one); next[k] = Math.max(next[k] || 0, it.seq); }
        if ((r.items || []).length < 100) break;
      }
    } catch (e) { errors.push({ relay: k, error: String(e.message || e) }); }
  }));
  if (errors.length === pool.length) throw new Error('all relays unreachable');
  return { items: [...byHash.values()].sort((a, b) => a.ts - b.ts), cursors: next, errors, polled: pool.map(relayKey) };
}
/** Per-epoch receipt key, derived from the identity secret (unlinkable to the wallet; one key per day). */
function receiptKey(sk, epoch) { const e = new Uint8Array(4); new DataView(e.buffer).setUint32(0, epoch); return edKeypair(sha256(cat(enc8.encode('valknet/receipt/v1'), Uint8Array.from(sk), e))); }
const EPOCH_MS = 24 * 3600 * 1000, epochOf = (t = Date.now()) => Math.floor(t / EPOCH_MS);
const receiptMessage = (relay, epoch, h) => `valknet-receipt/v1|${relay}|${epoch}|${h}`;
/** A signed delivery receipt: "relay R served me ciphertext h in epoch e". */
function makeReceipt(sk, relay, mbox, seq, h, epoch = epochOf()) {
  const kp = receiptKey(sk, epoch);
  return { v: 1, relay, epoch, mbox, seq, h, pk: hexOf(kp.publicKey), sig: hexOf(kp.sign(enc8.encode(receiptMessage(relay, epoch, h)))) };
}
const verifyReceipt = (r) => !!r && /^[0-9a-f]{64}$/.test(r.pk || '') && /^[0-9a-f]{128}$/.test(r.sig || '') && edVerify(unhex(r.pk), enc8.encode(receiptMessage(r.relay, r.epoch, r.h)), unhex(r.sig));
const unhex = (h) => Uint8Array.from(String(h).match(/../g) || [], (x) => parseInt(x, 16));
/** Send receipts for items I opened, grouped by the relay(s) that served them. Best-effort; relays without receipts support are skipped. */
async function sendReceipts(sk, mbox, items) {
  if (!APP.receipts || !items.length) return { sent: 0 };
  const by = new Map(), epoch = epochOf();
  for (const it of items) for (const r of it.relays || [{ relay: it.relay, seq: it.seq }]) { const url = r.relay === relayKey('') ? '' : r.relay; if (!by.has(url)) by.set(url, []); by.get(url).push(makeReceipt(sk, relayOrigin(url), mbox, r.seq, it.h, epoch)); }
  let sent = 0;
  await Promise.all([...by].map(async ([url, list]) => { for (let i = 0; i < list.length; i += 100) { try { const j = await relayJsonAt(url, '/api/receipt', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ receipts: list.slice(i, i + 100) }) }); sent += j.accepted || 0; } catch (_) {} } }));
  return { sent };
}
/** Signed relay registry: {v:1, payload:"<json>", sig, pub}. The payload lists relays; the signature must verify against REGISTRY_PUB. */
function verifyRegistry(doc, pub = REGISTRY_PUB) {
  if (!doc || typeof doc.payload !== 'string' || !/^[0-9a-f]{128}$/.test(doc.sig || '') || !/^[0-9a-f]{64}$/.test(pub || '')) throw new Error('registry: malformed');
  if (!edVerify(unhex(pub), enc8.encode(doc.payload), unhex(doc.sig))) throw new Error('registry: bad signature');
  const j = JSON.parse(doc.payload); if (j.network !== 'solana-devnet' || !Array.isArray(j.relays)) throw new Error('registry: wrong network');
  return { ...j, relays: j.relays.filter((r) => { try { normRelayUrl(r.url); return true; } catch (_) { return false; } }).slice(0, 32) };
}
async function loadRegistry(urls = REGISTRY_URLS) {
  let best = null;
  for (const url of urls) { try { const res = await fetchT(url, {}, 5000); if (!res.ok) continue; const reg = verifyRegistry(await res.json()); if (!best || (reg.seq || 0) > (best.seq || 0)) best = reg; } catch (_) {} }
  if (best) APP.registry = best.relays; return best;
}
/** Health check: /api/health + /api/info (latency, version, reward address). */
async function relayCheck(url) {
  const base = relayBase(url), k = relayKey(base), t0 = Date.now();
  try {
    const h = await relayJsonAt(base, '/api/health'); if (h.service !== 'valknet-relay') throw new Error('not a ValkNet relay');
    let info = {}; try { info = await relayJsonAt(base, '/api/info'); } catch (_) {}
    APP.health[k] = { ok: true, ms: Date.now() - t0, at: Date.now(), err: '', version: h.version || 'legacy', name: info.name || '', reward: info.reward || '', receipts: !!h.receipts };
  } catch (e) { APP.health[k] = { ...(APP.health[k] || {}), ok: false, at: Date.now(), err: String(e.message || e).slice(0, 80) }; }
  return APP.health[k];
}
/** Directory entries are public contact cards: publish to every relay, read from the first that has it. */
async function dirPutAll(meta) { const r = await Promise.allSettled(relayPool().slice(0, RELAY_POLL_MAX).map((u) => relayJsonAt(u, '/api/dir', { method: 'POST', headers: { 'content-type': 'text/plain;charset=utf-8' }, body: meta }))); const ok = r.find((x) => x.status === 'fulfilled'); if (!ok) throw new Error('directory unreachable'); return ok.value; }
async function dirGetAny(id) {
  let last; for (const u of relayPool().slice(0, RELAY_POLL_MAX)) { try { const j = await relayJsonAt(u, `/api/dir/${id}`); if (contactIdOf(j.meta) !== id) throw new Error('directory entry does not match its id'); return parseContact(j.meta); } catch (e) { last = e; } }
  throw last || new Error('not found');
}

/** Test VALK faucet (devnet): the relay co-signs a token transfer; the app rebuilds the exact message itself, so the user only ever signs
 *  "create my token account + receive VALK" (fee and ATA rent are paid by the user's devnet SOL). */
async function requestFaucet(kp) {
  const info = await relayJson('/api/faucet');
  const [mine0, pool] = await Promise.all([getBalances(kp.address, VALK_MINT), getBalances(info.address, VALK_MINT)]);
  if (pool.valk < BigInt(info.amount)) throw new Error('The test VALK faucet is empty right now — try again later.');
  if (mine0.lamports < 2500000n) throw new Error('Your wallet needs ~0.0025 devnet SOL for the fee and token account. Get devnet SOL first.');
  const { value } = await rpc('getLatestBlockhash', [{ commitment: 'confirmed' }]);
  const j = await relayJson('/api/faucet', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ address: kp.address, blockhash: value.blockhash }) });
  if (j.faucet !== info.address || j.blockhash !== value.blockhash) throw new Error('unexpected faucet response');
  const amount = BigInt(j.amount); if (amount <= 0n || amount > 10000000000000n || !isSolAddr(j.faucet)) throw new Error('unexpected faucet response');
  const mine = ataOf(kp.address, VALK_MINT);
  const ixs = [IX.createAtaIdempotent(kp.address, mine, kp.address, VALK_MINT), IX.transferChecked(ataOf(j.faucet, VALK_MINT), VALK_MINT, mine, j.faucet, amount, VALK_DECIMALS)];
  const { message, signerKeys } = compileMessage(kp.address, ixs, j.blockhash);
  if (signerKeys.length !== 2 || signerKeys[0] !== kp.address || signerKeys[1] !== j.faucet) throw new Error('unexpected faucet signers');
  const mySig = kp.sign(message), raw = cat(cu16(2), mySig, b58dec(j.signature), message), signature = b58enc(mySig);
  await rpc('sendTransaction', [b64std(raw), { encoding: 'base64', preflightCommitment: 'confirmed' }]);
  await confirmSig(signature);
  return { signature, amount };
}

// ── Fee-sponsored faucet: the faucet is the fee payer, creates the user's token account and drips a little SOL, so a wallet with 0 SOL can start ──
const FAUCET_DRIP = 5500000n, FAUCET_MIN_SOL = 9000000n;
function sponsoredFaucetIxs(user, faucetAddr, amount, drip = FAUCET_DRIP) {
  const mine = ataOf(user, VALK_MINT);
  return [IX.createAtaIdempotent(faucetAddr, mine, user, VALK_MINT),
    IX.transferChecked(ataOf(faucetAddr, VALK_MINT), VALK_MINT, mine, faucetAddr, BigInt(amount), VALK_DECIMALS),
    IX.systemTransfer(faucetAddr, user, BigInt(drip))];
}
const codeErr = (code, msg) => Object.assign(new Error(msg), { code });
/** The user signs nothing and needs no SOL. The app rebuilds the exact message itself and only attaches the faucet's signature. */
async function requestSponsored(kp) {
  const info = await relayJson('/api/faucet');
  const [pool, mine0] = await Promise.all([getBalances(info.address, VALK_MINT), getBalances(kp.address, VALK_MINT)]);
  if (pool.valk < BigInt(info.amount)) throw codeErr('EMPTY', 'The test-token tap is empty right now. Please try again later.');
  if (pool.lamports < FAUCET_MIN_SOL) throw codeErr('SPONSOR_OUT', 'Free fee sponsoring is used up for now.');
  const amount = BigInt(info.amount), drip = BigInt(info.drip || FAUCET_DRIP);
  if (amount <= 0n || amount > 10000000000000n || drip > 20000000n || !isSolAddr(info.address)) throw new Error('unexpected faucet response');
  const { value } = await rpc('getLatestBlockhash', [{ commitment: 'confirmed' }]);
  const j = await relayJson('/api/faucet', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ address: kp.address, blockhash: value.blockhash, mode: 'sponsored' }) });
  if (j.faucet !== info.address || j.blockhash !== value.blockhash) throw new Error('unexpected faucet response');
  const { message, signerKeys } = compileMessage(info.address, sponsoredFaucetIxs(kp.address, info.address, amount, drip), value.blockhash);
  if (signerKeys.length !== 1 || signerKeys[0] !== info.address) throw new Error('unexpected faucet signers');
  const sigBytes = b58dec(j.signature), raw = cat(cu16(1), sigBytes, message), signature = b58enc(sigBytes);
  await rpc('sendTransaction', [b64std(raw), { encoding: 'base64', preflightCommitment: 'confirmed' }]);
  await confirmSig(signature);
  return { signature, amount, drip, sponsored: true, balanceBefore: mine0 };
}

// ── Swap to VALK + pay network fees in VALK (devnet demo; mainnet = config change) ──
// Everything about the swap lives in SWAP_CONFIG. `active` picks the network: 'devnet' settles with a treasury + test tokens (no value),
// 'mainnet' would route through the Jupiter aggregator (quote + swap) against a real VALK/USDC or VALK/SOL pool. XRP has no native Solana token → not offered.
const SWAP_CONFIG = {
  active: 'devnet',
  label: 'Test network, demo rate, not real money · Тестовая сеть, демо-курс, не настоящие деньги',
  limits: { maxOutValk: 1000, perAddressSwapsDay: 5, perAddressValkDay: 2000, dailyValkBudget: 20000, claimsDay: 60, claimPerAddressDay: 1, ipOpsDay: 20 },
  // Fee payer in VALK: the relay pays SOL; the user pays this much VALK (base units, 9 dec) to the treasury inside the same transaction.
  fee: { valk: 50000000n, valkWithNewAccount: 250000000n, maxTransfers: 2, perAddressDay: 20, dailyTotal: 300, dailyNewAccounts: 40, maxMessageBytes: 1232 },
  networks: {
    devnet: {
      provider: 'treasury', cluster: 'devnet', valkMint: VALK_MINT,
      // `rate` = VALK per 1 whole token — arbitrary round demo numbers, NOT market prices. `claim` = free test tokens per address per day (omitted for native SOL; get it from a public devnet faucet).
      tokens: {
        SOL: { native: true, decimals: 9, name: 'Devnet SOL', rate: 500n },
        tUSDT: { mint: '88kiNoZ6Radn1Txw9ovvwywExRGcjfQ25CYHdunr96Bf', decimals: 6, name: 'Test USDT', rate: 10n, claim: '100' },
        tBTC: { mint: '5FKfuhhikqi8ZzsJQ3QJZptRen3GLCL34ihbWsGsWG9k', decimals: 8, name: 'Test BTC', rate: 2000n, claim: '0.1' },
        tETH: { mint: '5B2NtcpUGKadQcepkB5XEWJ3sQL9ycZmbzoHZbwo2Ggu', decimals: 8, name: 'Test ETH', rate: 200n, claim: '1' },
        tXRP: { mint: 'J3Wj2eYfhab9amsqDdQvKko32hjTa4AT6gRu5Y1kqMqP', decimals: 6, name: 'Test XRP', rate: 5n, claim: '100' },
      },
    },
    mainnet: {
      provider: 'jupiter', cluster: 'mainnet-beta', valkMint: '', // set when VALK exists on mainnet
      jupiter: { api: 'https://lite-api.jup.ag/swap/v1', slippageBps: 50 }, rpc: 'https://api.mainnet-beta.solana.com',
      // Reference mainnet mints (verify before shipping). Real tokens only; no XRP.
      tokens: {
        SOL: { mint: 'So11111111111111111111111111111111111111112', decimals: 9, name: 'SOL', native: true },
        USDC: { mint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', decimals: 6, name: 'USDC' },
        USDT: { mint: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', decimals: 6, name: 'USDT' },
        wBTC: { mint: '3NZ9JMVBmGAqocybic2c7LQCJScmgsAZ6vQqTDzcqmJh', decimals: 8, name: 'Wrapped BTC (Wormhole)' },
        wETH: { mint: '7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs', decimals: 8, name: 'Wrapped ETH (Wormhole)' },
      },
    },
  },
};
const swapNet = () => SWAP_CONFIG.networks[SWAP_CONFIG.active];
const swapTokenOf = (sym) => { const t = Object.prototype.hasOwnProperty.call(swapNet().tokens, sym) ? swapNet().tokens[sym] : null; if (!t) throw new Error('unknown token ' + sym); return t; };
/** VALK out (base units, 9 dec) for `amountIn` base units of a demo-rate test token. Rounds down; refuses dust and oversized swaps. */
function swapQuote(sym, amountIn) {
  const t = swapTokenOf(sym); if (swapNet().provider !== 'treasury') throw new Error('demo quote is devnet-only');
  const a = BigInt(amountIn); if (a <= 0n) throw new Error('amount must be positive');
  const out = a * t.rate * 10n ** BigInt(VALK_DECIMALS) / 10n ** BigInt(t.decimals);
  if (out <= 0n) throw new Error('amount too small');
  if (out > BigInt(SWAP_CONFIG.limits.maxOutValk) * 10n ** 9n) throw new Error(`swap too large (max ${SWAP_CONFIG.limits.maxOutValk} VALK per swap)`);
  return { out, rate: t.rate, decimals: t.decimals };
}
const claimBase = (sym) => { const t = swapTokenOf(sym); if (t.native || !t.claim) throw new Error(sym + ' is not claimable here — get devnet SOL from a public faucet'); return BigInt(toBase(t.claim, t.decimals)); };
/** Strict parse of a /api/swap request body (also used by the Worker). */
function parseSwapRequest(b) {
  b = b || {}; const action = b.action;
  if (action !== 'claim' && action !== 'swap') throw new Error('unknown action');
  if (!isSolAddr(String(b.address || ''))) throw new Error('invalid Solana address');
  if (!isSolAddr(String(b.blockhash || ''))) throw new Error('invalid blockhash');
  const t = swapTokenOf(String(b.symbol));
  if (action === 'claim' && (t.native || !t.claim)) throw new Error(b.symbol + ' is not claimable here — get devnet SOL from a public faucet');
  const r = { action, address: b.address, symbol: b.symbol, blockhash: b.blockhash };
  if (action === 'swap') { if (!/^\d{1,20}$/.test(String(b.amount))) throw new Error('invalid amount'); r.amountIn = BigInt(b.amount); r.out = swapQuote(b.symbol, r.amountIn).out; }
  return r;
}
const faucetValkAta = (faucet) => ataOf(faucet, VALK_MINT);
function claimIxs(user, faucet, sym) {
  const t = swapTokenOf(sym), mine = ataOf(user, t.mint);
  return [IX.createAtaIdempotent(faucet, mine, user, t.mint), IX.transferChecked(ataOf(faucet, t.mint), t.mint, mine, faucet, claimBase(sym), t.decimals)];
}
/** Atomic devnet swap: user sends the asset to the treasury (user signs), treasury sends VALK back (faucet signs). Fee payer = faucet.
 *  Native SOL is a System transfer to the treasury address (no wrap). Test tokens are Token-2022 transferChecked. */
function swapIxs(user, faucet, sym, amountIn) {
  const t = swapTokenOf(sym), { out } = swapQuote(sym, amountIn), mine = ataOf(user, VALK_MINT);
  const pay = t.native ? IX.systemTransfer(user, faucet, BigInt(amountIn))
    : IX.transferChecked(ataOf(user, t.mint), t.mint, ataOf(faucet, t.mint), user, BigInt(amountIn), t.decimals);
  return [IX.createAtaIdempotent(faucet, mine, user, VALK_MINT), pay,
    IX.transferChecked(ataOf(faucet, VALK_MINT), VALK_MINT, mine, faucet, out, VALK_DECIMALS)];
}
const swapRequestMessage = (r, faucet) => compileMessage(faucet, r.action === 'claim' ? claimIxs(r.address, faucet, r.symbol) : swapIxs(r.address, faucet, r.symbol, r.amountIn), r.blockhash);

// ── Pay network fees in VALK: the relay is fee payer, the user's own transfers + a VALK fee to the treasury ride in one transaction ──
function decodeLegacyMessage(msg) {
  let p = 0; const need = (n) => { if (p + n > msg.length) throw new Error('truncated message'); };
  const sv = () => { let n = 0, s = 0; for (;;) { need(1); const b = msg[p++]; n |= (b & 0x7f) << s; if (!(b & 0x80)) return n; s += 7; if (s > 14) throw new Error('bad length'); } };
  need(3); if (msg[0] & 0x80) throw new Error('versioned transactions are not accepted'); const h = { sigs: msg[0], roSigned: msg[1], roUnsigned: msg[2] }; p = 3;
  const nk = sv(); if (nk > 32) throw new Error('too many accounts'); const keys = []; for (let i = 0; i < nk; i++) { need(32); keys.push(b58enc(msg.subarray(p, p + 32))); p += 32; }
  need(32); const blockhash = b58enc(msg.subarray(p, p + 32)); p += 32; const ni = sv(); if (ni > 8) throw new Error('too many instructions'); const ixs = [];
  for (let i = 0; i < ni; i++) { need(1); const pi = msg[p++], na = sv(); need(na); const acc = Array.from(msg.subarray(p, p + na)); p += na; const dl = sv(); need(dl); const data = msg.slice(p, p + dl); p += dl; ixs.push({ pi, acc, data }); }
  if (p !== msg.length) throw new Error('trailing bytes'); return { h, keys, blockhash, ixs };
}
/** Server-side gate for the VALK fee-payer relay. The faucet signs only if the message is: fee payer = faucet, one extra signer (the user), only VALK
 *  transferChecked from the user's own token account (authority = user) + at most one create-ATA paid by the faucet, and one transfer of ≥ the fee to the treasury.
 *  The faucet's own key can never be a source, authority, or recipient-owner of a transfer, so the fee payer cannot be drained beyond network fees. */
function verifyFeePayerMessage(msg, faucet) {
  const F = SWAP_CONFIG.fee; if (msg.length > F.maxMessageBytes) throw new Error('message too large');
  const d = decodeLegacyMessage(msg), K = d.keys, treasury = faucetValkAta(faucet);
  if (d.h.sigs !== 2 || K[0] !== faucet || K.length < 4) throw new Error('fee payer must be the relay and there must be exactly one user signer');
  const user = K[1]; if (user === faucet || !isSolAddr(user)) throw new Error('bad user signer');
  if (K.filter((k) => k === faucet).length !== 1 || new Set(K).size !== K.length) throw new Error('duplicate accounts');
  const userAta = ataOf(user, VALK_MINT);
  let transfers = 0, creates = 0, fee = 0n; const dsts = [];
  for (const ix of d.ixs) {
    const prog = K[ix.pi], a = ix.acc.map((i) => { if (i >= K.length) throw new Error('bad account index'); return K[i]; });
    if (prog === TOKEN22 && ix.data.length === 10 && ix.data[0] === 12) {
      if (a.length !== 4 || a[1] !== VALK_MINT || a[0] !== userAta || a[3] !== user || ix.data[9] !== VALK_DECIMALS) throw new Error('only VALK transfers from your own account are allowed');
      if (a[2] === userAta) throw new Error('transfer to self');
      const amt = new DataView(ix.data.buffer, ix.data.byteOffset + 1, 8).getBigUint64(0, true); if (amt <= 0n) throw new Error('zero transfer');
      transfers++; if (a[2] === treasury) fee += amt; else dsts.push(a[2]);
    } else if (prog === ATA_PROGRAM && ix.data.length === 1 && ix.data[0] === 1) {
      if (a.length !== 6 || a[0] !== faucet || a[3] !== VALK_MINT || a[5] !== TOKEN22 || a[4] !== SYSTEM_PROGRAM || a[1] !== ataOf(a[2], VALK_MINT) || a[2] === faucet) throw new Error('only one VALK token-account creation is allowed');
      creates++;
    } else throw new Error('instruction not allowed');
  }
  if (transfers < 2 || transfers > F.maxTransfers + 1 || creates > 1) throw new Error('unexpected instruction set');
  const need = creates ? F.valkWithNewAccount : F.valk; if (fee < need) throw new Error(`fee too low (need ${fromBase(need)} VALK)`);
  if (dsts.length < 1) throw new Error('no payment instruction');
  for (let i = 0; i < K.length; i++) if (K[i] === faucet && i !== 0) throw new Error('relay key reused');
  return { user, fee, creates, transfers };
}
/** User-side: build a regular VALK transfer paid for in VALK. Returns the message the relay is asked to co-sign. */
function feePayerPayIxs(user, faucet, to, amountBase, dstExists) {
  const F = SWAP_CONFIG.fee, dst = ataOf(to, VALK_MINT), mine = ataOf(user, VALK_MINT), ixs = [];
  if (!dstExists) ixs.push(IX.createAtaIdempotent(faucet, dst, to, VALK_MINT));
  ixs.push(IX.transferChecked(mine, VALK_MINT, dst, user, BigInt(amountBase), VALK_DECIMALS));
  ixs.push(IX.transferChecked(mine, VALK_MINT, faucetValkAta(faucet), user, dstExists ? F.valk : F.valkWithNewAccount, VALK_DECIMALS));
  return ixs;
}
async function accountExists(address) { const r = await rpc('getAccountInfo', [address, { encoding: 'base64', commitment: 'confirmed' }]); return !!(r && r.value); }
/** Send VALK paying the network fee in VALK (user needs 0 SOL). */
async function sendValkFeeInValk(kp, to, amountBase) {
  if (!isSolAddr(to)) throw new Error('address');
  const info = await relayJson('/api/feepay'); if (!isSolAddr(info.address)) throw new Error('unexpected relay response');
  const [exists, mine, pool] = await Promise.all([accountExists(ataOf(to, VALK_MINT)), getBalances(kp.address, VALK_MINT), getBalances(info.address, VALK_MINT)]);
  if (pool.lamports < FAUCET_MIN_SOL) throw codeErr('SPONSOR_OUT', 'The fee relay has no SOL left for now. Try again later.');
  const fee = exists ? SWAP_CONFIG.fee.valk : SWAP_CONFIG.fee.valkWithNewAccount;
  if (mine.valk < BigInt(amountBase) + fee) throw new Error(`Not enough VALK: you need the amount plus a ${fromBase(fee)} VALK network fee.`);
  const { value } = await rpc('getLatestBlockhash', [{ commitment: 'confirmed' }]);
  const { message, signerKeys } = compileMessage(info.address, feePayerPayIxs(kp.address, info.address, to, amountBase, exists), value.blockhash);
  if (signerKeys.length !== 2 || signerKeys[0] !== info.address || signerKeys[1] !== kp.address) throw new Error('unexpected signers');
  const j = await relayJson('/api/feepay', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ message: b64std(message) }) });
  const mySig = kp.sign(message), raw = cat(cu16(2), b58dec(j.signature), mySig, message);
  await rpc('sendTransaction', [b64std(raw), { encoding: 'base64', preflightCommitment: 'confirmed' }]);
  const signature = j.signature; await confirmSig(signature); return { signature, fee }; // a tx id is its first signature = the fee payer's (relay's)
}

// ── Swap client: provider chosen by SWAP_CONFIG (devnet treasury demo | Jupiter on mainnet) ──
async function swapInfo() { return relayJson('/api/swap'); }
async function swapRequest(kp, action, symbol, amountIn) {
  const info = await swapInfo(); if (!isSolAddr(info.address)) throw new Error('unexpected swap response');
  const t = swapTokenOf(symbol); if (action === 'claim' && (t.native || !t.claim)) throw new Error(symbol + ' is not claimable here — get devnet SOL from a public faucet');
  const fetches = [getBalances(info.address, VALK_MINT), getBalances(kp.address, t.native ? undefined : t.mint)];
  if (!t.native && action === 'claim') fetches.push(getBalances(info.address, t.mint));
  const [pool, mine, srcPool] = await Promise.all(fetches);
  if (pool.lamports < FAUCET_MIN_SOL) throw codeErr('SPONSOR_OUT', 'Free fee sponsoring is used up for now. Try again later.');
  const need = action === 'claim' ? claimBase(symbol) : swapQuote(symbol, amountIn).out;
  if (action === 'claim' && srcPool.valk < need) throw codeErr('EMPTY', 'The test-token tap is empty right now. Please try again later.');
  if (action === 'swap') {
    if (pool.valk < need) throw codeErr('EMPTY', 'The VALK pool is empty right now. Please try again later.');
    const have = t.native ? mine.lamports : mine.valk;
    if (have < BigInt(amountIn)) throw new Error(t.native ? 'You don’t have enough SOL. Get practice SOL at faucet.solana.com (devnet), then try again.' : `You don’t have enough ${symbol}. Get free ${symbol} first.`);
  }
  const { value } = await rpc('getLatestBlockhash', [{ commitment: 'confirmed' }]);
  const req = { action, address: kp.address, symbol, blockhash: value.blockhash, ...(action === 'swap' ? { amount: String(amountIn) } : {}) };
  const j = await relayJson('/api/swap', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(req) });
  if (j.faucet !== info.address || j.blockhash !== value.blockhash) throw new Error('unexpected swap response');
  const { message, signerKeys } = swapRequestMessage({ ...req, ...(action === 'swap' ? { amountIn: BigInt(amountIn) } : {}) }, info.address);
  const fsig = b58dec(j.signature);
  let raw, signature;
  if (action === 'claim') { if (signerKeys.length !== 1) throw new Error('unexpected signers'); raw = cat(cu16(1), fsig, message); signature = b58enc(fsig); }
  else { if (signerKeys.length !== 2 || signerKeys[0] !== info.address || signerKeys[1] !== kp.address) throw new Error('unexpected signers'); const ms = kp.sign(message); raw = cat(cu16(2), fsig, ms, message); signature = b58enc(fsig); }
  await rpc('sendTransaction', [b64std(raw), { encoding: 'base64', preflightCommitment: 'confirmed' }]);
  await confirmSig(signature); return { signature, amount: need };
}
const requestTestToken = (kp, symbol) => swapRequest(kp, 'claim', symbol);
/** Sign a serialized Solana transaction (legacy or v0) returned by an aggregator such as Jupiter: puts our signature in our slot. */
function signSerializedTx(b64, kp) {
  const raw = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)); let p = 0; const sv = () => { let n = 0, s = 0; for (;;) { const b = raw[p++]; n |= (b & 0x7f) << s; if (!(b & 0x80)) return n; s += 7; } };
  const ns = sv(), sigAt = p; p += 64 * ns; const msg = raw.slice(p); let q = msg[0] & 0x80 ? 1 : 0; const req = msg[q]; q += 3; let n = 0, s = 0; for (;;) { const b = msg[q++]; n |= (b & 0x7f) << s; if (!(b & 0x80)) break; s += 7; }
  let idx = -1; for (let i = 0; i < Math.min(req, n); i++) if (b58enc(msg.subarray(q + 32 * i, q + 32 * i + 32)) === kp.address) idx = i;
  if (idx < 0 || ns !== req) throw new Error('transaction does not need our signature');
  const out = raw.slice(); out.set(kp.sign(msg), sigAt + 64 * idx); return out;
}
/** Mainnet path: Jupiter quote → swap transaction → user signs → send. Disabled until SWAP_CONFIG.active = 'mainnet' and networks.mainnet.valkMint is set. */
async function jupiterSwap(kp, symbol, amountIn) {
  const net = swapNet(); if (net.provider !== 'jupiter' || !net.valkMint) throw new Error('Mainnet swaps are not enabled yet (devnet demo only).');
  const t = swapTokenOf(symbol), J = net.jupiter, get = async (u, init) => { const r = await APP.fetch(u, init); if (!r.ok) throw new Error('Jupiter HTTP ' + r.status); return r.json(); };
  const quote = await get(`${J.api}/quote?inputMint=${t.mint}&outputMint=${net.valkMint}&amount=${BigInt(amountIn)}&slippageBps=${J.slippageBps}`);
  const sw = await get(`${J.api}/swap`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ quoteResponse: quote, userPublicKey: kp.address, wrapAndUnwrapSol: true }) });
  const raw = signSerializedTx(sw.swapTransaction, kp);
  const sig = await APP.fetch(net.rpc, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'sendTransaction', params: [b64std(raw), { encoding: 'base64', skipPreflight: false }] }) }).then((r) => r.json());
  if (sig.error) throw new Error(sig.error.message); return { signature: sig.result, amount: BigInt(quote.outAmount) };
}
/** One entry point for the UI: devnet demo treasury today, Jupiter on mainnet later. */
function swapToValk(kp, symbol, amountIn) { return swapNet().provider === 'jupiter' ? jupiterSwap(kp, symbol, amountIn) : swapRequest(kp, 'swap', symbol, amountIn); }

// ── Share links: #c=<contact id>&n=<name> (invite), #pay=<contact id>&a=<amount>&m=<memo>&n=<name> (payment request) ──
const cleanText = (x, n) => String(x || '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, n);
function parseLink(hash) {
  const p = new URLSearchParams(String(hash || '').replace(/^#/, '')), pay = p.get('pay'), id = (pay || p.get('c') || '').toLowerCase();
  if (!/^[0-9a-f]{32}$/.test(id)) return null;
  const out = { type: pay ? 'pay' : 'invite', id, name: cleanText(p.get('n'), 24) };
  if (pay) { out.memo = cleanText(p.get('m'), 90); const a = p.get('a'); if (a) { try { const b = toBase(a); if (BigInt(b) > 0n) { out.amount = a.trim(); out.base = b; } } catch (_) {} } }
  return out;
}
function makeLink(origin, { type = 'invite', id, name = '', amount = '', memo = '' }) {
  const q = new URLSearchParams(); q.set(type === 'pay' ? 'pay' : 'c', id);
  if (type === 'pay') { if (amount) q.set('a', String(amount).trim()); if (memo) q.set('m', cleanText(memo, 90)); }
  if (name) q.set('n', cleanText(name, 24));
  return origin.replace(/\/$/, '') + '/#' + q.toString();
}

if (typeof globalThis !== 'undefined') globalThis.VALK = {
  APP, ALPHABET, encodeWithChecksum, decodeWithChecksum, sha256, sha512, hkdf, pubFromPriv, addrOf, secretOf, secretFrom, fingerprint, rnd, cat, eq, hexOf,
  FUTHARK24, RUNE_FP_TAG, RUNE_FP_SELF_TAG, RUNE_FP_LEN, encodeFuthark24, formatRuneFp, parseRuneFp, partyKeyBlob, runeFingerprint, selfRuneFingerprint,
  MLKEM, pqIdOf, pqAddrOf, parsePQAddr, encryptPacketPQ, openAny, encryptPacket, metaOf, metaPQOf, parseMetaPQ, stealthCreate, stealthCreatePQ, stealthDerive, stealthDerivePQ,
  buildNote, parseNote, toBase, fromBase, b58enc, b58dec, isSolAddr, edKeypair, parseSolanaSecret, isOnCurve, findPDA, ataOf, IX, compileMessage, signTx, b64std,
  rpc, getBalances, confirmSig, sendIxs, airdrop, sendSol, sendValkPublic, stealthFundIxs, stealthSend, stealthOpenNote, stealthClaim, explorerTx, explorerAddr,
  requestFaucet, requestSponsored, sponsoredFaucetIxs, FAUCET_DRIP, FAUCET_MIN_SOL, parseLink, makeLink, parseScannedText, mailboxOf, contactIdOf, parseContact, myContact, sealEnvelope, openEnvelope, verifySender, relayPost, relayFetch, dirPut, dirGet, sendEnvelope,
  clampRelayExp, purgeExpiredMsgs, CHAT_TTL, RELAY_MAX_TTL_MS, edVerify, edDecode, REGISTRY_PUB, REGISTRY_URLS, normRelayUrl, relayKey, relayPool, pickRelays, relayPostAt, relayPostMulti, relayFetchMulti, packetHash,
  SWAP_CONFIG, swapNet, swapTokenOf, swapQuote, claimBase, parseSwapRequest, swapRequestMessage, claimIxs, swapIxs, faucetValkAta, decodeLegacyMessage, verifyFeePayerMessage, feePayerPayIxs, sendValkFeeInValk, swapInfo, requestTestToken, swapToValk, signSerializedTx, accountExists,
  receiptKey, makeReceipt, verifyReceipt, receiptMessage, epochOf, EPOCH_MS, sendReceipts, verifyRegistry, loadRegistry, relayCheck, dirPutAll, dirGetAny, unhex, VALK_MINT, TOKEN22, DEVNET_RPC, GAS_LAMPORTS, META_PQ, PQ_MAGIC,
};
