// Sign the ValkNet relay registry: relays/registry.json → playground/relays.json ({v, payload, sig, pub}).
//   node tools/registry-sign.mjs            sign with the maintainer key (VALKNET_REGISTRY_KEY or /workspace/valknet-secrets/registry-ed25519.json)
//   node tools/registry-sign.mjs --init     create the key if missing and print the public key (put it in app/core.js REGISTRY_PUB)
//   node tools/registry-sign.mjs --verify   verify playground/relays.json against app/core.js REGISTRY_PUB
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const KEY = process.env.VALKNET_REGISTRY_KEY || '/workspace/valknet-secrets/registry-ed25519.json';
const b64u = (b) => Buffer.from(b).toString('base64url');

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
export function signRegistry(reg, { privateKey, pub }) {
  const payload = JSON.stringify(reg);
  return { v: 1, payload, sig: crypto.sign(null, Buffer.from(payload), privateKey).toString('hex'), pub };
}
export function verifyRegistryDoc(doc, pubHex) {
  const key = crypto.createPublicKey({ key: { kty: 'OKP', crv: 'Ed25519', x: b64u(Buffer.from(pubHex, 'hex')) }, format: 'jwk' });
  if (!crypto.verify(null, Buffer.from(doc.payload), key, Buffer.from(doc.sig, 'hex'))) throw new Error('bad registry signature');
  return JSON.parse(doc.payload);
}
export const corePub = () => /const REGISTRY_PUB = '([0-9a-f]{64})'/.exec(fs.readFileSync(path.join(root, 'app/core.js'), 'utf8'))?.[1];

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--init')) { const k = loadKey(KEY, true); console.log('registry public key:', k.pub); process.exit(0); }
  if (process.argv.includes('--verify')) { const reg = verifyRegistryDoc(JSON.parse(fs.readFileSync(path.join(root, 'playground/relays.json'), 'utf8')), corePub()); console.log(`registry OK: seq ${reg.seq}, ${reg.relays.length} relays`); process.exit(0); }
  const src = JSON.parse(fs.readFileSync(path.join(root, 'relays/registry.json'), 'utf8')), key = loadKey();
  if (corePub() && corePub() !== key.pub) throw new Error('app/core.js REGISTRY_PUB does not match the signing key');
  const reg = { ...src, seq: (src.seq || 0), signed: new Date().toISOString() };
  fs.writeFileSync(path.join(root, 'playground/relays.json'), JSON.stringify(signRegistry(reg, key), null, 1) + '\n');
  console.log(`playground/relays.json signed: seq ${reg.seq}, ${reg.relays.length} relays, pub ${key.pub.slice(0, 16)}…`);
}
