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
import { randomBytes } from 'node:crypto';
import { encodeWithChecksum, decodeWithChecksum, RuneError } from './runes.js';
import {
  generateKeyPair, toPriv, toPub, publicFromPrivate, addressFromPublic, encryptEx,
  _dh as dh, _kdf as kdf, _seal as seal, _open as open, ValkCryptoError,
} from './crypto.js';

export const ONION_MAGIC = 'ᛚᚢᚲ'; // «LUK» — лук
export const MAX_LAYERS = 4;          // до 3 ретрансляторов + получатель
export const VOUCHER_SLOT = 320;      // место под ваучер оплаты (receiptHash 32 ‖ serial 32 ‖ подпись 256)
const PAYLOAD_HDR = 1 + 32 + 2 + VOUCHER_SLOT;
export const STEP = 32 + 16 + PAYLOAD_HDR;
const T_FORWARD = 1, T_DELIVER = 2;
const INFO = Buffer.from('valknet/onion/v1');

const toOnion = (frame) => ONION_MAGIC + encodeWithChecksum(frame);
export function onionToFrame(onion) {
  const p = onion.replace(/\s+/g, '');
  if (!p.startsWith(ONION_MAGIC)) throw new RuneError('нет луковой сигнатуры ᛚᚢᚲ');
  return decodeWithChecksum(p.slice(ONION_MAGIC.length));
}
export function isValidOnion(onion) { try { return onionToFrame(onion).length > MAX_LAYERS * STEP; } catch { return false; } }

function layerKey(shared, eph, nodePub) { return kdf(shared, Buffer.concat([eph, nodePub]), INFO); }

function wrapLayer(nodePub, payload) {
  const e = generateKeyPair();
  const k = layerKey(dh(e.privateKey, nodePub), e.publicKey, nodePub);
  return Buffer.concat([e.publicKey, seal(k, Buffer.concat([Buffer.from(ONION_MAGIC), e.publicKey, nodePub]), payload)]);
}

function slot(v) {
  const b = Buffer.alloc(VOUCHER_SLOT);
  if (v) { if (v.length > VOUCHER_SLOT) throw new Error('ваучер слишком большой'); v.copy(b); }
  return b;
}

/**
 * onionEncrypt(plaintext, senderPriv, recipientPub, relayPubs[], {vouchers[], receipt})
 * -> { onion: 'ᛚᚢᚲ…', receipt, firstHop: 'valk:…' }
 * vouchers[i] (Buffer ≤ 320 байт) кладётся только в слой relayPubs[i] — его видит только этот узел.
 */
export function onionEncrypt(plaintext, senderPriv, recipientPub, relayPubs = [], { vouchers = [], receipt } = {}) {
  const R = toPub(recipientPub);
  const relays = relayPubs.map(toPub);
  const L = relays.length + 1;
  if (L > MAX_LAYERS) throw new ValkCryptoError(`максимум ${MAX_LAYERS - 1} ретранслятора`);
  const core = encryptEx(plaintext, toPriv(senderPriv), R, receipt);
  const W = MAX_LAYERS * STEP + core.frame.length;

  // самый внутренний слой — для получателя; добиваем нулями до фиксированного размера
  const sizeAt = (d) => W - d * STEP;
  const lenBuf = (n) => { const b = Buffer.alloc(2); b.writeUInt16BE(n); return b; };
  let payload = Buffer.concat([Buffer.from([T_DELIVER]), Buffer.alloc(32), lenBuf(core.frame.length), slot(null), core.frame]);
  payload = Buffer.concat([payload, Buffer.alloc(sizeAt(L - 1) - 48 - payload.length)]);
  let layer = wrapLayer(R, payload);
  let next = R;
  for (let i = relays.length - 1; i >= 0; i--) {
    payload = Buffer.concat([Buffer.from([T_FORWARD]), next, lenBuf(layer.length), slot(vouchers[i]), layer]);
    layer = wrapLayer(relays[i], payload);
    next = relays[i];
  }
  // хвост случайных байт до W (неотличим от шифртекста)
  const frame = Buffer.concat([layer, randomBytes(W - layer.length)]);
  return { onion: toOnion(frame), receipt: core.receipt, firstHop: addressFromPublic(next), size: frame.length };
}

/**
 * peelOnionLayer(onion, myPriv) — снять СВОЙ слой.
 * -> { type: 'forward', next: 'valk:…', onion: 'ᛚᚢᚲ…' (тот же размер), voucher }
 *  | { type: 'deliver', frame: Buffer (обычный пакет для openPacket), voucher }
 * Ретранслятор видит только следующий хоп и непрозрачный вложенный лук.
 */
export function peelOnionLayer(onion, myPriv) {
  const priv = toPriv(myPriv), me = publicFromPrivate(priv);
  const frame = onionToFrame(onion);
  const W = frame.length;
  const eph = frame.subarray(0, 32);
  const k = layerKey(dh(priv, eph), eph, me);
  const aad = Buffer.concat([Buffer.from(ONION_MAGIC), eph, me]);
  for (let d = 0; d < MAX_LAYERS; d++) {
    const S = W - d * STEP;
    let p;
    try { p = open(k, aad, frame.subarray(32, S)); } catch { continue; }
    const type = p[0], len = p.readUInt16BE(33);
    const v = p.subarray(35, 35 + VOUCHER_SLOT);
    const voucher = v.some((b) => b) ? Buffer.from(v) : null;
    const inner = p.subarray(PAYLOAD_HDR, PAYLOAD_HDR + len);
    if (inner.length !== len) break;
    if (type === T_DELIVER) return { type: 'deliver', frame: Buffer.from(inner), voucher, depth: d };
    if (type === T_FORWARD) {
      return { type: 'forward', next: addressFromPublic(Buffer.from(p.subarray(1, 33))), voucher, depth: d,
        onion: toOnion(Buffer.concat([inner, randomBytes(W - inner.length)])), inner: Buffer.from(inner) };
    }
    break;
  }
  throw new ValkCryptoError('луковый слой не открылся: пакет изменён или не для этого узла');
}

/** Атака для тестов/демо: портит байт и пересчитывает контрольную сумму. */
export function tamperOnion(onion, byteIndex = 600) {
  const f = onionToFrame(onion);
  f[Math.min(byteIndex, f.length - 1)] ^= 0x01;
  return toOnion(f);
}
