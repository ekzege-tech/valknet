// Вставляет src/mlkem768.js (чистый JS ML-KEM-768, FIPS 203) в playground/index.html между маркерами,
// чтобы playground оставался одним автономным файлом без сервера. Запуск: node tools/build-playground.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const BEGIN = '// ═══ BEGIN src/mlkem768.js (вставлено tools/build-playground.mjs — не редактировать вручную) ═══';
export const END = '// ═══ END src/mlkem768.js ═══';

/** Текст блока для браузера: модуль без `export {…}`, завёрнутый в IIFE → const MLKEM = {…}. */
export function inlineBlock(src = fs.readFileSync(path.join(root, 'src/mlkem768.js'), 'utf8')) {
  const m = /^export \{([^}]*)\};\s*$/m.exec(src);
  if (!m) throw new Error('в src/mlkem768.js не найдена строка export { … };');
  const body = src.slice(0, m.index) + src.slice(m.index + m[0].length);
  return `${BEGIN}\nconst MLKEM = (() => {\n${body.trimEnd()}\nreturn {${m[1]}};\n})();\n${END}`;
}
export function build(html) {
  const a = html.indexOf(BEGIN), b = html.indexOf(END);
  if (a < 0 || b < a) throw new Error('маркеры ML-KEM не найдены в playground/index.html');
  return html.slice(0, a) + inlineBlock() + html.slice(b + END.length);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const file = path.join(root, 'playground/index.html');
  const html = fs.readFileSync(file, 'utf8'), out = build(html);
  if (process.argv.includes('--check')) {
    if (out !== html) { console.error('playground/index.html устарел: запустите node tools/build-playground.mjs'); process.exit(1); }
    console.log('playground: встроенный ML-KEM-768 совпадает с src/mlkem768.js');
  } else { fs.writeFileSync(file, out); console.log(`playground/index.html обновлён (${out.length} байт)`); }
}
