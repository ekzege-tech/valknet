'use strict';
// ValkNet App — built-in translations (no third-party translator: nothing about the page leaves the device).
// Keys are the English UI strings (whitespace-normalised). HTML text nodes and placeholder/title/aria-label attributes
// are translated in place; JS strings go through T('… {name} …', { name }) with interpolation. Supported: English, Russian.
// test/i18n.test.js fails if any UI string has no Russian entry.
(function () {
const LANGS = { en: 'EN', ru: 'RU' }, NAMES = { en: 'English', ru: 'Русский' };
const DICT = { en: {}, ru: globalThis.VALK_I18N_RU || {} };
const norm = (s) => String(s).replace(/\s+/g, ' ').trim();
let lang = 'en';
try {
  const saved = localStorage.getItem('valk.lang') || (localStorage.getItem('valk.tr') === 'ru' ? 'ru' : '');
  lang = LANGS[saved] ? saved : String(navigator.language || '').toLowerCase().startsWith('ru') ? 'ru' : 'en';
} catch (_) {}
const missing = new Set();
const sub = (s, vars) => (vars ? s.replace(/\{(\w+)\}/g, (m, k) => (Object.prototype.hasOwnProperty.call(vars, k) ? String(vars[k]) : m)) : s);
function T(key, vars) {
  const k = norm(key); let s = key;
  if (lang !== 'en') { const v = DICT[lang][k]; if (typeof v === 'string') s = v; else if (/[A-Za-z]{2}/.test(k)) missing.add(k); }
  return sub(s, vars);
}
const has = (s) => lang === 'en' || typeof DICT[lang][norm(s)] === 'string';
const SKIP = 'script,style,svg,textarea,.notranslate,[translate="no"],.mono,.rn,.runefp,.box,code';
const ATTRS = ['placeholder', 'title', 'aria-label'];
function trNode(n) {
  const raw = n.nodeValue, k = norm(raw); if (!k || !/[A-Za-z]/.test(k)) return;
  const p = n.parentElement; if (!p || p.closest(SKIP)) return;
  const v = DICT[lang][k]; if (typeof v !== 'string') { if (!/[\u0400-\u04FF]/.test(k)) missing.add(k); return; }
  const nv = raw.match(/^\s*/)[0] + v + raw.match(/\s*$/)[0]; if (nv !== raw) n.nodeValue = nv; // same value would re-trigger the observer
}
function trAttrs(el) {
  if (el.closest('.notranslate,[translate="no"]')) return;
  for (const a of ATTRS) { const raw = el.getAttribute(a); if (!raw || !/[A-Za-z]/.test(raw)) continue; const v = DICT[lang][norm(raw)]; if (typeof v === 'string') { if (v !== raw) el.setAttribute(a, v); } else if (!/[\u0400-\u04FF]/.test(raw)) missing.add(norm(raw)); }
}
function apply(root) {
  if (lang === 'en' || !root) return;
  if (root.nodeType === 3) return trNode(root);
  if (root.nodeType !== 1) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; const list = []; while ((n = w.nextNode())) list.push(n); list.forEach(trNode);
  if (root.matches && root.matches('[placeholder],[title],[aria-label]')) trAttrs(root);
  root.querySelectorAll('[placeholder],[title],[aria-label]').forEach(trAttrs);
}
function start() {
  document.documentElement.lang = lang;
  if (lang === 'en') return;
  document.title = T(document.title);
  apply(document.body);
  new MutationObserver((ms) => { for (const m of ms) {
    if (m.type === 'characterData') trNode(m.target);
    else if (m.type === 'attributes') trAttrs(m.target);
    else m.addedNodes.forEach(apply);
  } }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}
function setLang(l) { if (!LANGS[l]) return; try { localStorage.setItem('valk.lang', l); localStorage.removeItem('valk.tr'); } catch (_) {} location.reload(); }
globalThis.VALK_I18N = { get lang() { return lang; }, LANGS, NAMES, T, has, apply, start, setLang, missing, norm };
})();
