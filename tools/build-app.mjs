// Сборка ValkNet App (PWA) в один Cloudflare Worker: node tools/build-app.mjs [--check]
//   app/core.js  ← вставляется vendored noble bundle (ML-DSA-65, ML-KEM-768, X25519, Ed25519, SHA3)
//   app/bundle/index.html (автономный, для локальных тестов) и app/bundle/worker.js (Worker + Durable Object relay)
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { build as inlineMlkem } from './build-playground.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rd = (p, enc = 'utf8') => fs.readFileSync(path.join(root, p), enc);
const put = (s, marker, value) => { if (!s.includes(marker)) throw new Error('marker ' + marker); return s.split(marker).join(value); };

/** relay/relay-core.mjs without `export` keywords, for inlining into the single-file app Worker. */
export function relayCoreInline() { return rd('relay/relay-core.mjs').replace(/^export /gm, ''); }
export function legacyCoreInline() { return rd('relay/legacy-core.mjs').replace(/^export /gm, ''); }
const MLDSA_BEGIN = '// ═══ BEGIN app/vendor/mldsa65.js (inlined by tools/build-app.mjs — do not edit by hand) ═══', MLDSA_END = '// ═══ END app/vendor/mldsa65.js ═══';
/** Inline the vendored ML-DSA-65 (FIPS 204, @noble/post-quantum) between its markers in app/core.js. */
export function inlineMldsa(core) {
  const a = core.indexOf(MLDSA_BEGIN), b = core.indexOf(MLDSA_END);
  if (a < 0 || b < a) throw new Error('ML-DSA markers not found in app/core.js');
  return core.slice(0, a) + MLDSA_BEGIN + '\n' + rd('app/vendor/mldsa65.js').trim() + '\n' + core.slice(b);
}
export function buildCore() { return inlineMldsa(rd('app/core.js')); } // ML-KEM now comes from the vendored noble bundle (the playground still inlines src/mlkem768.js)
export function buildHtml(core = buildCore()) {
  let h = rd('app/index.html');
  const i18nParts = ['app/i18n-es.js', 'app/i18n-fr.js', 'app/i18n-ru.js', 'app/i18n-zh.js', 'app/i18n-ja.js', 'app/i18n-ko.js', 'app/i18n.js'];
  for (const part of [core, ...i18nParts.map((p) => rd(p)), rd('app/ui.js'), rd('app/feedback.js'), rd('app/vendor/qrcode.js')]) if (/<\/script/i.test(part)) throw new Error('</script> inside inlined JS');
  h = put(h, '__VALKNUT__', rd('app/valknut-path.txt').trim());
  h = put(h, '/*__QR__*/', rd('app/vendor/qrcode.js'));
  h = put(h, '/*__CORE__*/', core);
  h = put(h, '/*__I18N__*/', i18nParts.map((p) => rd(p)).join('\n'));
  h = put(h, '/*__UI__*/', rd('app/ui.js'));
  h = put(h, '/*__FEEDBACK__*/', rd('app/feedback.js'));
  return h;
}
export function buildAll() {
  const core = buildCore(), html = buildHtml(core);
  const files = {
    '/index.html': { type: 'text/html; charset=utf-8', body: html, cache: 'no-cache' },
    '/manifest.webmanifest': { type: 'application/manifest+json', body: rd('app/manifest.webmanifest'), cache: 'public, max-age=3600' },
    '/favicon.svg': { type: 'image/svg+xml', body: rd('app/icons/favicon.svg') },
    '/icon-192.png': { type: 'image/png', b64: true, body: rd('app/icons/icon-192.png', 'base64'), cache: 'public, max-age=86400' },
    '/icon-512.png': { type: 'image/png', b64: true, body: rd('app/icons/icon-512.png', 'base64'), cache: 'public, max-age=86400' },
    '/icon-maskable-512.png': { type: 'image/png', b64: true, body: rd('app/icons/icon-maskable-512.png', 'base64'), cache: 'public, max-age=86400' },
    '/apple-touch-icon.png': { type: 'image/png', b64: true, body: rd('app/icons/apple-touch-icon.png', 'base64'), cache: 'public, max-age=86400' },
    '/relays.json': { type: 'application/json', body: fs.existsSync(path.join(root, 'playground/relays.json')) ? rd('playground/relays.json') : '{}', cache: 'public, max-age=300' },
    '/fonts/runic.woff2': { type: 'font/woff2', b64: true, body: rd('public/fonts/NotoSansRunic-Regular.woff2', 'base64'), cache: 'public, max-age=604800' },
  };
  const version = createHash('sha256').update(JSON.stringify(files)).digest('hex').slice(0, 12);
  files['/sw.js'] = { type: 'text/javascript; charset=utf-8', body: put(rd('app/sw.js'), '__VERSION__', version), cache: 'no-cache' };
  const worker = put(put(put(rd('app/worker.js'), '/*__ASSETS__*/ {}', JSON.stringify(files)), '/*__CORE__*/', core), '/*__RELAYCORE__*/', relayCoreInline()).split('/*__LEGACYCORE__*/').join(legacyCoreInline());
  return { core, html, worker, version, files };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const core = buildCore();
  if (process.argv.includes('--check')) { if (core !== rd('app/core.js')) { console.error('app/core.js устарел: node tools/build-app.mjs'); process.exit(1); } console.log('app: ML-KEM-768 совпадает'); process.exit(0); }
  fs.writeFileSync(path.join(root, 'app/core.js'), core);
  const b = buildAll(), out = path.join(root, 'app/bundle'); fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'index.html'), b.html); fs.writeFileSync(path.join(out, 'worker.js'), b.worker);
  console.log(`app/bundle: index.html ${b.html.length} B, worker.js ${b.worker.length} B, version ${b.version}`);
}
