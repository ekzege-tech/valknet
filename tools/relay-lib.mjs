// Shared helpers for relay tools (registry reading, timed fetch, receipt verification). Node ≥ 20, no dependencies.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { verifyRegistryDoc, corePub } from './registry-sign.mjs';

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DEFAULT_REGISTRY = path.join(root, 'playground/relays.json');
export const receiptMessage = (relay, epoch, h) => `valknet-receipt/v1|${relay}|${epoch}|${h}`;
export const epochOf = (t = Date.now()) => Math.floor(t / 86_400_000);

export async function fetchJson(url, init = {}, { fetchImpl = fetch, ms = 8000 } = {}) {
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms), t0 = Date.now();
  try {
    const res = await fetchImpl(url, { ...init, signal: ac.signal }); const body = await res.json().catch(() => null);
    return { ok: res.ok, status: res.status, body, ms: Date.now() - t0, headers: res.headers };
  } finally { clearTimeout(t); }
}
/** Read and verify the signed registry from a file path or URL. */
export async function readRegistry(src = DEFAULT_REGISTRY, { fetchImpl = fetch, pub = corePub() } = {}) {
  const doc = /^https?:/.test(src) ? (await fetchJson(src, {}, { fetchImpl })).body : JSON.parse(fs.readFileSync(src, 'utf8'));
  return verifyRegistryDoc(doc, pub);
}
export function verifyReceiptSig(pkHex, sigHex, msg) {
  try {
    const key = crypto.createPublicKey({ key: { kty: 'OKP', crv: 'Ed25519', x: Buffer.from(pkHex, 'hex').toString('base64url') }, format: 'jwk' });
    return crypto.verify(null, Buffer.from(msg), key, Buffer.from(sigHex, 'hex'));
  } catch (_) { return false; }
}
export const origin = (u) => new URL(u).origin;
