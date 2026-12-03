// Криптография ValkNet: X25519 + HKDF-SHA256 + ChaCha20-Poly1305 (Node.js crypto, без зависимостей).
//
// Пакет — «запечатанный отправитель» (sealed sender), два слоя AEAD:
//   e  — эфемерная пара X25519 (на каждое сообщение, forward secrecy по отношению к отправителю)
//   R  — статический ключ получателя, S — статический ключ отправителя
//   Слой B: kB = HKDF(DH(e,R) ‖ DH(S,R))  — шифрует сообщение, аутентифицирует отправителя
//   Слой A: kA = HKDF(DH(e,R))            — шифрует (S ‖ слойB), прячет отправителя от ретрансляторов
// Кадр: версия(1) ‖ e(32) ‖ ChaCha20-Poly1305_A( S(32) ‖ ChaCha20-Poly1305_B(pad(msg)) )
// pad(msg) = receipt(16) ‖ len(4) ‖ msg ‖ нули до кратного PAD_BUCKET (512 байт) — длина пакета не выдаёт длину текста.
// Ключи и 96-битные nonce выводятся из HKDF; ключ уникален для каждого сообщения (из-за e) — повтор nonce невозможен.
import {
  generateKeyPairSync, createPrivateKey, createPublicKey, diffieHellman,
  hkdfSync, createCipheriv, createDecipheriv, randomBytes, createHash,
} from 'node:crypto';
import { encodeRunes, decodeRunes, encodeWithChecksum, decodeWithChecksum, RuneError } from './runes.js';

export const VERSION = 2;
export const PAD_BUCKET = 512;
export const PACKET_MAGIC = 'ᚹᚨᛚᚲ'; // «VALK»
export const ADDR_PREFIX = 'valk:';
export const SECRET_PREFIX = 'valk-sk:';
const PKCS8 = Buffer.from('302e020100300506032b656e04220420', 'hex');

export class ValkCryptoError extends Error {}

// ---------- ключи ----------
export function generateKeyPair() {
  const { privateKey, publicKey } = generateKeyPairSync('x25519');
  return {
    privateKey: Buffer.from(privateKey.export({ format: 'der', type: 'pkcs8' })).subarray(-32),
    publicKey: Buffer.from(publicKey.export({ format: 'der', type: 'spki' })).subarray(-32),
  };
}
const privObj = (raw) => createPrivateKey({ key: Buffer.concat([PKCS8, raw]), format: 'der', type: 'pkcs8' });
const pubObj = (raw) => createPublicKey({ key: Buffer.concat([Buffer.from('302a300506032b656e032100', 'hex'), raw]), format: 'der', type: 'spki' });

export function publicFromPrivate(priv) {
  const p = toPriv(priv);
  return Buffer.from(createPublicKey(privObj(p)).export({ format: 'der', type: 'spki' })).subarray(-32);
}

export const addressFromPublic = (pub) => ADDR_PREFIX + encodeWithChecksum(toPub(pub), 2);
export const secretToRunes = (priv) => SECRET_PREFIX + encodeWithChecksum(toPriv(priv), 2);
export function publicFromAddress(addr) {
  if (!addr.startsWith(ADDR_PREFIX)) throw new ValkCryptoError('адрес должен начинаться с valk:');
  const b = decodeWithChecksum(addr.slice(ADDR_PREFIX.length), 2);
  if (b.length !== 32) throw new ValkCryptoError('неверная длина ключа в адресе');
  return b;
}
export function secretFromRunes(s) {
  if (!s.startsWith(SECRET_PREFIX)) throw new ValkCryptoError('секрет должен начинаться с valk-sk:');
  const b = decodeWithChecksum(s.slice(SECRET_PREFIX.length), 2);
  if (b.length !== 32) throw new ValkCryptoError('неверная длина секретного ключа');
  return b;
}
/** Принимает Buffer или руническую строку. */
export function toPub(x) {
  if (typeof x === 'string') return publicFromAddress(x);
  if (Buffer.isBuffer(x) && x.length === 32) return x;
  throw new ValkCryptoError('ожидался публичный ключ (Buffer[32] или адрес valk:...)');
}
export function toPriv(x) {
  if (typeof x === 'string') return secretFromRunes(x);
  if (Buffer.isBuffer(x) && x.length === 32) return x;
  throw new ValkCryptoError('ожидался секретный ключ (Buffer[32] или valk-sk:...)');
}
export const fingerprint = (pub) => encodeRunes(createHash('sha256').update(toPub(pub)).digest().subarray(0, 4));

// ---------- примитивы ----------
function dh(priv, pub) {
  const s = diffieHellman({ privateKey: privObj(priv), publicKey: pubObj(pub) });
  if (s.every((b) => b === 0)) throw new ValkCryptoError('вырожденный общий секрет (слабый ключ)');
  return s;
}
function kdf(ikm, salt, info) {
  const out = Buffer.from(hkdfSync('sha256', ikm, salt, info, 44));
  return { key: out.subarray(0, 32), nonce: out.subarray(32, 44) };
}
function seal({ key, nonce }, aad, data) {
  const c = createCipheriv('chacha20-poly1305', key, nonce, { authTagLength: 16 });
  c.setAAD(aad);
  return Buffer.concat([c.update(data), c.final(), c.getAuthTag()]);
}
function open({ key, nonce }, aad, data) {
  if (data.length < 16) throw new ValkCryptoError('слишком короткий шифртекст');
  const d = createDecipheriv('chacha20-poly1305', key, nonce, { authTagLength: 16 });
  d.setAAD(aad);
  d.setAuthTag(data.subarray(-16));
  try { return Buffer.concat([d.update(data.subarray(0, -16)), d.final()]); }
  catch { throw new ValkCryptoError('аутентификация не пройдена: пакет изменён или предназначен не вам'); }
}
const LABEL = Buffer.from('valknet/v1/');

// ---------- выравнивание (padding) ----------
export function padMessage(text, receipt = randomBytes(16), minBuckets = 1) {
  const msg = Buffer.from(text, 'utf8');
  const need = 16 + 4 + msg.length;
  const out = Buffer.alloc(Math.max(minBuckets, Math.ceil(need / PAD_BUCKET)) * PAD_BUCKET);
  receipt.copy(out, 0); out.writeUInt32BE(msg.length, 16); msg.copy(out, 20);
  return out;
}
export function unpadMessage(buf) {
  if (buf.length < 20 || buf.length % PAD_BUCKET) throw new ValkCryptoError('неверное выравнивание');
  const len = buf.readUInt32BE(16);
  if (20 + len > buf.length) throw new ValkCryptoError('неверная длина сообщения');
  return { receipt: Buffer.from(buf.subarray(0, 16)), text: buf.subarray(20, 20 + len).toString('utf8') };
}
const ctx = (e, R) => Buffer.concat([e, R]);

// ---------- публичный API ----------
/** encrypt(plaintext, senderPriv, recipientPub) -> рунический пакет */
export function encrypt(plaintext, senderPriv, recipientPub) { return encryptFrame(plaintext, senderPriv, recipientPub).packet; }

/** То же, но возвращает ещё секрет квитанции (receipt) — его увидит только получатель; нужен для оплаты ретрансляторов. */
export function encryptEx(plaintext, senderPriv, recipientPub, receipt = randomBytes(16)) {
  const r = encryptFrame(plaintext, senderPriv, recipientPub, receipt);
  return { packet: r.packet, frame: r.frame, receipt };
}

function encryptFrame(plaintext, senderPriv, recipientPub, receipt) {
  const S_priv = toPriv(senderPriv), R = toPub(recipientPub), S = publicFromPrivate(S_priv);
  const eph = generateKeyPair();
  const dhe = dh(eph.privateKey, R), dhs = dh(S_priv, R);
  const salt = ctx(eph.publicKey, R);
  const header = Buffer.concat([Buffer.from([VERSION]), eph.publicKey]);
  const aad = Buffer.concat([header, R]);
  const inner = seal(kdf(Buffer.concat([dhe, dhs]), salt, Buffer.concat([LABEL, Buffer.from('B')])), aad,
    padMessage(String(plaintext), receipt));
  const outer = seal(kdf(dhe, salt, Buffer.concat([LABEL, Buffer.from('A')])), aad, Buffer.concat([S, inner]));
  const frame = Buffer.concat([header, outer]);
  return { packet: framesToPacket(frame), frame };
}

export const framesToPacket = (frame) => PACKET_MAGIC + encodeWithChecksum(frame);
export function packetToFrame(packet) {
  const p = packet.replace(/\s+/g, '');
  if (!p.startsWith(PACKET_MAGIC)) throw new RuneError('нет рунической сигнатуры ᚹᚨᛚᚲ');
  return decodeWithChecksum(p.slice(PACKET_MAGIC.length));
}
function parse(packet) {
  const frame = Buffer.isBuffer(packet) ? packet : packetToFrame(packet);
  if (frame[0] !== VERSION) throw new ValkCryptoError('неизвестная версия пакета');
  if (frame.length < 1 + 32 + 32 + 16 + 16) throw new ValkCryptoError('пакет слишком короток');
  return { header: frame.subarray(0, 33), eph: frame.subarray(1, 33), outer: frame.subarray(33) };
}

/** Проверка без ключей (её делают ретрансляторы): сигнатура + контрольная сумма + длина. */
export function isValidPacket(packet) {
  try { parse(packet); return true; } catch { return false; }
}

/** openPacket(packet|frame, recipientPriv) -> { sender: 'valk:...', plaintext } (отправитель раскрывается только получателю) */
export function openPacket(packet, recipientPriv) {
  const R_priv = toPriv(recipientPriv), R = publicFromPrivate(R_priv);
  const { header, eph, outer } = parse(packet);
  const aad = Buffer.concat([header, R]);
  const salt = ctx(eph, R);
  const dhe = dh(R_priv, eph);
  const a = open(kdf(dhe, salt, Buffer.concat([LABEL, Buffer.from('A')])), aad, outer);
  const S = a.subarray(0, 32);
  const plain = open(kdf(Buffer.concat([dhe, dh(R_priv, S)]), salt, Buffer.concat([LABEL, Buffer.from('B')])), aad, a.subarray(32));
  const { text, receipt } = unpadMessage(plain);
  return { sender: addressFromPublic(S), plaintext: text, receipt };
}

/** decrypt(packet, recipientPriv, senderPub) -> plaintext (дополнительно проверяет, что отправитель именно senderPub) */
export function decrypt(packet, recipientPriv, senderPub) {
  const r = openPacket(packet, recipientPriv);
  if (senderPub !== undefined && senderPub !== null && r.sender !== addressFromPublic(toPub(senderPub)))
    throw new ValkCryptoError('отправитель пакета не совпал с ожидаемым');
  return r.plaintext;
}

/** Атака для тестов/демо: меняет одну руну в теле и пересчитывает контрольную сумму (умный злоумышленник). */
export function tamperPacket(packet, runeIndex = 40) {
  const { header, outer } = parse(packet);
  const frame = Buffer.concat([header, outer]);
  frame[Math.min(runeIndex, frame.length - 1)] ^= 0x01;
  return PACKET_MAGIC + encodeWithChecksum(frame);
}
export { randomBytes };
// примитивы для лукового слоя
export { dh as _dh, kdf as _kdf, seal as _seal, open as _open, privObj as _privObj };
