// Translations: every UI string has a Russian entry (fails on missing keys), placeholders survive translation,
// the runtime translator interpolates, and no third-party translator is loaded any more.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { collectKeys, loadRu, htmlKeys, jsKeys } from '../tools/i18n-keys.mjs';
import { buildAll } from '../tools/build-app.mjs';

const vars = (s) => [...String(s).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');

test('i18n: every UI string (HTML, ui.js, feedback.js) has a Russian translation', () => {
  const keys = collectKeys(), ru = loadRu();
  assert.ok(keys.length > 300, 'collected ' + keys.length + ' keys');
  const missing = keys.filter((k) => typeof ru[k] !== 'string' || !ru[k].trim());
  assert.deepEqual(missing, [], 'missing Russian strings:\n' + missing.join('\n'));
});

test('i18n: placeholders and markup survive translation', () => {
  const ru = loadRu();
  for (const [k, v] of Object.entries(ru)) {
    assert.equal(vars(v), vars(k), 'placeholders differ for: ' + k);
    for (const tag of ['<a ', '<button', '<option', '<div class="row"']) assert.equal(v.split(tag).length, k.split(tag).length, `${tag} count differs for: ${k}`);
  }
});

test('i18n: key collector sees text, attributes and T() literals; skips keys/addresses and translate="no"', () => {
  const h = htmlKeys('<div><b>Hello world</b><span class="mono">abc def</span><span translate="no">Valk Net</span><input placeholder="Type here"><i title="A tip">?</i></div>');
  assert.deepEqual([...h].sort(), ['A tip', 'Hello world', 'Type here']);
  const j = jsKeys("T('One {n} two', { n }); TK('Marked string'); T(`tpl ${x}`); foo('Not me')");
  assert.deepEqual([...j].sort(), ['Marked string', 'One {n} two']);
});

test('i18n: runtime T() translates, interpolates and falls back to English', () => {
  const src = fs.readFileSync(new URL('../app/i18n-ru.js', import.meta.url), 'utf8') + fs.readFileSync(new URL('../app/i18n.js', import.meta.url), 'utf8');
  const mk = (lang) => { const ls = new Map(lang ? [['valk.lang', lang]] : []); const g = { localStorage: { getItem: (k) => ls.get(k) ?? null, setItem: (k, v) => ls.set(k, v), removeItem: (k) => ls.delete(k) }, navigator: { language: 'en-US' } }; g.globalThis = g; vm.runInNewContext(src, g); return g.VALK_I18N; };
  const ru = mk('ru'), en = mk('en'), auto = mk(null);
  assert.equal(ru.lang, 'ru'); assert.equal(en.lang, 'en'); assert.equal(auto.lang, 'en');
  assert.equal(ru.T('Chat'), 'Чат'); assert.equal(en.T('Chat'), 'Chat');
  assert.equal(ru.T('You have {n} VALK in your vault.', { n: '5' }), 'В вашем хранилище 5 VALK.');
  assert.equal(en.T('You have {n} VALK in your vault.', { n: '5' }), 'You have 5 VALK in your vault.');
  assert.equal(ru.T('Not a known  string'), 'Not a known  string'); assert.ok(ru.missing.has('Not a known string'));
  assert.equal(ru.T('Erase all ValkNet keys, friends and messages from this device?\n\nWithout a backup they are gone forever.'.replace('?\n\n', '? ')), ru.T('Erase all ValkNet keys, friends and messages from this device? Without a backup they are gone forever.'));
  assert.deepEqual(Object.keys(ru.LANGS), ['en', 'ru'], 'only complete languages are offered');
});

test('i18n: app bundle ships built-in dictionaries and no Google Translate', () => {
  const html = buildAll().html;
  assert.ok(!/translate\.google|googleTranslateElementInit|goog-te/.test(html), 'third-party translator removed');
  assert.ok(html.includes('globalThis.VALK_I18N_RU') && html.includes('globalThis.VALK_I18N ='));
  assert.ok(html.indexOf('globalThis.VALK_I18N =') < html.indexOf("'use strict';\n// ValkNet App UI"), 'i18n loads before the UI');
  assert.ok(/<select[^>]*id="langSel"[^>]*>\s*<option value="en">EN<\/option><option value="ru">RU<\/option><\/select>/.test(html));
});
