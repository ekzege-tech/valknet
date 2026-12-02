// ValkNet Stealth VALK — анонимные одноразовые адреса Solana + рунический луковый «чек».
// Только Node.js crypto, без зависимостей.
//
// Схема (одноразовые адреса в духе ERC-5564 / Monero, но под Ed25519-кошельки Solana):
//   Получатель: из своего секретного ключа valk-sk:… выводит ОТДЕЛЬНЫЙ ключ сканирования
//     scanSecret = HKDF(valkSecret, info="valknet/stealth/v1/scan")   (X25519)
//   и публикует МЕТА-АДРЕС  valk-stealth:ᚠᚢᚦ…  =  routePub(32) ‖ scanPub(32)
//     routePub — обычный адрес ValkNet (куда доставлять чек через луковую сеть),
//     scanPub  — ключ, из которого выводятся одноразовые адреса.
//   Отправитель: берёт эфемерную пару X25519 (e, E) и считает
//     shared = X25519(e, scanPub);  seed = HKDF-SHA256(shared, salt = E ‖ scanPub, info="…/ed25519-seed")
//     seed → пара Ed25519 → публичный ключ → Base58 = обычный адрес Solana (кошелёк, на который кладут SOL/VALK).
//   Получатель: shared = X25519(scanSecret, E) → тот же seed → одноразовый приватный ключ → забирает средства.
//   Для наблюдателя в блокчейне адрес — случайный: связать его с главным кошельком получателя
//   без scanSecret нельзя (это Diffie-Hellman). ВАЖНО: seed знает и отправитель (он тоже считает shared),
//   поэтому отправитель технически может «забрать назад» — см. STEALTH.md (честная модель угроз).
//
// Чек (note): компактный JSON с E, адресом, mint, суммой, мемо, подписью транзакции и сетью.
// Он упаковывается в обычный пакет ValkNet (sealed sender + padding 512) и оборачивается луковыми слоями
// Odin → Heimdall → Loki → Freya фиксированного размера (src/onion.js): на проводе — только руны.
import { createPrivateKey, createPublicKey, hkdfSync, sign as edSign } from 'node:crypto';
import { encodeWithChecksum, decodeWithChecksum } from './runes.js';
import {
  generateKeyPair, toPriv, publicFromPrivate, openPacket,
  _dh as dh, ValkCryptoError, PAD_BUCKET,
} from './crypto.js';
import { onionEncrypt, peelOnionLayer, ONION_MAGIC } from './onion.js';

export const META_PREFIX = 'valk-stealth:';
export const VALK_MINT_DEVNET = '8LBPjSjXZ4MCRb8XsroUPsJV4r9BMcbwez9CU65ELgPq';
export const VALK_DECIMALS = 9;
export const NATIVE = 'SOL';
export const NOTE_KIND = 'valk-stealth/1';
export const NOTE_MAX_BYTES = PAD_BUCKET - 20; // note обязан влезать в один «ковш» padding — тогда размер пакета константен
export const MEMO_MAX = 100;
const INFO_SCAN = Buffer.from('valknet/stealth/v1/scan');
const INFO_SEED = Buffer.from('valknet/stealth/v1/ed25519-seed');
const PKCS8_ED = Buffer.from('302e020100300506032b657004220420', 'hex');

export class StealthError extends ValkCryptoError {}

// ───────────── Base58 (алфавит Bitcoin/Solana) ─────────────
const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
export function base58Encode(buf) {
  let n = 0n; for (const b of buf) n = (n << 8n) | BigInt(b);
  let s = ''; while (n > 0n) { s = B58[Number(n % 58n)] + s; n /= 58n; }
  for (const b of buf) { if (b === 0) s = '1' + s; else break; }
  return s;
}
export function base58Decode(str) {
  let n = 0n;
  for (const c of str) { const i = B58.indexOf(c); if (i < 0) throw new StealthError(`недопустимый символ Base58: ${JSON.stringify(c)}`); n = n * 58n + BigInt(i); }
  const hex = n === 0n ? '' : n.toString(16).padStart(Math.ceil(n.toString(16).length / 2) * 2, '0');
  let lead = 0; for (const c of str) { if (c === '1') lead++; else break; }
  return Buffer.concat([Buffer.alloc(lead), Buffer.from(hex, 'hex')]);
}
/** Проверка, что строка — корректный адрес Solana (Base58 → 32 байта). */
export function isSolanaAddress(s) { try { return typeof s === 'string' && base58Decode(s).length === 32; } catch { return false; } }

// ───────────── Ed25519 из seed ─────────────
export function ed25519FromSeed(seed) {
  if (!Buffer.isBuffer(seed) || seed.length !== 32) throw new StealthError('seed должен быть Buffer[32]');
  const priv = createPrivateKey({ key: Buffer.concat([PKCS8_ED, seed]), format: 'der', type: 'pkcs8' });
  const publicKey = Buffer.from(createPublicKey(priv).export({ format: 'der', type: 'spki' })).subarray(-32);
  return {
    seed: Buffer.from(seed), publicKey, address: base58Encode(publicKey),
    secretKey: Buffer.concat([seed, publicKey]), // 64 байта — формат Solana (solana-keygen)
    sign: (msg) => edSign(null, msg, priv),
  };
}
/** Содержимое JSON-файла кошелька Solana CLI: массив из 64 чисел. НИКОГДА не логируйте. */
export const toSolanaCliJson = (kp) => JSON.stringify([...kp.secretKey]);

// ───────────── мета-адрес ─────────────
/** Ключ сканирования получателя (X25519), отдельный от ключа сообщений — доменное разделение через HKDF. */
export function deriveScanKeys(valkSecret) {
  const priv = toPriv(valkSecret);
  const scanSecret = Buffer.from(hkdfSync('sha256', priv, Buffer.alloc(0), INFO_SCAN, 32));
  return { scanSecret, scanPublic: publicFromPrivate(scanSecret) };
}
/** valk-sk:… → valk-stealth:… (публичный; можно публиковать). */
export function stealthMetaAddress(valkSecret) {
  const priv = toPriv(valkSecret);
  return encodeMeta(publicFromPrivate(priv), deriveScanKeys(priv).scanPublic);
}
const encodeMeta = (route, scan) => META_PREFIX + encodeWithChecksum(Buffer.concat([route, scan]), 2);
export function parseMetaAddress(meta) {
  if (typeof meta !== 'string' || !meta.trim().startsWith(META_PREFIX)) throw new StealthError('мета-адрес должен начинаться с valk-stealth:');
  const b = decodeWithChecksum(meta.trim().slice(META_PREFIX.length), 2);
  if (b.length !== 64) throw new StealthError('неверная длина мета-адреса');
  return { routePublic: Buffer.from(b.subarray(0, 32)), scanPublic: Buffer.from(b.subarray(32)) };
}
const isMeta = (x) => typeof x === 'string' && x.trim().startsWith(META_PREFIX);

// ───────────── одноразовый адрес ─────────────
function seedFrom(shared, eph, scanPub) {
  return Buffer.from(hkdfSync('sha256', shared, Buffer.concat([eph, scanPub]), INFO_SEED, 32));
}
/** Отправитель: meta → { address, ephemeralPublic } (+ keypair для тестов/«отправитель знает ключ»). */
export function createStealthAddress(meta, ephemeral = generateKeyPair()) {
  const { scanPublic, routePublic } = parseMetaAddress(meta);
  const kp = ed25519FromSeed(seedFrom(dh(ephemeral.privateKey, scanPublic), ephemeral.publicKey, scanPublic));
  return { address: kp.address, ephemeralPublic: ephemeral.publicKey, ephemeral: base58Encode(ephemeral.publicKey), routePublic, keypair: kp };
}
/** Получатель: valk-sk + эфемерный ключ E (Buffer или Base58) → одноразовая пара Ed25519. */
export function deriveStealthKeypair(valkSecret, ephemeralPublic) {
  const E = typeof ephemeralPublic === 'string' ? base58Decode(ephemeralPublic) : ephemeralPublic;
  if (!Buffer.isBuffer(E) || E.length !== 32) throw new StealthError('эфемерный ключ должен быть 32 байта');
  const { scanSecret, scanPublic } = deriveScanKeys(valkSecret);
  return ed25519FromSeed(seedFrom(dh(scanSecret, E), E, scanPublic));
}

// ───────────── чек (note) ─────────────
/** Сумма в базовых единицах (lamports / 10^-9 VALK) — строка, чтобы не терять точность. */
export function toBaseUnits(ui, decimals = VALK_DECIMALS) {
  const m = /^(\d+)(?:\.(\d+))?$/.exec(String(ui).trim());
  if (!m) throw new StealthError('сумма должна быть числом вида 12.5');
  const frac = (m[2] || '');
  if (frac.length > decimals) throw new StealthError(`не больше ${decimals} знаков после запятой`);
  return (BigInt(m[1]) * 10n ** BigInt(decimals) + BigInt(frac.padEnd(decimals, '0') || '0')).toString();
}
export function fromBaseUnits(base, decimals = VALK_DECIMALS) {
  const s = BigInt(base).toString().padStart(decimals + 1, '0');
  const i = s.slice(0, s.length - decimals), f = s.slice(s.length - decimals).replace(/0+$/, '');
  return f ? `${i}.${f}` : i;
}

/** Собрать чек. Поля: ephemeral (E, Base58), address, mint ('SOL' или адрес mint), amount (базовые единицы), decimals, memo, sig, network. */
export function buildNote({ ephemeral, address, mint = VALK_MINT_DEVNET, amount, decimals, memo = '', sig = null, network = 'devnet' }) {
  if (!isSolanaAddress(ephemeral)) throw new StealthError('ephemeral: некорректный ключ');
  if (!isSolanaAddress(address)) throw new StealthError('address: некорректный адрес Solana');
  if (mint !== NATIVE && !isSolanaAddress(mint)) throw new StealthError('mint: некорректный адрес');
  if (!/^\d+$/.test(String(amount))) throw new StealthError('amount: ожидаются базовые единицы (целое число)');
  if (Buffer.byteLength(memo) > MEMO_MAX) throw new StealthError(`мемо длиннее ${MEMO_MAX} байт`);
  if (sig !== null && (typeof sig !== 'string' || base58Decode(sig).length !== 64)) throw new StealthError('sig: подпись Solana должна быть Base58 (64 байта)');
  const d = decimals ?? (mint === NATIVE ? 9 : VALK_DECIMALS);
  const note = { v: 1, k: NOTE_KIND, e: ephemeral, a: address, m: mint, n: String(amount), d, x: memo, s: sig, c: network };
  const text = JSON.stringify(note);
  if (Buffer.byteLength(text) > NOTE_MAX_BYTES) throw new StealthError(`чек слишком велик (${Buffer.byteLength(text)} > ${NOTE_MAX_BYTES} байт)`);
  return text;
}
export function parseNote(text) {
  let o; try { o = JSON.parse(text); } catch { throw new StealthError('это не чек стелс-перевода (не JSON)'); }
  if (!o || o.k !== NOTE_KIND || o.v !== 1) throw new StealthError('это не чек ValkNet Stealth');
  if (!isSolanaAddress(o.e) || !isSolanaAddress(o.a)) throw new StealthError('в чеке повреждены ключи/адрес');
  return { ephemeral: o.e, address: o.a, mint: o.m, amount: String(o.n), decimals: o.d, memo: o.x || '', sig: o.s || null, network: o.c || 'devnet' };
}

// ───────────── отправка/приём через луковую сеть ─────────────
/**
 * Создать стелс-перевод: одноразовый адрес + рунический луковый чек.
 * @param {string} meta  valk-stealth:… получателя
 * @param {object} o     { amount (базовые ед.), mint, memo, sig, network, relays: [valk:…|Buffer], senderSecret (по умолчанию — одноразовая личность) }
 * @returns {{ address, ephemeral, note, onion, firstHop, size }}
 */
export function createStealthPayment(meta, { amount, mint = VALK_MINT_DEVNET, decimals, memo = '', sig = null, network = 'devnet', relays = [], senderSecret } = {}) {
  const s = createStealthAddress(meta);
  const note = buildNote({ ephemeral: s.ephemeral, address: s.address, mint, amount, decimals, memo, sig, network });
  const r = packNote(note, meta, { relays, senderSecret });
  return { address: s.address, ephemeral: s.ephemeral, note, onion: r.onion, firstHop: r.firstHop, size: r.size, senderKnowsKey: s.keypair };
}
/** Упаковать (или переупаковать — например, после появления подписи транзакции) готовый чек в луковый пакет. */
export function packNote(noteText, meta, { relays = [], senderSecret } = {}) {
  const { routePublic } = parseMetaAddress(meta);
  const sender = senderSecret ?? generateKeyPair().privateKey; // по умолчанию отправитель — одноразовый ключ
  return onionEncrypt(noteText, sender, routePublic, relays);
}

/** Симуляция сети для тестов/демо: прогоняет лук через узлы (секретные ключи ретрансляторов по порядку) до слоя получателя. */
export function relayThrough(onion, relaySecrets = []) {
  let cur = onion;
  for (const sk of relaySecrets) {
    const r = peelOnionLayer(cur, sk);
    if (r.type !== 'forward') throw new StealthError('ретранслятор получил слой доставки');
    cur = r.onion;
  }
  return cur;
}

/**
 * Получатель: открыть луковый пакет (или обычный пакет ᚹᚨᛚᚲ…) своим valk-sk, восстановить чек и ОДНОРАЗОВЫЙ ключ.
 * Проверяет, что выведенный адрес совпал с адресом в чеке.
 * @returns {{ note, keypair, sender, solanaKeypairJson() }}
 */
export function openStealthPayment(packet, valkSecret) {
  const text = String(packet).replace(/\s+/g, '');
  let frame = text;
  if (text.startsWith(ONION_MAGIC)) {
    const layer = peelOnionLayer(text, valkSecret);
    if (layer.type !== 'deliver') throw new StealthError('это не слой получателя — пакет ещё должен пройти через ретрансляторы');
    frame = layer.frame;
  }
  const { plaintext, sender } = openPacket(frame, valkSecret);
  const note = parseNote(plaintext);
  const keypair = deriveStealthKeypair(valkSecret, note.ephemeral);
  if (keypair.address !== note.address) throw new StealthError('адрес из чека не совпал с выведенным — чек подделан или предназначен не вам');
  return { note, keypair, sender, solanaKeypairJson: () => toSolanaCliJson(keypair) };
}

/** Быстрая проверка без секретов: «похоже ли это на луковый стелс-пакет ValkNet». */
export const looksLikeOnion = (s) => typeof s === 'string' && s.replace(/\s+/g, '').startsWith(ONION_MAGIC);
export { isMeta };
