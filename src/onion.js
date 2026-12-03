// Луковая маршрутизация ValkNet («Runic Onion»).
//
// Сообщение сначала шифруется для получателя обычным пакетом (sealed sender + padding),
// затем оборачивается слоями — по одному на каждый узел пути (relay₁ … relayₖ, получатель).
// Слой = e(32) ‖ ChaCha20-Poly1305( тип(1) ‖ следующий_хоп(32) ‖ длина(2) ‖ ваучер(320) ‖ вложенный_лук ‖ … )
// Ключ слоя = HKDF(X25519(e, ключ_узла)); e — новый эфемерный ключ на каждый слой.
//
// Фиксированный размер: на проводе ВСЕГДА W = MAX_LAYERS·STEP + |ядро| байт, на каждом хопе.
// Снимая слой, узел получает вложенный лук на STEP байт короче и дописывает STEP случайных байт —
// снаружи пакет не меняет длину и выглядит как случайные руны. Узел находит свой слой пробным
// AEAD-открытием для MAX_LAYERS возможных длин (тег сходится только на верной).
//
// v2-PQ («ᛩᛚᚢᚲ»): тот же формат, но заголовок слоя = E(32) ‖ ct_ML-KEM-768(1088), а ключ слоя выводится
// из гибридного секрета X25519 + ML-KEM-768 (src/pq.js). Ядро — PQ-пакет (версия 3). Узлы и получатель
// задаются PQ-адресами valk-pq:…; «следующий хоп» внутри слоя — по-прежнему 32-байтный идентификатор X25519.
// Подмена ЛЮБОГО байта (в т.ч. шифртекста ML-KEM) → неявный отказ ML-KEM → AEAD не сходится → слэшинг.
import { randomBytes } from 'node:crypto';
import { encodeWithChecksum, decodeWithChecksum, RuneError } from './runes.js';
import {
  generateKeyPair, toPriv, toPub, publicFromPrivate, addressFromPublic, encryptEx,
  _dh as dh, _kdf as kdf, _seal as seal, _open as open, ValkCryptoError,
} from './crypto.js';
import { toPQPub, isPQAddress, encryptPQEx, hybridEncapsulate, hybridDecapsulate, PQ_KEM_OVERHEAD, CT_BYTES } from './pq.js';

export const ONION_MAGIC = 'ᛚᚢᚲ'; // «LUK» — лук
export const MAX_LAYERS = 4;          // до 3 ретрансляторов + получатель
export const VOUCHER_SLOT = 320;      // место под ваучер оплаты (receiptHash 32 ‖ serial 32 ‖ подпись 256)
const PAYLOAD_HDR = 1 + 32 + 2 + VOUCHER_SLOT;
export const STEP = 32 + 16 + PAYLOAD_HDR;
const T_FORWARD = 1, T_DELIVER = 2;
const INFO = Buffer.from('valknet/onion/v1');
export const PQ_ONION_MAGIC = 'ᛩᛚᚢᚲ';
export const PQ_STEP = PQ_KEM_OVERHEAD + 16 + PAYLOAD_HDR;
const INFO_PQ = Buffer.from('valknet/onion/pq/v2');

// ───────────── два набора: classic (X25519) и pq (X25519 + ML-KEM-768) ─────────────
const CLASSIC = {
  name: 'classic', magic: ONION_MAGIC, hdr: 32, step: STEP,
  nodeId: (pub) => toPub(pub),
  wrap(nodePub, payload) {
    const R = toPub(nodePub), e = generateKeyPair();
    const k = kdf(dh(e.privateKey, R), Buffer.concat([e.publicKey, R]), INFO);
    return Buffer.concat([e.publicKey, seal(k, Buffer.concat([Buffer.from(ONION_MAGIC), e.publicKey, R]), payload)]);
  },
  layerKey(priv, frame) {
    const me = publicFromPrivate(priv), eph = frame.subarray(0, 32);
    return { k: kdf(dh(priv, eph), Buffer.concat([eph, me]), INFO), aad: Buffer.concat([Buffer.from(ONION_MAGIC), eph, me]) };
  },
};
const PQ = {
  name: 'pq', magic: PQ_ONION_MAGIC, hdr: PQ_KEM_OVERHEAD, step: PQ_STEP,
  nodeId: (pub) => toPQPub(pub).x25519,
  wrap(nodePub, payload) {
    const R = toPQPub(nodePub), kem = hybridEncapsulate(R);
    const k = kdf(kem.sharedSecret, Buffer.concat([kem.ephemeral, R.x25519]), INFO_PQ);
    return Buffer.concat([kem.ephemeral, kem.ciphertext, seal(k, Buffer.concat([Buffer.from(PQ_ONION_MAGIC), kem.ephemeral, R.x25519]), payload)]);
  },
  layerKey(priv, frame) {
    const me = publicFromPrivate(priv), eph = Buffer.from(frame.subarray(0, 32)), ct = Buffer.from(frame.subarray(32, 32 + CT_BYTES));
    const ss = hybridDecapsulate(priv, eph, ct);
    return { k: kdf(ss, Buffer.concat([eph, me]), INFO_PQ), aad: Buffer.concat([Buffer.from(PQ_ONION_MAGIC), eph, me]) };
  },
};
const suiteOfOnion = (onion) => (String(onion).replace(/\s+/g, '').startsWith(PQ_ONION_MAGIC) ? PQ : CLASSIC);
const isPQRecipient = (x) => isPQAddress(x) || (x && !Buffer.isBuffer(x) && Buffer.isBuffer(x.ek));

const toOnionWith = (suite, frame) => suite.magic + encodeWithChecksum(frame);
const toOnion = (frame) => toOnionWith(CLASSIC, frame);
export function onionToFrame(onion) {
  const p = String(onion).replace(/\s+/g, '');
  const suite = suiteOfOnion(p);
  if (!p.startsWith(suite.magic)) throw new RuneError('нет луковой сигнатуры ᛚᚢᚲ / ᛩᛚᚢᚲ');
  return decodeWithChecksum(p.slice(suite.magic.length));
}
export function isValidOnion(onion) { try { return onionToFrame(onion).length > MAX_LAYERS * suiteOfOnion(onion).step; } catch { return false; } }
export const isPQOnion = (onion) => typeof onion === 'string' && suiteOfOnion(onion) === PQ;

function slot(v) {
  const b = Buffer.alloc(VOUCHER_SLOT);
  if (v) { if (v.length > VOUCHER_SLOT) throw new Error('ваучер слишком большой'); v.copy(b); }
  return b;
}

function buildOnion(suite, coreFrame, recipient, relays, vouchers) {
  const L = relays.length + 1;
  if (L > MAX_LAYERS) throw new ValkCryptoError(`максимум ${MAX_LAYERS - 1} ретранслятора`);
  const W = MAX_LAYERS * suite.step + coreFrame.length;
  const overhead = suite.hdr + 16;
  const sizeAt = (d) => W - d * suite.step;
  const lenBuf = (n) => { const b = Buffer.alloc(2); b.writeUInt16BE(n); return b; };
  // самый внутренний слой — для получателя; добиваем нулями до фиксированного размера
  let payload = Buffer.concat([Buffer.from([T_DELIVER]), Buffer.alloc(32), lenBuf(coreFrame.length), slot(null), coreFrame]);
  payload = Buffer.concat([payload, Buffer.alloc(sizeAt(L - 1) - overhead - payload.length)]);
  let layer = suite.wrap(recipient, payload);
  let next = suite.nodeId(recipient);
  for (let i = relays.length - 1; i >= 0; i--) {
    payload = Buffer.concat([Buffer.from([T_FORWARD]), next, lenBuf(layer.length), slot(vouchers[i]), layer]);
    layer = suite.wrap(relays[i], payload);
    next = suite.nodeId(relays[i]);
  }
  // хвост случайных байт до W (неотличим от шифртекста)
  const frame = Buffer.concat([layer, randomBytes(W - layer.length)]);
  return { onion: toOnionWith(suite, frame), firstHop: addressFromPublic(next), size: frame.length, suite: suite.name };
}

/**
 * onionEncrypt(plaintext, senderPriv, recipientPub, relayPubs[], {vouchers[], receipt, buckets})
 * -> { onion: 'ᛚᚢᚲ…' | 'ᛩᛚᚢᚲ…', receipt, firstHop: 'valk:…', size, suite }
 * Если получатель — PQ-адрес valk-pq:…, лук строится в режиме v2-PQ (X25519 + ML-KEM-768 на КАЖДОМ слое);
 * тогда и ретрансляторы задаются PQ-адресами. vouchers[i] (Buffer ≤ 320 байт) видит только relayPubs[i].
 */
export function onionEncrypt(plaintext, senderPriv, recipientPub, relayPubs = [], opts = {}) {
  if (isPQRecipient(recipientPub)) return onionEncryptPQ(plaintext, senderPriv, recipientPub, relayPubs, opts);
  const { vouchers = [], receipt } = opts;
  const R = toPub(recipientPub);
  const relays = relayPubs.map(toPub);
  if (relays.length + 1 > MAX_LAYERS) throw new ValkCryptoError(`максимум ${MAX_LAYERS - 1} ретранслятора`);
  const core = encryptEx(plaintext, toPriv(senderPriv), R, receipt);
  return { ...buildOnion(CLASSIC, core.frame, R, relays, vouchers), receipt: core.receipt };
}
/** Постквантовый лук: получатель и ретрансляторы — PQ-адреса valk-pq:… (или { x25519, ek }). */
export function onionEncryptPQ(plaintext, senderPriv, recipientPQ, relayPQs = [], { vouchers = [], receipt, buckets } = {}) {
  const R = toPQPub(recipientPQ);
  const relays = relayPQs.map((r) => {
    if (isPQRecipient(r) || (Buffer.isBuffer(r) && r.length > 32)) return toPQPub(r);
    throw new ValkCryptoError('в PQ-луке ретранслятор задаётся PQ-адресом valk-pq:…');
  });
  if (relays.length + 1 > MAX_LAYERS) throw new ValkCryptoError(`максимум ${MAX_LAYERS - 1} ретранслятора`);
  const core = encryptPQEx(plaintext, toPriv(senderPriv), R, { receipt, buckets });
  return { ...buildOnion(PQ, core.frame, R, relays, vouchers), receipt: core.receipt };
}

/**
 * peelOnionLayer(onion, myPriv) — снять СВОЙ слой (classic или PQ — по сигнатуре).
 * -> { type: 'forward', next: 'valk:…', onion: 'ᛚᚢᚲ…'|'ᛩᛚᚢᚲ…' (тот же размер), voucher, suite }
 *  | { type: 'deliver', frame: Buffer (пакет для openPacket / openPacketPQ), voucher, suite }
 * Ретранслятор видит только следующий хоп и непрозрачный вложенный лук.
 */
export function peelOnionLayer(onion, myPriv) {
  const priv = toPriv(myPriv);
  const suite = suiteOfOnion(onion);
  const frame = onionToFrame(onion);
  const W = frame.length;
  if (W <= suite.hdr + 16) throw new ValkCryptoError('луковый слой не открылся: пакет изменён или не для этого узла');
  let key;
  try { key = suite.layerKey(priv, frame); } catch { throw new ValkCryptoError('луковый слой не открылся: пакет изменён или не для этого узла'); }
  for (let d = 0; d < MAX_LAYERS; d++) {
    const S = W - d * suite.step;
    if (S <= suite.hdr + 16) break;
    let p;
    try { p = open(key.k, key.aad, frame.subarray(suite.hdr, S)); } catch { continue; }
    const type = p[0], len = p.readUInt16BE(33);
    const v = p.subarray(35, 35 + VOUCHER_SLOT);
    const voucher = v.some((b) => b) ? Buffer.from(v) : null;
    const inner = p.subarray(PAYLOAD_HDR, PAYLOAD_HDR + len);
    if (inner.length !== len) break;
    if (type === T_DELIVER) return { type: 'deliver', frame: Buffer.from(inner), voucher, depth: d, suite: suite.name };
    if (type === T_FORWARD) {
      return { type: 'forward', next: addressFromPublic(Buffer.from(p.subarray(1, 33))), voucher, depth: d, suite: suite.name,
        onion: toOnionWith(suite, Buffer.concat([inner, randomBytes(W - inner.length)])), inner: Buffer.from(inner) };
    }
    break;
  }
  throw new ValkCryptoError('луковый слой не открылся: пакет изменён или не для этого узла');
}

/** Атака для тестов/демо: портит байт и пересчитывает контрольную сумму (сигнатура classic/PQ сохраняется). */
export function tamperOnion(onion, byteIndex = 600) {
  const suite = suiteOfOnion(onion);
  const f = Buffer.from(onionToFrame(onion));
  f[Math.min(byteIndex, f.length - 1)] ^= 0x01;
  return toOnionWith(suite, f);
}
export { toOnion as _toOnion };
