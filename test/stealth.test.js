import test from 'node:test';
import assert from 'node:assert/strict';
import { verify, createPublicKey } from 'node:crypto';
import {
  base58Encode, base58Decode, isSolanaAddress, ed25519FromSeed, toSolanaCliJson, deriveScanKeys, stealthMetaAddress, parseMetaAddress,
  createStealthAddress, deriveStealthKeypair, buildNote, parseNote, createStealthPayment, packNote, relayThrough, openStealthPayment,
  toBaseUnits, fromBaseUnits, NOTE_MAX_BYTES, MEMO_MAX, META_PREFIX, VALK_MINT_DEVNET, NATIVE,
} from '../src/stealth.js';
import { newIdentity } from '../src/keys.js';
import { toPriv, publicFromPrivate, addressFromPublic } from '../src/crypto.js';
import { onionToFrame, peelOnionLayer, tamperOnion, ONION_MAGIC, isValidOnion } from '../src/onion.js';
import { ALPHABET } from '../src/runes.js';

const odin = newIdentity('Odin'), heimdall = newIdentity('Heimdall'), loki = newIdentity('Loki'), freya = newIdentity('Freya'), eve = newIdentity('Eve');
const RELAYS = [heimdall.address, loki.address];
const SIG = base58Encode(Buffer.alloc(64, 7));
const hex = (s) => Buffer.from(s, 'hex');

test('base58: известные векторы, нули, round-trip, ошибки', () => {
  assert.equal(base58Encode(Buffer.from('Hello World!')), '2NEpo7TZRRrLZSi2U');
  assert.equal(base58Encode(Buffer.alloc(32)), '11111111111111111111111111111111'); // System Program
  assert.deepEqual(base58Decode('11111111111111111111111111111111'), Buffer.alloc(32));
  for (let i = 0; i < 50; i++) { const b = Buffer.from(Array.from({ length: 32 }, () => Math.floor(Math.random() * 256))); if (i % 5 === 0) b[0] = 0; assert.deepEqual(base58Decode(base58Encode(b)), b); }
  assert.throws(() => base58Decode('0OIl'), /Base58/);
  assert.ok(isSolanaAddress(VALK_MINT_DEVNET)); assert.ok(!isSolanaAddress('abc')); assert.ok(!isSolanaAddress('0'.repeat(44)));
});

test('Ed25519 из seed: вектор RFC 8032, формат Solana CLI, подпись проверяется', () => {
  const kp = ed25519FromSeed(hex('9d61b19deffd5a60ba844af492ec2cc44449c5697b326919703bac031cae7f60'));
  assert.equal(kp.publicKey.toString('hex'), 'd75a980182b10ab7d54bfed3c964073a0ee172f3daa62325af021a68f707511a');
  assert.equal(kp.address, base58Encode(kp.publicKey));
  const arr = JSON.parse(toSolanaCliJson(kp));
  assert.equal(arr.length, 64); assert.deepEqual(Buffer.from(arr.slice(32)), kp.publicKey);
  const spki = Buffer.concat([hex('302a300506032b6570032100'), kp.publicKey]);
  const msg = Buffer.from('ValkNet'); assert.ok(verify(null, msg, createPublicKey({ key: spki, format: 'der', type: 'spki' }), kp.sign(msg)));
  assert.throws(() => ed25519FromSeed(Buffer.alloc(31)), /32/);
});

test('мета-адрес: детерминирован, содержит route+scan, ключ сканирования отделён от ключа сообщений', () => {
  const m = stealthMetaAddress(freya.secret);
  assert.ok(m.startsWith(META_PREFIX)); assert.equal(m, stealthMetaAddress(freya.secret));
  const { routePublic, scanPublic } = parseMetaAddress(m);
  assert.deepEqual(routePublic, publicFromPrivate(toPriv(freya.secret)));
  assert.deepEqual(scanPublic, deriveScanKeys(freya.secret).scanPublic);
  assert.notDeepEqual(scanPublic, routePublic, 'доменное разделение: scan ≠ ключ сообщений');
  assert.notEqual(m, stealthMetaAddress(eve.secret));
  assert.deepEqual(deriveScanKeys(freya.secret).scanSecret.length, 32);
  assert.throws(() => parseMetaAddress('valk:' + m.slice(META_PREFIX.length)), /valk-stealth:/);
  const chars = [...m]; const i = META_PREFIX.length + 5; chars[i] = chars[i] === ALPHABET[0] ? ALPHABET[1] : ALPHABET[0];
  assert.throws(() => parseMetaAddress(chars.join('')), /контрольная|длина/);
});

test('одноразовый адрес: отправитель и получатель выводят один адрес; чужой ключ — другой', () => {
  const meta = stealthMetaAddress(freya.secret);
  const s = createStealthAddress(meta);
  assert.ok(isSolanaAddress(s.address)); assert.equal(base58Decode(s.address).length, 32);
  const mine = deriveStealthKeypair(freya.secret, s.ephemeralPublic);
  assert.equal(mine.address, s.address);
  assert.equal(deriveStealthKeypair(freya.secret, s.ephemeral).address, s.address, 'эфемерный ключ в Base58');
  assert.notEqual(deriveStealthKeypair(eve.secret, s.ephemeralPublic).address, s.address, 'Ева не получает ключ');
  assert.deepEqual(mine.seed, s.keypair.seed);
});

test('несвязываемость: каждый платёж — новый адрес; адрес не содержит и не выводится из главного ключа получателя', () => {
  const meta = stealthMetaAddress(freya.secret);
  const addrs = new Set(Array.from({ length: 20 }, () => createStealthAddress(meta).address));
  assert.equal(addrs.size, 20);
  const main = addressFromPublic(publicFromPrivate(toPriv(freya.secret)));
  for (const a of addrs) { assert.ok(!main.includes(a)); assert.ok(!a.includes(base58Encode(parseMetaAddress(meta).scanPublic).slice(0, 8))); }
  // без секрета получателя (только мета-адрес и E) выводится совсем другой адрес
  const s = createStealthAddress(meta);
  assert.notEqual(deriveStealthKeypair(odin.secret, s.ephemeralPublic).address, s.address);
});

test('суммы: toBaseUnits / fromBaseUnits', () => {
  assert.equal(toBaseUnits('1'), '1000000000'); assert.equal(toBaseUnits('0.005'), '5000000'); assert.equal(toBaseUnits('12.5'), '12500000000');
  assert.equal(fromBaseUnits('5000000'), '0.005'); assert.equal(fromBaseUnits('100000000000000000'), '100000000');
  assert.equal(fromBaseUnits(toBaseUnits('0.000000001')), '0.000000001');
  assert.throws(() => toBaseUnits('1.0000000001'), /знаков/); assert.throws(() => toBaseUnits('-1'), /число/); assert.throws(() => toBaseUnits('abc'), /число/);
});

test('чек: сборка, разбор, валидация, лимиты', () => {
  const s = createStealthAddress(stealthMetaAddress(freya.secret));
  const text = buildNote({ ephemeral: s.ephemeral, address: s.address, amount: '5000000', mint: NATIVE, memo: 'привет ᚹᚨᛚᚲ', sig: SIG });
  const n = parseNote(text);
  assert.deepEqual(n, { ephemeral: s.ephemeral, address: s.address, mint: NATIVE, amount: '5000000', decimals: 9, memo: 'привет ᚹᚨᛚᚲ', sig: SIG, network: 'devnet' });
  assert.throws(() => buildNote({ ephemeral: s.ephemeral, address: 'x', amount: '1' }), /address/);
  assert.throws(() => buildNote({ ephemeral: s.ephemeral, address: s.address, amount: '1.5' }), /amount/);
  assert.throws(() => buildNote({ ephemeral: s.ephemeral, address: s.address, amount: '1', mint: 'bad' }), /mint/);
  assert.throws(() => buildNote({ ephemeral: s.ephemeral, address: s.address, amount: '1', sig: 'abc' }), /sig/);
  assert.throws(() => buildNote({ ephemeral: s.ephemeral, address: s.address, amount: '1', memo: 'x'.repeat(MEMO_MAX + 1) }), /мемо/);
  // самый большой допустимый чек влезает в один padding-ковш
  const max = buildNote({ ephemeral: s.ephemeral, address: s.address, amount: '18446744073709551615', memo: 'Ж'.repeat(MEMO_MAX / 2), sig: SIG, network: 'devnet' });
  assert.ok(Buffer.byteLength(max) <= NOTE_MAX_BYTES);
  assert.throws(() => parseNote('не json'), /JSON/); assert.throws(() => parseNote('{"k":"x"}'), /ValkNet Stealth/);
});

test('сквозной сценарий: Odin → Heimdall → Loki → Freya, получатель выводит одноразовый ключ из рун', () => {
  const meta = stealthMetaAddress(freya.secret);
  const p = createStealthPayment(meta, { amount: toBaseUnits('100'), memo: 'за руны', sig: SIG, relays: RELAYS, senderSecret: odin.secret });
  assert.ok(p.onion.startsWith(ONION_MAGIC)); assert.equal(p.firstHop, heimdall.address);
  // на проводе — только руны: ни адрес, ни mint, ни мемо не видны
  assert.ok(/^[ᚠ-ᛤ᛫]+$/u.test(p.onion.slice(ONION_MAGIC.length)));
  for (const s of [p.address, VALK_MINT_DEVNET, 'за руны', p.ephemeral]) assert.ok(!p.onion.includes(s));
  // Heimdall → Loki видят только следующий хоп
  const h = peelOnionLayer(p.onion, heimdall.secret); assert.equal(h.type, 'forward'); assert.equal(h.next, loki.address);
  const l = peelOnionLayer(h.onion, loki.secret); assert.equal(l.type, 'forward'); assert.equal(l.next, freya.address);
  assert.throws(() => openStealthPayment(h.onion, loki.secret), /слой получателя/, 'ретранслятор не получает чек');
  const r = openStealthPayment(l.onion, freya.secret);
  assert.equal(r.sender, odin.address, 'sealed sender: отправителя видит только получатель');
  assert.equal(r.keypair.address, p.address); assert.equal(r.note.amount, '100000000000'); assert.equal(r.note.memo, 'за руны');
  assert.equal(r.note.mint, VALK_MINT_DEVNET); assert.equal(r.note.sig, SIG);
  assert.equal(JSON.parse(r.solanaKeypairJson()).length, 64);
  assert.deepEqual(r.keypair.seed, p.senderKnowsKey.seed);
});

test('relayThrough и прямая доставка; обычный пакет ᚹᚨᛚᚲ тоже открывается', () => {
  const meta = stealthMetaAddress(freya.secret);
  const p = createStealthPayment(meta, { amount: '1', mint: NATIVE, relays: RELAYS });
  assert.equal(openStealthPayment(relayThrough(p.onion, [heimdall.secret, loki.secret]), freya.secret).keypair.address, p.address);
  assert.throws(() => relayThrough(p.onion, [loki.secret, heimdall.secret]), /не открылся/);
  const direct = createStealthPayment(meta, { amount: '1', mint: NATIVE });
  assert.equal(openStealthPayment(direct.onion, freya.secret).keypair.address, direct.address);
  assert.throws(() => openStealthPayment(p.onion, freya.secret), /не открылся/, 'получатель не может открыть лук, не прошедший ретрансляторы');
});

test('чужой получатель, подмена руны и поддельный чек отвергаются', () => {
  const meta = stealthMetaAddress(freya.secret);
  const p = createStealthPayment(meta, { amount: '1', mint: NATIVE, relays: RELAYS, senderSecret: odin.secret });
  const atFreya = relayThrough(p.onion, [heimdall.secret, loki.secret]);
  assert.throws(() => openStealthPayment(atFreya, eve.secret), /не открылся/);
  assert.throws(() => openStealthPayment(tamperOnion(atFreya, 700), freya.secret), /не открылся/);
  // чек с чужим адресом, но настоящим эфемерным ключом: подделка выявляется сверкой адреса
  const real = createStealthAddress(meta), other = createStealthAddress(meta);
  const forged = buildNote({ ephemeral: real.ephemeral, address: other.address, amount: '1', mint: NATIVE });
  const onion = packNote(forged, meta, { senderSecret: odin.secret }).onion;
  assert.throws(() => openStealthPayment(onion, freya.secret), /не совпал/);
  assert.throws(() => openStealthPayment('ᛚᚢᚲабв', freya.secret));
});

test('фиксированный размер: все стелс-луки одинаковой длины, независимо от суммы/мемо/подписи/числа ретрансляторов', () => {
  const meta = stealthMetaAddress(freya.secret), sizes = new Set();
  const cases = [
    { amount: '1', mint: NATIVE }, { amount: '18446744073709551615', memo: 'Ж'.repeat(50), sig: SIG },
    { amount: '5000000', mint: NATIVE, sig: SIG, memo: 'x' }, { amount: '7', relays: [heimdall.address] }, { amount: '7', relays: [loki.address, heimdall.address] },
  ];
  for (const c of cases) { const p = createStealthPayment(meta, { relays: RELAYS, ...c }); sizes.add([...p.onion].length); assert.ok(isValidOnion(p.onion)); sizes.add(onionToFrame(p.onion).length * 1e6); }
  assert.equal(sizes.size, 2, 'одна длина в рунах и одна в байтах');
});

test('несколько платежей одному получателю: разные адреса, разные луки, все открываются', () => {
  const meta = stealthMetaAddress(freya.secret);
  const ps = Array.from({ length: 5 }, (_, i) => createStealthPayment(meta, { amount: String(i + 1), mint: NATIVE, relays: RELAYS }));
  assert.equal(new Set(ps.map((p) => p.address)).size, 5); assert.equal(new Set(ps.map((p) => p.onion)).size, 5);
  ps.forEach((p, i) => { const r = openStealthPayment(relayThrough(p.onion, [heimdall.secret, loki.secret]), freya.secret); assert.equal(r.keypair.address, p.address); assert.equal(r.note.amount, String(i + 1)); });
});
