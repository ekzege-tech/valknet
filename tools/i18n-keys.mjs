// Collects every translatable UI string of the ValkNet App: HTML text nodes and placeholder/title/aria-label attributes
// (outside translate="no" / .notranslate / .mono / .rn / .runefp / .box / textarea / code, same rules as app/i18n.js),
// and the string literals passed to T() / TK() in app/ui.js and app/feedback.js.
// node tools/i18n-keys.mjs [--missing] [--lang ru]  → prints keys (or only those missing in a locale) as JSON
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rd = (p) => fs.readFileSync(path.join(root, p), 'utf8');
export const norm = (s) => String(s).replace(/\s+/g, ' ').trim();
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: '\u00a0' };
const unent = (s) => s.replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, e) => ENT[e]);
const VOID = new Set(['input', 'br', 'img', 'meta', 'link', 'source', 'hr', 'wbr', 'path', 'stop']);
const latin = (s) => /[A-Za-z]/.test(s);

export function htmlKeys(html) {
  html = html.replace(/<!doctype[^>]*>/gi, '').replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/gi, '');
  const keys = new Set(), stack = []; // each: { tag, skipText, skipAll }
  const re = /<\/?([a-zA-Z0-9]+)((?:\s+[^\s=>]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*\/?>|([^<]+)/g; let m;
  const inSkip = (k) => stack.some((x) => x[k]);
  while ((m = re.exec(html))) {
    if (m[3] !== undefined) { const t = norm(unent(m[3])); if (t && latin(t) && !inSkip('skipText')) keys.add(t); continue; }
    const tag = m[1].toLowerCase(), close = m[0].startsWith('</');
    if (close) { const i = stack.map((x) => x.tag).lastIndexOf(tag); if (i >= 0) stack.splice(i); continue; }
    const attrs = {}; m[2].replace(/([^\s=>]+)(?:\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+)))?/g, (_, k, __, a, b, c) => { attrs[k.toLowerCase()] = unent(a ?? b ?? c ?? ''); });
    const cls = ` ${attrs.class || ''} `, noTr = attrs.translate === 'no' || cls.includes(' notranslate ');
    const skipAll = noTr || inSkip('skipAll');
    const skipText = skipAll || ['textarea', 'code'].includes(tag) || /\s(mono|rn|runefp|box)\s/.test(cls) || inSkip('skipText');
    if (!skipAll) for (const a of ['placeholder', 'title', 'aria-label']) if (attrs[a] && latin(attrs[a]) && !attrs[a].includes('${')) keys.add(norm(attrs[a]));
    if (!VOID.has(tag) && !m[0].endsWith('/>')) stack.push({ tag, skipText, skipAll });
  }
  return keys;
}
/** Literal first arguments of T('…') / T(`…`) / TK('…') (template literals only when they contain no ${}). */
export function jsKeys(src) {
  const keys = new Set(), re = /\bTK?\(\s*('(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`)/g; let m;
  while ((m = re.exec(src))) { const lit = m[1]; if (lit[0] === '`' && lit.includes('${')) continue; const v = vm.runInNewContext(lit); if (latin(v)) keys.add(norm(v)); }
  return keys;
}
export function collectKeys() {
  const keys = new Set([...htmlKeys(rd('app/index.html')), ...jsKeys(rd('app/ui.js')), ...jsKeys(rd('app/feedback.js'))]);
  const fb = /ov\.innerHTML = `([\s\S]*?)`;/.exec(rd('app/feedback.js')); if (fb) for (const k of htmlKeys(fb[1])) keys.add(k);
  // runtime-only strings shown via the DOM translator / errMsg(): core errors users can see, and the page title
  for (const k of ['ValkNet App — Anonymous Chat & Private Payments (devnet alpha)', 'Not enough VALK in your vault', 'Wrong password', 'Enter your password', 'vault is still settling a previous payment — try again in a few seconds', 'vault not initialised yet', 'not an encrypted ValkNet blob', 'bad key-derivation parameters']) keys.add(norm(k));
  return [...keys].sort();
}
export const LOCALES = ['es', 'fr', 'ru', 'zh', 'ja', 'ko'];
export const LOCALE_VARS = { es: 'VALK_I18N_ES', fr: 'VALK_I18N_FR', ru: 'VALK_I18N_RU', zh: 'VALK_I18N_ZH', ja: 'VALK_I18N_JA', ko: 'VALK_I18N_KO' };
export function loadLocale(code) {
  const ctx = {};
  vm.runInNewContext(rd('app/i18n-' + code + '.js'), { globalThis: ctx });
  return ctx[LOCALE_VARS[code]] || {};
}
export function loadRu() { return loadLocale('ru'); }
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const keys = collectKeys();
  const langArg = process.argv.find((a, i, arr) => arr[i - 1] === '--lang');
  const codes = langArg ? [langArg] : LOCALES;
  const missing = [];
  for (const code of codes) {
    const dict = fs.existsSync(path.join(root, 'app/i18n-' + code + '.js')) ? loadLocale(code) : {};
    missing.push(...keys.filter((k) => typeof dict[k] !== 'string').map((k) => code + ': ' + k));
  }
  const out = process.argv.includes('--missing') ? (langArg ? keys.filter((k) => typeof loadLocale(langArg)[k] !== 'string') : missing) : keys;
  console.log(JSON.stringify(out, null, 1));
  console.error(`${keys.length} keys, ${missing.length} missing across ${codes.join(',')}`);
}
