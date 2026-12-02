import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { ALPHABET, DELIM, encodeRunes, decodeRunes, encodeWithChecksum, decodeWithChecksum } from '../src/runes.js';

test('алфавит: 32 уникальные руны (24 Elder + 8 Futhorc), разделитель не входит', () => {
  assert.equal(ALPHABET.length, 32);
  assert.equal(new Set(ALPHABET).size, 32);
  assert.ok(!ALPHABET.includes(DELIM));
});

test('lossless: encode/decode для всех длин 0..200 и случайных данных', () => {
  for (let n = 0; n <= 200; n++) {
    const b = randomBytes(n);
    const s = encodeRunes(b);
    assert.ok([...s].every((r) => ALPHABET.includes(r)));
    assert.equal([...s].length, Math.ceil((n * 8) / 5));
    assert.deepEqual(decodeRunes(s), b);
  }
});

test('lossless: все 256 значений байта, граничные паттерны', () => {
  const all = Buffer.from([...Array(256).keys()]);
  assert.deepEqual(decodeRunes(encodeRunes(all)), all);
  for (const b of [Buffer.alloc(33, 0), Buffer.alloc(33, 255)]) assert.deepEqual(decodeRunes(encodeRunes(b)), b);
});

test('строгий декодер: чужой символ и неканоничный хвост отвергаются', () => {
  assert.throws(() => decodeRunes('ᚠᚢA'), /недопустимый/);
  // 'ᚠ' = 0 → 5 бит = 0 байт и хвост из 5 бит (лишняя руна)
  assert.throws(() => decodeRunes('ᚠ'), /хвост/);
  // ненулевые биты паддинга: 2 руны = 10 бит = 1 байт + 2 бита хвоста; последняя руна с ненулевым хвостом
  assert.throws(() => decodeRunes(ALPHABET[0] + ALPHABET[1]), /хвост/);
});

test('контрольная сумма ловит замену одной руны и неверный формат', () => {
  const s = encodeWithChecksum(randomBytes(40));
  assert.deepEqual(decodeWithChecksum(s).length, 40);
  const arr = [...s]; arr[3] = arr[3] === ALPHABET[0] ? ALPHABET[1] : ALPHABET[0];
  assert.throws(() => decodeWithChecksum(arr.join('')), /контрольная сумма/);
  assert.throws(() => decodeWithChecksum(s.replace(DELIM, '')), /разделитель/);
});
