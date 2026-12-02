// Рунический слой: lossless Base32 в алфавите из 32 рун.
// 24 руны Старшего Футарка + 8 рун англосаксонского Футорка = 32 символа = ровно 5 бит на руну.
import { createHash } from 'node:crypto';

export const ELDER_FUTHARK = [...'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ'];
export const FUTHORC_EXTRA = [...'ᚪᚫᚣᛠᛡᛢᛣᛤ'];
export const ALPHABET = [...ELDER_FUTHARK, ...FUTHORC_EXTRA];
export const DELIM = '᛫'; // рунический разделитель (U+16EB)

if (ALPHABET.length !== 32 || new Set(ALPHABET).size !== 32) throw new Error('алфавит должен состоять из 32 уникальных рун');
const INDEX = new Map(ALPHABET.map((r, i) => [r, i]));

export class RuneError extends Error {}

/** Buffer -> строка рун (без паддинга). */
export function encodeRunes(bytes) {
  let out = '', acc = 0, bits = 0;
  for (const b of bytes) {
    acc = (acc << 8) | b; bits += 8;
    while (bits >= 5) { bits -= 5; out += ALPHABET[(acc >> bits) & 31]; }
    acc &= (1 << bits) - 1;
  }
  if (bits > 0) out += ALPHABET[(acc << (5 - bits)) & 31];
  return out;
}

/** Строка рун -> Buffer. Строгая: неизвестные руны и неканоничный хвост — ошибка. */
export function decodeRunes(str) {
  const runes = [...str.replace(/\s+/g, '')];
  let acc = 0, bits = 0; const out = [];
  for (const r of runes) {
    const v = INDEX.get(r);
    if (v === undefined) throw new RuneError(`недопустимый символ: ${JSON.stringify(r)}`);
    acc = (acc << 5) | v; bits += 5;
    if (bits >= 8) { bits -= 8; out.push((acc >> bits) & 255); }
    acc &= (1 << bits) - 1;
  }
  if (bits >= 5 || acc !== 0) throw new RuneError('неканоничный хвост рунической строки');
  return Buffer.from(out);
}

const checksum = (bytes, n) => createHash('sha256').update('valknet-checksum-v1').update(bytes).digest().subarray(0, n);

/** Руны + разделитель + руническая контрольная сумма (по умолчанию 4 байта → 7 рун). */
export function encodeWithChecksum(bytes, n = 4) {
  return encodeRunes(bytes) + DELIM + encodeRunes(checksum(bytes, n));
}

export function decodeWithChecksum(str, n = 4) {
  const parts = str.replace(/\s+/g, '').split(DELIM);
  if (parts.length !== 2) throw new RuneError('ожидался один разделитель ᛫ между данными и контрольной суммой');
  const bytes = decodeRunes(parts[0]);
  const chk = decodeRunes(parts[1]);
  if (chk.length !== n || !chk.equals(checksum(bytes, n))) throw new RuneError('контрольная сумма не совпала (руна повреждена)');
  return bytes;
}
