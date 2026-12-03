// ValkNet v2-PQ: гибридный постквантовый KEM  X25519 + ML-KEM-768 (NIST FIPS 203)  → HKDF-SHA256 → ChaCha20-Poly1305.
//
// Зачем: X25519 ломается алгоритмом Шора на будущем квантовом компьютере. Противник может уже сегодня
// записывать рунические пакеты («harvest now, decrypt later»), а расшифровать их потом. В гибриде общий
// секрет зависит И от X25519, И от ML-KEM-768 — чтобы раскрыть сообщение, нужно сломать ОБА.
//
// Ключи. Из одного и того же секрета valk-sk:… (32 байта) детерминированно выводятся:
//   x25519Secret = valk-sk                       (как в v1 — адрес valk:… не меняется)
//   mlkemSeed    = HKDF-SHA256(valk-sk, salt="", info="valknet/pq/v2/ml-kem-768/seed", 64) = d ‖ z  (FIPS 203 KeyGen_internal)
// Публичный PQ-адрес:  valk-pq:ᚠᚢᚦ…  =  руны( X25519_pub(32) ‖ ML-KEM-768 ek(1184) ) + контрольная сумма.
//
// Гибридный KEM (отправитель → получатель R = (X_R, ek_R)):
//   e ← X25519 эфемерный,  ss_x = X25519(e, X_R)
//   (ct, ss_m) ← ML-KEM-768.Encaps(ek_R)
//   ss = HKDF-SHA256( ikm  = ss_x ‖ ss_m,
//                     salt = X_R ‖ SHA3-256(ek_R),
//                     info = "ValkNet-PQ-v2-X25519-MLKEM768" ‖ ct ‖ E,  L = 32 )
// (комбинатор в духе X-Wing: привязка к шифртексту ML-KEM и эфемерному ключу X25519 → нельзя «пересадить» части)
//
// PQ-пакет (версия 3):  ᛩᚹᚨᛚᚲ + руны( 0x03 ‖ E(32) ‖ ct(1088) ‖ AEAD_A( S(32) ‖ AEAD_B(pad(msg)) ) )
//   kA = HKDF(ss,             salt = E ‖ X_R, "valknet/pq/v2/A")  — прячет отправителя
//   kB = HKDF(ss ‖ DH(S,X_R), salt = E ‖ X_R, "valknet/pq/v2/B")  — шифрует текст и аутентифицирует отправителя
//   AAD = заголовок(1121) ‖ X_R. Padding — как в v1 (кратно 512 байт).
//
// Бэкенд ML-KEM-768: нативный OpenSSL 3.5 (node:crypto, Node ≥ 24) если доступен, иначе — src/mlkem768.js
// (чистый JS, тот же код работает в браузере). Тесты сверяют оба байт-в-байт.
import * as nodeCrypto from 'node:crypto';
import { encodeWithChecksum, decodeWithChecksum, RuneError } from './runes.js';
import {
  toPriv, toPub, publicFromPrivate, generateKeyPair, addressFromPublic, padMessage, unpadMessage,
  openPacket as openPacketV1, encrypt as encryptV1, PACKET_MAGIC, ValkCryptoError, _dh as dh, _kdf as kdf, _seal as seal, _open as open,
} from './crypto.js';
import * as MLKEM from './mlkem768.js';

const { createHash, createHmac, createPrivateKey, createPublicKey, hkdfSync, randomBytes } = nodeCrypto;

export const PQ_SUITE = 'X25519 + ML-KEM-768 (NIST FIPS 203) · HKDF-SHA256 · ChaCha20-Poly1305';
export const PQ_VERSION = 3;
export const PQ_PACKET_MAGIC = 'ᛩᚹᚨᛚᚲ';      // ᛩ (U+16E9) — «квантовая» метка; не входит в 32-рунный алфавит данных
export const PQ_ADDR_PREFIX = 'valk-pq:';
export const PQ_COMBINER_LABEL = 'ValkNet-PQ-v2-X25519-MLKEM768';
export const { EK_BYTES, DK_BYTES, CT_BYTES, SS_BYTES } = MLKEM;
export const PQ_PUBLIC_BYTES = 32 + EK_BYTES;  // 1216
export const PQ_KEM_OVERHEAD = 32 + CT_BYTES;   // 1120 байт на проводе на один гибридный KEM
export const PQ_HEADER_BYTES = 1 + PQ_KEM_OVERHEAD; // 1121
const INFO_SEED = Buffer.from('valknet/pq/v2/ml-kem-768/seed');
const LABEL_A = Buffer.from('valknet/pq/v2/A'), LABEL_B = Buffer.from('valknet/pq/v2/B');
const COMBINER = Buffer.from(PQ_COMBINER_LABEL);

// ───────────── бэкенд ML-KEM-768 ─────────────
const SPKI_MLKEM768 = Buffer.from('308204b2300b0609608648016503040402038204a100', 'hex');
const PKCS8_SEED_MLKEM768 = Buffer.from('3054020100300b060960864801650304040204428040', 'hex') // OneAsymmetricKey { seed [0] 64 байта };
/** Есть ли нативный ML-KEM-768 в node:crypto (OpenSSL ≥ 3.5, Node ≥ 24). */
export const NATIVE_MLKEM = (() => {
  try {
    if (typeof nodeCrypto.encapsulate !== 'function' || typeof nodeCrypto.decapsulate !== 'function') return false;
    const { publicKey, privateKey } = nodeCrypto.generateKeyPairSync('ml-kem-768');
    const r = nodeCrypto.encapsulate(publicKey);
    return Buffer.from(nodeCrypto.decapsulate(privateKey, r.ciphertext)).equals(Buffer.from(r.sharedKey));
  } catch { return false; }
})();
// VALKNET_MLKEM=js — принудительно чистый JS (например, чтобы прогнать все тесты на src/mlkem768.js)
let backend = NATIVE_MLKEM && globalThis.process?.env?.VALKNET_MLKEM !== 'js' ? 'native' : 'js';
/** 'native' (OpenSSL) или 'js' (src/mlkem768.js). Переключатель — для тестов перекрёстной совместимости. */
export function setMlkemBackend(b) {
  if (b !== 'native' && b !== 'js') throw new ValkCryptoError('бэкенд ML-KEM: native | js');
  if (b === 'native' && !NATIVE_MLKEM) throw new ValkCryptoError('нативный ML-KEM-768 недоступен (нужен Node ≥ 24 / OpenSSL ≥ 3.5)');
  backend = b; idCache.clear();
}
export const getMlkemBackend = () => backend;

export const nativeMlkem = NATIVE_MLKEM ? {
  privateFromSeed: (seed) => createPrivateKey({ key: Buffer.concat([PKCS8_SEED_MLKEM768, seed]), format: 'der', type: 'pkcs8' }),
  publicFromEk: (ek) => createPublicKey({ key: Buffer.concat([SPKI_MLKEM768, ek]), format: 'der', type: 'spki' }),
  ekFromPrivate: (priv) => Buffer.from(createPublicKey(priv).export({ format: 'der', type: 'spki' })).subarray(SPKI_MLKEM768.length),
  encaps(ek) { const r = nodeCrypto.encapsulate(this.publicFromEk(ek)); return { ct: Buffer.from(r.ciphertext), ss: Buffer.from(r.sharedKey) }; },
  decaps: (priv, ct) => Buffer.from(nodeCrypto.decapsulate(priv, ct)),
} : null;

function kemEncaps(ek) {
  if (ek.length !== EK_BYTES) throw new ValkCryptoError('ML-KEM-768: ключ инкапсуляции должен быть 1184 байта');
  if (backend === 'native') {
    MLKEM.checkEncapsulationKey(new Uint8Array(ek)); // та же модульная проверка FIPS 203 §7.2, что и в JS
    return nativeMlkem.encaps(ek);
  }
  const r = MLKEM.encapsulate(new Uint8Array(ek));
  return { ct: Buffer.from(r.cipherText), ss: Buffer.from(r.sharedSecret) };
}
function kemDecaps(id, ct) {
  if (!ct || ct.length !== CT_BYTES) throw new ValkCryptoError('ML-KEM-768: шифртекст должен быть 1088 байт');
  if (backend === 'native') return nativeMlkem.decaps(id.mlkemNative, ct);
  return Buffer.from(MLKEM.decapsulate(id.mlkemSecret, new Uint8Array(ct)));
}

// ───────────── PQ-личность ─────────────
const idCache = new Map();
/** valk-sk (Buffer[32] | 'valk-sk:…') → { x25519Secret, x25519Public, mlkemSeed, ek, address, pqAddress } (кэшируется). */
export function pqIdentity(secret) {
  const sk = toPriv(secret), key = backend + sk.toString('hex');
  const hit = idCache.get(key); if (hit) return hit;
  const mlkemSeed = Buffer.from(hkdfSync('sha256', sk, Buffer.alloc(0), INFO_SEED, 64));
  const x25519Public = publicFromPrivate(sk);
  let ek, mlkemNative = null, mlkemSecret = null;
  if (backend === 'native') { mlkemNative = nativeMlkem.privateFromSeed(mlkemSeed); ek = nativeMlkem.ekFromPrivate(mlkemNative); }
  else { const kp = MLKEM.keygenFromSeed(new Uint8Array(mlkemSeed)); ek = Buffer.from(kp.publicKey); mlkemSecret = kp.secretKey; }
  const id = Object.freeze({
    x25519Secret: Buffer.from(sk), x25519Public, mlkemSeed, ek, mlkemNative, mlkemSecret,
    address: addressFromPublic(x25519Public), pqAddress: encodePQPublic(x25519Public, ek),
  });
  if (idCache.size > 64) idCache.delete(idCache.keys().next().value);
  idCache.set(key, id);
  return id;
}
export const pqAddressFromSecret = (secret) => pqIdentity(secret).pqAddress;
export const encodePQPublic = (x25519Public, ek) => PQ_ADDR_PREFIX + encodeWithChecksum(Buffer.concat([x25519Public, ek]), 4);
export const isPQAddress = (x) => typeof x === 'string' && x.trim().startsWith(PQ_ADDR_PREFIX);

/** 'valk-pq:…' | { x25519, ek } | Buffer[1216] → { x25519: Buffer[32], ek: Buffer[1184] } (с проверкой ek по FIPS 203). */
export function toPQPub(x) {
  let b;
  if (isPQAddress(x)) b = decodeWithChecksum(x.trim().slice(PQ_ADDR_PREFIX.length), 4);
  else if (Buffer.isBuffer(x)) b = x;
  else if (x && Buffer.isBuffer(x.x25519) && Buffer.isBuffer(x.ek)) b = Buffer.concat([x.x25519, x.ek]);
  else throw new ValkCryptoError('ожидался PQ-адрес valk-pq:… (X25519 + ML-KEM-768)');
  if (b.length !== PQ_PUBLIC_BYTES) throw new ValkCryptoError('неверная длина PQ-адреса (ожидалось 32 + 1184 байт)');
  const ek = Buffer.from(b.subarray(32));
  try { MLKEM.checkEncapsulationKey(new Uint8Array(ek)); } catch { throw new ValkCryptoError('ключ ML-KEM-768 в PQ-адресе повреждён'); }
  return { x25519: Buffer.from(b.subarray(0, 32)), ek };
}
/** Классический адрес valk:… (маршрутный идентификатор) из PQ-адреса. */
export const classicAddressOf = (pq) => addressFromPublic(toPQPub(pq).x25519);

// ───────────── гибридный KEM ─────────────
/** HKDF-SHA256 (RFC 5869) с L = 32 — через HMAC, т.к. info тут длиннее лимита 1024 байт у hkdfSync. */
function hkdf32(ikm, salt, info) {
  const prk = createHmac('sha256', salt).update(ikm).digest();
  return createHmac('sha256', prk).update(info).update(Buffer.from([1])).digest();
}
export function combineSharedSecrets(ssX, ssM, ct, ephemeral, recipientX, ek) {
  const salt = Buffer.concat([recipientX, createHash('sha3-256').update(ek).digest()]);
  return hkdf32(Buffer.concat([ssX, ssM]), salt, Buffer.concat([COMBINER, ct, ephemeral]));
}
/** Отправитель: → { ephemeral: E(32), ciphertext: ct(1088), sharedSecret(32) } */
export function hybridEncapsulate(recipient) {
  const R = toPQPub(recipient);
  const e = generateKeyPair();
  const ssX = dh(e.privateKey, R.x25519);
  const { ct, ss: ssM } = kemEncaps(R.ek);
  return { ephemeral: e.publicKey, ciphertext: ct, sharedSecret: combineSharedSecrets(ssX, ssM, ct, e.publicKey, R.x25519, R.ek) };
}
/** Получатель: valk-sk + (E, ct) → sharedSecret(32). Подменённый ct даёт «случайный» секрет (неявный отказ ML-KEM). */
export function hybridDecapsulate(secret, ephemeral, ciphertext) {
  const id = pqIdentity(secret);
  if (!Buffer.isBuffer(ephemeral) || ephemeral.length !== 32) throw new ValkCryptoError('эфемерный ключ X25519 должен быть 32 байта');
  const ssX = dh(id.x25519Secret, ephemeral);
  const ssM = kemDecaps(id, ciphertext);
  return combineSharedSecrets(ssX, ssM, ciphertext, ephemeral, id.x25519Public, id.ek);
}

// ───────────── PQ-пакеты (sealed sender, как v1, но ключ — гибридный) ─────────────
export const pqFrameToPacket = (frame) => PQ_PACKET_MAGIC + encodeWithChecksum(frame);
export function pqPacketToFrame(packet) {
  const p = String(packet).replace(/\s+/g, '');
  if (!p.startsWith(PQ_PACKET_MAGIC)) throw new RuneError('нет постквантовой сигнатуры ᛩᚹᚨᛚᚲ');
  return decodeWithChecksum(p.slice(PQ_PACKET_MAGIC.length));
}
export const isPQPacket = (x) => (Buffer.isBuffer(x) ? x[0] === PQ_VERSION : typeof x === 'string' && x.replace(/\s+/g, '').startsWith(PQ_PACKET_MAGIC));

/**
 * encryptPQ(plaintext, senderPriv, recipientPQ) → рунический PQ-пакет ᛩᚹᚨᛚᚲ…
 * encryptPQEx(...) → { packet, frame, receipt }.  opts.buckets — минимум «ковшей» padding (512 Б), для чеков постоянного размера.
 */
export function encryptPQ(plaintext, senderPriv, recipientPQ, opts) { return encryptPQEx(plaintext, senderPriv, recipientPQ, opts).packet; }
export function encryptPQEx(plaintext, senderPriv, recipientPQ, { receipt = randomBytes(16), buckets = 1 } = {}) {
  const S_priv = toPriv(senderPriv), S = publicFromPrivate(S_priv);
  const R = toPQPub(recipientPQ);
  const kem = hybridEncapsulate(R);
  const header = Buffer.concat([Buffer.from([PQ_VERSION]), kem.ephemeral, kem.ciphertext]);
  const aad = Buffer.concat([header, R.x25519]), salt = Buffer.concat([kem.ephemeral, R.x25519]);
  const inner = seal(kdf(Buffer.concat([kem.sharedSecret, dh(S_priv, R.x25519)]), salt, LABEL_B), aad, padMessage(String(plaintext), receipt, buckets));
  const outer = seal(kdf(kem.sharedSecret, salt, LABEL_A), aad, Buffer.concat([S, inner]));
  const frame = Buffer.concat([header, outer]);
  return { packet: pqFrameToPacket(frame), frame, receipt };
}
function parsePQ(packet) {
  const frame = Buffer.isBuffer(packet) ? packet : pqPacketToFrame(packet);
  if (frame[0] !== PQ_VERSION) throw new ValkCryptoError('это не постквантовый пакет ValkNet (версия 3)');
  if (frame.length < PQ_HEADER_BYTES + 32 + 16 + 16) throw new ValkCryptoError('PQ-пакет слишком короток');
  return { header: frame.subarray(0, PQ_HEADER_BYTES), eph: frame.subarray(1, 33), ct: frame.subarray(33, PQ_HEADER_BYTES), outer: frame.subarray(PQ_HEADER_BYTES) };
}
export function isValidPQPacket(packet) { try { parsePQ(packet); return true; } catch { return false; } }
/** openPacketPQ(packet|frame, recipientPriv) → { sender: 'valk:…', plaintext, receipt, suite: 'pq' } */
export function openPacketPQ(packet, recipientPriv) {
  const id = pqIdentity(recipientPriv);
  const { header, eph, ct, outer } = parsePQ(packet);
  const R = id.x25519Public, aad = Buffer.concat([header, R]), salt = Buffer.concat([eph, R]);
  const ss = hybridDecapsulate(id.x25519Secret, Buffer.from(eph), Buffer.from(ct));
  const a = open(kdf(ss, salt, LABEL_A), aad, outer);
  const S = a.subarray(0, 32);
  const plain = open(kdf(Buffer.concat([ss, dh(id.x25519Secret, S)]), salt, LABEL_B), aad, a.subarray(32));
  const { text, receipt } = unpadMessage(plain);
  return { sender: addressFromPublic(Buffer.from(S)), plaintext: text, receipt, suite: 'pq' };
}
/** decryptPQ(packet, recipientPriv[, senderPub]) → plaintext; senderPub: valk:… или valk-pq:… */
export function decryptPQ(packet, recipientPriv, senderPub) {
  const r = openPacketPQ(packet, recipientPriv);
  if (senderPub !== undefined && senderPub !== null) {
    const want = isPQAddress(senderPub) ? classicAddressOf(senderPub) : addressFromPublic(toPub(senderPub));
    if (r.sender !== want) throw new ValkCryptoError('отправитель пакета не совпал с ожидаемым');
  }
  return r.plaintext;
}
/** Открыть ЛЮБОЙ пакет ValkNet: v1 (ᚹᚨᛚᚲ, X25519) или v2-PQ (ᛩᚹᚨᛚᚲ, X25519 + ML-KEM-768). */
export function openAnyPacket(packet, recipientPriv) {
  if (isPQPacket(packet)) return openPacketPQ(packet, recipientPriv);
  return { ...openPacketV1(packet, recipientPriv), suite: 'classic' };
}
/** Шифрование с выбором режима: mode 'pq' (по умолчанию, если получатель — valk-pq:…) или 'classic'. */
export function encryptAuto(plaintext, senderPriv, recipient, { mode } = {}) {
  const m = mode ?? (isPQAddress(recipient) || (recipient && recipient.ek) ? 'pq' : 'classic');
  if (m === 'pq') return encryptPQ(plaintext, senderPriv, recipient);
  if (m !== 'classic') throw new ValkCryptoError("mode: 'pq' | 'classic'");
  return encryptV1(plaintext, senderPriv, isPQAddress(recipient) ? toPQPub(recipient).x25519 : recipient);
}
/** Атака для тестов/демо: портит байт кадра (по умолчанию — внутри шифртекста ML-KEM) и пересчитывает контрольную сумму. */
export function tamperPacketPQ(packet, byteIndex = 600) {
  const f = Buffer.from(pqPacketToFrame(packet));
  f[Math.min(byteIndex, f.length - 1)] ^= 0x01;
  return pqFrameToPacket(f);
}
export { PACKET_MAGIC };
