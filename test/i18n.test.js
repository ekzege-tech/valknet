// Translations: every UI string has an entry in every locale (fails on missing keys), placeholders survive translation,
// the runtime translator interpolates, English is the default (no browser auto-switch), and no third-party translator is loaded.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { collectKeys, loadRu, loadLocale, LOCALES, htmlKeys, jsKeys } from '../tools/i18n-keys.mjs';
import { buildAll } from '../tools/build-app.mjs';

const vars = (s) => [...String(s).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');

test('i18n: every UI string (HTML, ui.js, feedback.js) has a Russian translation', () => {
  const keys = collectKeys(), ru = loadRu();
  assert.ok(keys.length > 300, 'collected ' + keys.length + ' keys');
  const missing = keys.filter((k) => typeof ru[k] !== 'string' || !ru[k].trim());
  assert.deepEqual(missing, [], 'missing Russian strings:\n' + missing.join('\n'));
});

test('i18n: every locale has the same keys as English', () => {
  const keys = collectKeys();
  assert.ok(keys.length > 300, 'collected ' + keys.length + ' keys');
  for (const code of LOCALES) {
    const dict = loadLocale(code);
    const missing = keys.filter((k) => typeof dict[k] !== 'string' || !dict[k].trim());
    assert.deepEqual(missing, [], 'missing ' + code + ' strings:\n' + missing.join('\n'));
    // Locales may keep a few unused entries (e.g. Russian still has "Language").
  }
});

test('i18n: placeholders and markup survive translation', () => {
  const tags = ['<a ', '<button', '<option', '<div class="row"'];
  for (const code of ['ru', ...LOCALES.filter((c) => c !== 'ru')]) {
    const dict = loadLocale(code);
    for (const [k, v] of Object.entries(dict)) {
      assert.equal(vars(v), vars(k), code + ' placeholders differ for: ' + k);
      for (const tag of tags) assert.equal(v.split(tag).length, k.split(tag).length, `${code} ${tag} count differs for: ${k}`);
    }
  }
});

test('i18n: key collector sees text, attributes and T() literals; skips keys/addresses and translate="no"', () => {
  const h = htmlKeys('<div><b>Hello world</b><span class="mono">abc def</span><span translate="no">Valk Net</span><input placeholder="Type here"><i title="A tip">?</i></div>');
  assert.deepEqual([...h].sort(), ['A tip', 'Hello world', 'Type here']);
  const j = jsKeys("T('One {n} two', { n }); TK('Marked string'); T(`tpl ${x}`); foo('Not me')");
  assert.deepEqual([...j].sort(), ['Marked string', 'One {n} two']);
});

test('i18n: runtime T() translates, interpolates and falls back to English', () => {
  const files = ['i18n-es.js', 'i18n-fr.js', 'i18n-ru.js', 'i18n-zh.js', 'i18n-ja.js', 'i18n-ko.js', 'i18n.js'];
  const src = files.map((f) => fs.readFileSync(new URL('../app/' + f, import.meta.url), 'utf8')).join('\n');
  const mk = (lang, nav = 'en-US') => {
    const ls = new Map(lang ? [['valk.lang', lang]] : []);
    const g = { localStorage: { getItem: (k) => ls.get(k) ?? null, setItem: (k, v) => ls.set(k, v), removeItem: (k) => ls.delete(k) }, navigator: { language: nav } };
    g.globalThis = g; vm.runInNewContext(src, g); return g.VALK_I18N;
  };
  const ru = mk('ru'), en = mk('en'), auto = mk(null), autoRu = mk(null, 'ru-RU'), autoEs = mk(null, 'es-ES');
  const es = mk('es'), fr = mk('fr'), zh = mk('zh'), ja = mk('ja'), ko = mk('ko');
  assert.equal(ru.lang, 'ru'); assert.equal(en.lang, 'en'); assert.equal(auto.lang, 'en');
  assert.equal(autoRu.lang, 'en', 'browser language must not auto-switch the UI');
  assert.equal(autoEs.lang, 'en', 'browser language must not auto-switch the UI');
  assert.equal(ru.T('Chat'), 'Чат'); assert.equal(en.T('Chat'), 'Chat');
  assert.equal(es.T('Chat'), 'Chat'); assert.equal(fr.T('Chat'), 'Chat');
  assert.equal(zh.T('Chat'), '聊天'); assert.equal(ja.T('Chat'), 'チャット'); assert.equal(ko.T('Chat'), '채팅');
  assert.equal(ru.T('You have {n} VALK in your vault.', { n: '5' }), 'В вашем хранилище 5 VALK.');
  assert.equal(en.T('You have {n} VALK in your vault.', { n: '5' }), 'You have 5 VALK in your vault.');
  assert.equal(es.T('You have {n} VALK in your vault.', { n: '5' }), 'Tienes {n} VALK en tu bóveda.'.replace('{n}', '5'));
  assert.equal(zh.T('You have {n} VALK in your vault.', { n: '5' }), '你的金库中有 5 VALK。');
  assert.equal(ru.T('Not a known  string'), 'Not a known  string'); assert.ok(ru.missing.has('Not a known string'));
  assert.equal(ru.T('Erase all ValkNet keys, friends and messages from this device?\n\nWithout a backup they are gone forever.'.replace('?\n\n', '? ')), ru.T('Erase all ValkNet keys, friends and messages from this device? Without a backup they are gone forever.'));
  assert.deepEqual(Object.keys(ru.LANGS), ['en', 'es', 'fr', 'ru', 'zh', 'ja', 'ko']);
  assert.equal(zh.HTML_LANG.zh, 'zh-Hans');
});

test('i18n: app bundle ships built-in dictionaries and no Google Translate', () => {
  const html = buildAll().html;
  assert.ok(!/translate\.google|googleTranslateElementInit|goog-te/.test(html), 'third-party translator removed');
  for (const marker of ['VALK_I18N_ES', 'VALK_I18N_FR', 'VALK_I18N_RU', 'VALK_I18N_ZH', 'VALK_I18N_JA', 'VALK_I18N_KO', 'VALK_I18N =']) {
    assert.ok(html.includes('globalThis.' + marker) || html.includes('globalThis.VALK_I18N ='), 'missing ' + marker);
    assert.ok(html.includes(marker.includes('=') ? 'globalThis.VALK_I18N =' : 'globalThis.' + marker), 'missing dict ' + marker);
  }
  assert.ok(html.indexOf('globalThis.VALK_I18N =') < html.indexOf("'use strict';\n// ValkNet App UI"), 'i18n loads before the UI');
  assert.ok(/<select[^>]*id="langSel"[^>]*>/.test(html));
  for (const opt of ['value="en">English', 'value="es">Español', 'value="fr">Français', 'value="ru">Русский', 'value="zh">中文', 'value="ja">日本語', 'value="ko">한국어']) {
    assert.ok(html.includes(opt), 'langSel missing ' + opt);
  }
});
