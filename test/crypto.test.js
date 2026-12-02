import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateKeyPair, addressFromPublic, publicFromAddress, secretToRunes, secretFromRunes, publicFromPrivate,
  encrypt, decrypt, openPacket, isValidPacket, tamperPacket, PACKET_MAGIC,
} from '../src/crypto.js';
import { ALPHABET, DELIM, decodeWithChecksum } from '../src/runes.js';

const alice = generateKeyPair(), bob = generateKeyPair(), eve = generateKeyPair();

test('ключи и адреса: руническое представление lossless', () => {
  assert.deepEqual(publicFromPrivate(alice.privateKey), alice.publicKey);
  const addr = addressFromPublic(alice.publicKey);
  assert.match(addr, /^valk:[ᚠ-ᛪ]+᛫[ᚠ-ᛪ]+$/u);
  assert.deepEqual(publicFromAddress(addr), alice.publicKey);
  assert.deepEqual(secretFromRunes(secretToRunes(alice.privateKey)), alice.privateKey);
  const bad = [...addr]; bad[8] = bad[8] === ALPHABET[0] ? ALPHABET[1] : ALPHABET[0];
  assert.throws(() => publicFromAddress(bad.join('')), /контрольная сумма/);
});

test('roundtrip: русский, английский, эмодзи, пустая и длинная строка', () => {
  for (const msg of ['Привет, Асгард! ᚠᚢᚦ', 'Hello Valhalla', '🔥⚔️', '', 'x'.repeat(5000)]) {
    const pkt = encrypt(msg, alice.privateKey, bob.publicKey);
    assert.equal(decrypt(pkt, bob.privateKey, alice.publicKey), msg);
    assert.equal(openPacket(pkt, bob.privateKey).plaintext, msg);
  }
});

test('API принимает рунические строки (valk:, valk-sk:) вместо Buffer', () => {
  const pkt = encrypt('руны', secretToRunes(alice.privateKey), addressFromPublic(bob.publicKey));
  assert.equal(decrypt(pkt, secretToRunes(bob.privateKey), addressFromPublic(alice.publicKey)), 'руны');
});

test('формат пакета: только руны, сигнатура, один разделитель ᛫, чексумма; шифртекст не содержит открытого текста', () => {
  const pkt = encrypt('секрет', alice.privateKey, bob.publicKey);
  assert.ok(pkt.startsWith(PACKET_MAGIC));
  const body = pkt.slice(PACKET_MAGIC.length);
  assert.ok([...body].every((r) => ALPHABET.includes(r) || r === DELIM));
  assert.equal(body.split(DELIM).length, 2);
  const frame = decodeWithChecksum(body);
  assert.equal(frame[0], 2);
  assert.ok(!frame.includes(Buffer.from('секрет')));
});

test('каждое шифрование уникально (эфемерный ключ), оба пакета расшифровываются', () => {
  const a = encrypt('один и тот же', alice.privateKey, bob.publicKey), b = encrypt('один и тот же', alice.privateKey, bob.publicKey);
  assert.notEqual(a, b);
  assert.equal(decrypt(a, bob.privateKey), decrypt(b, bob.privateKey));
});

test('посторонний (Eve/Loki) не может расшифровать', () => {
  const pkt = encrypt('только для Боба', alice.privateKey, bob.publicKey);
  assert.throws(() => decrypt(pkt, eve.privateKey), /аутентификация/);
});

test('sealed sender: отправитель раскрывается только получателю; проверка ожидаемого отправителя', () => {
  const pkt = encrypt('hi', alice.privateKey, bob.publicKey);
  assert.equal(openPacket(pkt, bob.privateKey).sender, addressFromPublic(alice.publicKey));
  assert.throws(() => decrypt(pkt, bob.privateKey, eve.publicKey), /отправитель/);
});

test('подмена отправителя невозможна: Eve не может выдать себя за Alice', () => {
  // Eve шифрует Бобу от своего имени — Боб видит Eve, а не Alice
  const pkt = encrypt('я Alice', eve.privateKey, bob.publicKey);
  assert.equal(openPacket(pkt, bob.privateKey).sender, addressFromPublic(eve.publicKey));
  assert.throws(() => decrypt(pkt, bob.privateKey, alice.publicKey), /отправитель/);
});

test('tamper: замена ЛЮБОЙ одной руны отвергается (контрольная сумма или AEAD)', () => {
  const pkt = encrypt('не трогай', alice.privateKey, bob.publicKey);
  const chars = [...pkt];
  const start = PACKET_MAGIC.length;
  for (let i = start; i < chars.length; i++) {
    if (chars[i] === DELIM) continue;
    const copy = [...chars];
    copy[i] = copy[i] === ALPHABET[5] ? ALPHABET[6] : ALPHABET[5];
    assert.throws(() => decrypt(copy.join(''), bob.privateKey, alice.publicKey), undefined, `руна #${i}`);
  }
});

test('tamper умным злоумышленником (чексумма пересчитана): ретранслятор принимает, получатель отвергает через AEAD', () => {
  const pkt = encrypt('целостность', alice.privateKey, bob.publicKey);
  for (const idx of [1, 5, 33, 40, 60, 80]) {
    const bad = tamperPacket(pkt, idx);
    assert.notEqual(bad, pkt);
    assert.ok(isValidPacket(bad), 'формально корректный пакет');
    assert.throws(() => decrypt(bad, bob.privateKey, alice.publicKey), /аутентификация|слабый/, `байт ${idx}`);
  }
});

test('усечённые и мусорные пакеты не падают с необработанными ошибками', () => {
  const pkt = encrypt('x', alice.privateKey, bob.publicKey);
  assert.throws(() => decrypt(pkt.slice(0, 30), bob.privateKey));
  assert.throws(() => decrypt('abc', bob.privateKey));
  assert.ok(!isValidPacket('ᚠᚢᚦ'));
});
