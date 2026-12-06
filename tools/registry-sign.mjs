// Sign the ValkNet relay registry: relays/registry.json → playground/relays.json ({v, payload, sig, pub, pqsig, pqpub}).
// Hybrid: Ed25519 (sig/pub, as before) + ML-DSA-65 (pqsig/pqpub, FIPS 204) — the app requires both (REGISTRY_PUB + REGISTRY_PQ_HASH).
//   node tools/registry-sign.mjs            sign with the maintainer keys (VALKNET_REGISTRY_KEY or /workspace/valknet-secrets/registry-ed25519.json,
//                                           VALKNET_REGISTRY_PQ_KEY or /workspace/valknet-secrets/registry-mldsa65.json)
//   node tools/registry-sign.mjs --init     create the key if missing and print the public key (put it in app/core.js REGISTRY_PUB)
//   node tools/registry-sign.mjs --verify   verify playground/relays.json against app/core.js REGISTRY_PUB
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { ml_dsa65 } from '@noble/post-quantum/ml-dsa.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const KEY = process.env.VALKNET_REGISTRY_KEY || '/workspace/valknet-secrets/registry-ed25519.json';
const b64u = (b) => Buffer.from(b).toString('base64url');
const PQ_KEY = process.env.VALKNET_REGISTRY_PQ_KEY || '/workspace/valknet-secrets/registry-mldsa65.json';
export const REG_PQ_TAG = Buffer.from('valknet/registry/v2/ml-dsa-65');
/** ML-DSA-65 registry key from a 32-byte seed file (created on --init). The seed is never printed. */
export function loadPqKey(file = PQ_KEY, create = false) {
  if (!fs.existsSync(file)) {
    if (!create) throw new Error(`registry PQ key not found: ${file} (run with --init)`);
    fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
    fs.writeFileSync(file, JSON.stringify({ alg: 'ML-DSA-65', seed: b64u(crypto.randomBytes(32)) }), { mode: 0o600 });
  }
  const kp = ml_dsa65.keygen(new Uint8Array(Buffer.from(JSON.parse(fs.readFileSync(file, 'utf8')).seed, 'base64url')));
  return { secretKey: kp.secretKey, pqpub: Buffer.from(kp.publicKey).toString('base64'), hash: crypto.createHash('sha256').update(kp.publicKey).digest('hex') };
}

export function loadKey(file = KEY, create = false) {
  if (!fs.existsSync(file)) {
    if (!create) throw new Error(`registry key not found: ${file} (run with --init)`);
    const { privateKey } = crypto.generateKeyPairSync('ed25519');
    fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
    fs.writeFileSync(file, JSON.stringify(privateKey.export({ format: 'jwk' })), { mode: 0o600 });
  }
  const jwk = JSON.parse(fs.readFileSync(file, 'utf8'));
  return { privateKey: crypto.createPrivateKey({ key: jwk, format: 'jwk' }), pub: Buffer.from(jwk.x, 'base64url').toString('hex') };
}
export function signRegistry(reg, { privateKey, pub }, pq = null) {
  const payload = JSON.stringify(reg), doc = { v: pq ? 2 : 1, payload, sig: crypto.sign(null, Buffer.from(payload), privateKey).toString('hex'), pub };
  if (pq) Object.assign(doc, { pqpub: pq.pqpub, pqsig: Buffer.from(ml_dsa65.sign(Buffer.concat([REG_PQ_TAG, Buffer.from(payload)]), pq.secretKey)).toString('base64') });
  return doc;
}
export function verifyRegistryPq(doc, hashHex) {
  const pk = Buffer.from(doc.pqpub || '', 'base64');
  if (crypto.createHash('sha256').update(pk).digest('hex') !== hashHex) throw new Error('registry PQ key mismatch');
  if (!ml_dsa65.verify(Buffer.from(doc.pqsig || '', 'base64'), Buffer.concat([REG_PQ_TAG, Buffer.from(doc.payload)]), pk)) throw new Error('bad registry PQ signature');
  return true;
}
export const corePqHash = () => /const REGISTRY_PQ_HASH = '([0-9a-f]{64})'/.exec(fs.readFileSync(path.join(root, 'app/core.js'), 'utf8'))?.[1];
export function verifyRegistryDoc(doc, pubHex) {
  const key = crypto.createPublicKey({ key: { kty: 'OKP', crv: 'Ed25519', x: b64u(Buffer.from(pubHex, 'hex')) }, format: 'jwk' });
  if (!crypto.verify(null, Buffer.from(doc.payload), key, Buffer.from(doc.sig, 'hex'))) throw new Error('bad registry signature');
  return JSON.parse(doc.payload);
}
export const corePub = () => /const REGISTRY_PUB = '([0-9a-f]{64})'/.exec(fs.readFileSync(path.join(root, 'app/core.js'), 'utf8'))?.[1];

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--init')) { const k = loadKey(KEY, true), q = loadPqKey(PQ_KEY, true); console.log('registry public key:', k.pub, '\nregistry ML-DSA-65 key hash (REGISTRY_PQ_HASH):', q.hash); process.exit(0); }
  if (process.argv.includes('--verify')) { const doc = JSON.parse(fs.readFileSync(path.join(root, 'playground/relays.json'), 'utf8')), reg = verifyRegistryDoc(doc, corePub()); verifyRegistryPq(doc, corePqHash()); console.log(`registry OK (Ed25519 + ML-DSA-65): seq ${reg.seq}, ${reg.relays.length} relays`); process.exit(0); }
  const src = JSON.parse(fs.readFileSync(path.join(root, 'relays/registry.json'), 'utf8')), key = loadKey(), pq = loadPqKey();
  if (corePub() && corePub() !== key.pub) throw new Error('app/core.js REGISTRY_PUB does not match the signing key');
  if (corePqHash() && corePqHash() !== pq.hash) throw new Error('app/core.js REGISTRY_PQ_HASH does not match the ML-DSA signing key');
  const reg = { ...src, seq: (src.seq || 0), signed: new Date().toISOString() };
  fs.writeFileSync(path.join(root, 'playground/relays.json'), JSON.stringify(signRegistry(reg, key, pq), null, 1) + '\n');
  console.log(`playground/relays.json signed: seq ${reg.seq}, ${reg.relays.length} relays, pub ${key.pub.slice(0, 16)}…`);
}
