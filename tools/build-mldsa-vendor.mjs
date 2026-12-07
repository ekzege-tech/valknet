// Vendor ML-DSA-65 (FIPS 204), ML-KEM-768 (FIPS 203), X25519/Ed25519 (@noble/curves) and SHA3 from the noble libraries (MIT) as one IIFE for the single-file app:
//   npm i && node tools/build-mldsa-vendor.mjs   → app/vendor/mldsa65.js (sets globalThis.NOBLE_MLDSA65)
// tools/build-app.mjs inlines it into app/core.js between the "BEGIN app/vendor/mldsa65.js" markers.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ver = JSON.parse(fs.readFileSync(path.join(root, 'node_modules/@noble/post-quantum/package.json'), 'utf8')).version;
const entry = path.join(root, '.mldsa-entry.mjs'), out = path.join(root, 'app/vendor/mldsa65.js');
fs.writeFileSync(entry, [
  "import { ml_dsa65 } from '@noble/post-quantum/ml-dsa.js';",
  "import { ml_kem768 } from '@noble/post-quantum/ml-kem.js';",
  "import { x25519, ed25519 } from '@noble/curves/ed25519.js';",
  "import { sha3_256 } from '@noble/hashes/sha3.js';",
  "globalThis.NOBLE_MLDSA65 = ml_dsa65;",
  "globalThis.NOBLE = { ml_kem768, x25519, ed25519, sha3_256 };", ''].join('\n'));
try {
  const js = execFileSync('npx', ['-y', 'esbuild@0.24.0', entry, '--bundle', '--format=iife', '--minify', '--legal-comments=inline', '--target=es2020'], { cwd: root, encoding: 'utf8' });
  fs.writeFileSync(out, `/*! @noble/post-quantum ${ver} ml_dsa65 (FIPS 204) + ml_kem768 (FIPS 203), @noble/curves x25519/ed25519, @noble/hashes sha3 — MIT, (c) Paul Miller (paulmillr.com). Bundled by tools/build-mldsa-vendor.mjs. */\n${js.trim()}\n`);
  console.log(`app/vendor/mldsa65.js: ${fs.statSync(out).size} B (@noble/post-quantum ${ver})`);
} finally { fs.rmSync(entry, { force: true }); }
