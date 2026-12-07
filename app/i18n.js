'use strict';
// ValkNet App — built-in translations (no third-party translator: nothing about the page leaves the device).
// Keys are the English UI strings (whitespace-normalised). HTML text nodes and placeholder/title/aria-label attributes
// are translated in place; JS strings go through T('… {name} …', { name }) with interpolation.
// Supported: English (default), Spanish, French, Russian, Simplified Chinese, Japanese, Korean.
// English is used until the user picks a language (saved as valk.lang). The browser language is not auto-applied.
// test/i18n.test.js fails if any locale is missing a UI key.
(function () {
const LANGS = { en: 'EN', es: 'ES', fr: 'FR', ru: 'RU', zh: '中文', ja: '日本語', ko: '한국어' };
const NAMES = { en: 'English', es: 'Español', fr: 'Français', ru: 'Русский', zh: '中文', ja: '日本語', ko: '한국어' };
const HTML_LANG = { en: 'en', es: 'es', fr: 'fr', ru: 'ru', zh: 'zh-Hans', ja: 'ja', ko: 'ko' };
const DICT = {
  en: {},
  es: globalThis.VALK_I18N_ES || {},
  fr: globalThis.VALK_I18N_FR || {},
  ru: globalThis.VALK_I18N_RU || {},
  zh: globalThis.VALK_I18N_ZH || {},
  ja: globalThis.VALK_I18N_JA || {},
  ko: globalThis.VALK_I18N_KO || {},
};
const norm = (s) => String(s).replace(/\s+/g, ' ').trim();
let lang = 'en';
try {
  // Honour a saved choice (including the legacy valk.tr=ru flag). Do not auto-switch from the browser language.
  const saved = localStorage.getItem('valk.lang') || (localStorage.getItem('valk.tr') === 'ru' ? 'ru' : '');
  if (LANGS[saved]) lang = saved;
} catch (_) {}
const missing = new Set();
const translated = new Set(Object.values(DICT[lang] || {}).map(norm));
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
  const raw = n.nodeValue, k = norm(raw); if (!k) return;
  const p = n.parentElement; if (!p || p.closest(SKIP)) return;
  const v = DICT[lang][k];
  if (typeof v === 'string') {
    const nv = raw.match(/^\s*/)[0] + v + raw.match(/\s*$/)[0]; if (nv !== raw) n.nodeValue = nv; // same value would re-trigger the observer
    return;
  }
  if (translated.has(k) || !/[A-Za-z]/.test(k)) return;
  if (/[A-Za-z]{2}/.test(k)) missing.add(k);
}
function trAttrs(el) {
  if (el.closest('.notranslate,[translate="no"]')) return;
  for (const a of ATTRS) {
    const raw = el.getAttribute(a); if (!raw) continue;
    const k = norm(raw);
    const v = DICT[lang][k];
    if (typeof v === 'string') { if (v !== raw) el.setAttribute(a, v); }
    else if (!translated.has(k) && /[A-Za-z]{2}/.test(k)) missing.add(k);
  }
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
  document.documentElement.lang = HTML_LANG[lang] || lang;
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
globalThis.VALK_I18N = { get lang() { return lang; }, LANGS, NAMES, HTML_LANG, T, has, apply, start, setLang, missing, norm };
})();
