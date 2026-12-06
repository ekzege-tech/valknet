// Vendor ML-DSA-65 (FIPS 204) from @noble/post-quantum (audited, MIT) as one IIFE for the single-file app:
//   npm i && node tools/build-mldsa-vendor.mjs   → app/vendor/mldsa65.js (sets globalThis.NOBLE_MLDSA65)
// tools/build-app.mjs inlines it into app/core.js between the "BEGIN app/vendor/mldsa65.js" markers.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ver = JSON.parse(fs.readFileSync(path.join(root, 'node_modules/@noble/post-quantum/package.json'), 'utf8')).version;
const entry = path.join(root, '.mldsa-entry.mjs'), out = path.join(root, 'app/vendor/mldsa65.js');
fs.writeFileSync(entry, "import { ml_dsa65 } from '@noble/post-quantum/ml-dsa.js';\nglobalThis.NOBLE_MLDSA65 = ml_dsa65;\n");
try {
  const js = execFileSync('npx', ['-y', 'esbuild@0.24.0', entry, '--bundle', '--format=iife', '--minify', '--legal-comments=inline', '--target=es2020'], { cwd: root, encoding: 'utf8' });
  fs.writeFileSync(out, `/*! @noble/post-quantum ${ver} ml_dsa65 (FIPS 204) — MIT, (c) Paul Miller (paulmillr.com). Bundled by tools/build-mldsa-vendor.mjs. */\n${js.trim()}\n`);
  console.log(`app/vendor/mldsa65.js: ${fs.statSync(out).size} B (@noble/post-quantum ${ver})`);
} finally { fs.rmSync(entry, { force: true }); }
