import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPair, addressFromPublic, encrypt, openPacket, PAD_BUCKET } from '../src/crypto.js';
import { onionEncrypt, peelOnionLayer, tamperOnion, isValidOnion, onionToFrame, MAX_LAYERS } from '../src/onion.js';
import { ALPHABET } from '../src/runes.js';

const [odin, heimdall, loki, freya, eve] = Array.from({ length: 5 }, generateKeyPair);
const runes = (s) => [...s].length;

test('padding: пакет для 5 символов и для 200 символов (кириллица) одинаковой длины', () => {
  const short = encrypt('Привет'.slice(0, 5), odin.privateKey, freya.publicKey);
  const long = encrypt('Ж'.repeat(200), odin.privateKey, freya.publicKey);
  assert.equal(runes(short), runes(long));
  assert.equal(openPacket(long, freya.privateKey).plaintext, 'Ж'.repeat(200));
  // длинное сообщение уходит в следующий «ковш», но длина кратна PAD_BUCKET
  const huge = encrypt('x'.repeat(PAD_BUCKET + 10), odin.privateKey, freya.publicKey);
  assert.ok(runes(huge) > runes(long));
});

test('padding: луковые пакеты 5 vs 200 символов одинаковы, и одинаковы при 0/1/2/3 ретрансляторах', () => {
  const sizes = new Set();
  for (const text of ['abcde', 'Ж'.repeat(200)])
    for (const relays of [[], [loki.publicKey], [heimdall.publicKey, loki.publicKey], [eve.publicKey, heimdall.publicKey, loki.publicKey]])
      sizes.add(runes(onionEncrypt(text, odin.privateKey, freya.publicKey, relays).onion));
  assert.equal(sizes.size, 1);
});

test('лук: Odin → Heimdall → Loki → Freya — каждый снимает только свой слой', () => {
  const text = 'Тайное послание Фрейе ᚠᚱᛖᛃᚨ';
  const { onion, firstHop } = onionEncrypt(text, odin.privateKey, freya.publicKey, [heimdall.publicKey, loki.publicKey]);
  assert.equal(firstHop, addressFromPublic(heimdall.publicKey));
  assert.ok([...onion.slice(3)].every((r) => ALPHABET.includes(r) || r === '᛫'));
  const h = peelOnionLayer(onion, heimdall.privateKey);
  assert.equal(h.type, 'forward'); assert.equal(h.next, addressFromPublic(loki.publicKey));
  const l = peelOnionLayer(h.onion, loki.privateKey);
  assert.equal(l.type, 'forward'); assert.equal(l.next, addressFromPublic(freya.publicKey));
  const f = peelOnionLayer(l.onion, freya.privateKey);
  assert.equal(f.type, 'deliver');
  const r = openPacket(f.frame, freya.privateKey);
  assert.equal(r.plaintext, text);
  assert.equal(r.sender, addressFromPublic(odin.publicKey));
  assert.equal(runes(onion), runes(h.onion)); assert.equal(runes(h.onion), runes(l.onion));
  assert.notEqual(onion, h.onion); assert.notEqual(h.onion, l.onion);
});

test('слепота ретрансляторов: Heimdall не видит Freya, Loki не видит Odin, никто не видит текст', () => {
  const text = 'секрет-секрет';
  const { onion } = onionEncrypt(text, odin.privateKey, freya.publicKey, [heimdall.publicKey, loki.publicKey]);
  const h = peelOnionLayer(onion, heimdall.privateKey);
  const l = peelOnionLayer(h.onion, loki.privateKey);
  const has = (buf, needle) => buf.includes(needle);
  // всё, что Heimdall получил после снятия слоя: следующий хоп + вложенные байты
  const hView = Buffer.concat([onionToFrame(onion), h.inner, onionToFrame(h.onion)]);
  assert.ok(!has(hView, freya.publicKey), 'Heimdall не знает получателя');
  assert.ok(!has(hView, Buffer.from(text)));
  assert.ok(!h.onion.includes(addressFromPublic(freya.publicKey).slice(5, 30)));
  const lView = Buffer.concat([onionToFrame(h.onion), l.inner, onionToFrame(l.onion)]);
  assert.ok(!has(lView, odin.publicKey), 'Loki не знает отправителя');
  assert.ok(!has(lView, heimdall.publicKey));
  assert.ok(!has(lView, Buffer.from(text)));
  // и ни один ретранслятор не может «снять» чужой слой
  assert.throws(() => peelOnionLayer(onion, loki.privateKey), /не открылся/);
  assert.throws(() => peelOnionLayer(onion, freya.privateKey), /не открылся/);
  assert.throws(() => peelOnionLayer(h.onion, heimdall.privateKey), /не открылся/);
  assert.throws(() => openPacket(peelOnionLayer(l.onion, freya.privateKey).frame, loki.privateKey));
});

test('лук: подмена в пути (злой Loki, чексумма пересчитана) → получатель отвергает', () => {
  const { onion } = onionEncrypt('целостность', odin.privateKey, freya.publicKey, [heimdall.publicKey, loki.publicKey]);
  const l = peelOnionLayer(peelOnionLayer(onion, heimdall.privateKey).onion, loki.privateKey);
  for (const idx of [0, 40, 300, 900, 1200]) {
    const bad = tamperOnion(l.onion, idx);
    assert.ok(isValidOnion(bad));
    assert.throws(() => peelOnionLayer(bad, freya.privateKey), /не открылся/, `байт ${idx}`);
  }
  // и замена одной руны без пересчёта — ловит контрольная сумма
  const arr = [...l.onion]; arr[50] = arr[50] === ALPHABET[0] ? ALPHABET[1] : ALPHABET[0];
  assert.ok(!isValidOnion(arr.join('')));
});

test('лук: ваучер виден только своему ретранслятору; лимит хопов', () => {
  const vH = Buffer.alloc(320, 7), vL = Buffer.alloc(320, 9);
  const { onion } = onionEncrypt('x', odin.privateKey, freya.publicKey, [heimdall.publicKey, loki.publicKey], { vouchers: [vH, vL] });
  const h = peelOnionLayer(onion, heimdall.privateKey), l = peelOnionLayer(h.onion, loki.privateKey), f = peelOnionLayer(l.onion, freya.privateKey);
  assert.deepEqual(h.voucher, vH); assert.deepEqual(l.voucher, vL); assert.equal(f.voucher, null);
  assert.throws(() => onionEncrypt('x', odin.privateKey, freya.publicKey, Array(MAX_LAYERS).fill(loki.publicKey)), /максимум/);
});
