// ValkNet App Worker: serves the PWA shell and a ciphertext-only relay (Durable Object per mailbox).
// The relay never sees keys or plaintext: it stores opaque rune packets under a 128-bit mailbox id for at most 14 days.
// tools/build-app.mjs replaces the ASSETS placeholder with the built static files.
import { DurableObject } from 'cloudflare:workers';

const ASSETS = /*__ASSETS__*/ {};
// app/core.js (same code as the browser) — used by the VALK test faucet to build byte-identical transactions
(function () { /*__CORE__*/ })();
const V = globalThis.VALK;
const FAUCET_AMOUNT = 100_000_000_000n, FAUCET_PER_DAY = 500, SPONSORED_PER_DAY = 25, IP_PER_DAY = 6, DAY = 24 * 3600 * 1000;
const TTL_MS = 14 * 24 * 3600 * 1000, MAX_ITEMS = 200, MAX_BYTES = 64 * 1024, MAX_META = 16 * 1024;
const HEX32 = /^[0-9a-f]{32}$/;
const SEC = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'permissions-policy': 'camera=(self), microphone=(), geolocation=()' };
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'content-type' };
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...SEC, ...CORS } });

export class Relay extends DurableObject {
  expired(it, now) { return (it.exp && now > it.exp) || (now - it.ts > TTL_MS); }
  async post(data, exp) {
    const now = Date.now(), seq = ((await this.ctx.storage.get('seq')) || 0) + 1;
    const item = { seq, ts: now, data };
    const e = Number(exp);
    if (Number.isFinite(e) && e > now) item.exp = Math.min(Math.floor(e), now + TTL_MS);
    await this.ctx.storage.put({ seq, ['m:' + String(seq).padStart(10, '0')]: item });
    const all = await this.ctx.storage.list({ prefix: 'm:' }), keys = [...all.keys()], drop = [];
    keys.forEach((k, i) => { if (keys.length - i > MAX_ITEMS || this.expired(all.get(k), now)) drop.push(k); });
    if (drop.length) await this.ctx.storage.delete(drop);
    return { seq, ts: now, exp: item.exp || null };
  }
  async list(after) {
    const now = Date.now(), items = [], drop = [];
    const all = await this.ctx.storage.list({ prefix: 'm:', start: 'm:' + String(after + 1).padStart(10, '0'), limit: 100 });
    for (const [k, v] of all) {
      if (this.expired(v, now)) drop.push(k);
      else items.push(v);
    }
    if (drop.length) await this.ctx.storage.delete(drop);
    return { items, last: (await this.ctx.storage.get('seq')) || 0 };
  }
  async faucetTake(addr, ipHash, cap = FAUCET_PER_DAY, kind = 'd') {
    const now = Date.now(), a = await this.ctx.storage.get('a:' + addr), i = (await this.ctx.storage.get('i:' + ipHash)) || [];
    if (a && now - a < DAY) return { ok: false, error: 'this address already received test VALK in the last 24 h' };
    const recent = i.filter((t) => now - t < DAY); if (recent.length >= IP_PER_DAY) return { ok: false, error: 'faucet limit reached for your network today' };
    const day = Math.floor(now / DAY), cnt = (await this.ctx.storage.get(kind + ':' + day)) || 0; if (cnt >= cap) return { ok: false, error: 'daily faucet budget exhausted, try tomorrow' };
    await this.ctx.storage.put({ ['a:' + addr]: now, ['i:' + ipHash]: [...recent, now], [kind + ':' + day]: cnt + 1 });
    return { ok: true };
  }
  async putMeta(meta) { const old = await this.ctx.storage.get('meta'); if (!old) await this.ctx.storage.put('meta', meta); return true; }
  async getMeta() { return (await this.ctx.storage.get('meta')) || null; }
}

async function sha16(text) { const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))); return [...h.subarray(0, 16)].map((b) => b.toString(16).padStart(2, '0')).join(''); }

async function api(req, env, u) {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  const p = u.pathname.split('/').filter(Boolean); // ['api', ...]
  if (p[1] === 'health') return json({ ok: true, service: 'valknet-relay', network: 'solana-devnet', stores: 'ciphertext only' });
  if (p[1] === 'mbox' && HEX32.test(p[2] || '') && p.length === 3) {
    const stub = env.RELAY.get(env.RELAY.idFromName('mbox:' + p[2]));
    if (req.method === 'GET') { const after = Math.max(0, parseInt(u.searchParams.get('after') || '0', 10) || 0); return json(await stub.list(after)); }
    if (req.method === 'POST') {
      const ctype = (req.headers.get('content-type') || '').toLowerCase();
      let data, exp;
      if (ctype.includes('application/json')) {
        const j = await req.json().catch(() => ({}));
        data = String(j.data || '').replace(/\s+/g, '');
        exp = j.exp;
      } else data = (await req.text()).replace(/\s+/g, '');
      if (!data || data.length > MAX_BYTES) return json({ error: 'empty or too large' }, 413);
      if (!data.startsWith('ᛩᚹᚨᛚᚲ') && !data.startsWith('ᚹᚨᛚᚲ')) return json({ error: 'only ValkNet rune packets are accepted' }, 400);
      return json(await stub.post(data, exp));
    }
  }
  if (p[1] === 'faucet') return faucet(req, env, p);
  if (p[1] === 'dir') {
    if (req.method === 'POST' && p.length === 2) {
      const meta = (await req.text()).replace(/\s+/g, '');
      if (!meta.startsWith('valk-stealth-pq:') || meta.length > MAX_META) return json({ error: 'expected a valk-stealth-pq: contact' }, 400);
      const id = await sha16(meta); await env.RELAY.get(env.RELAY.idFromName('dir:' + id)).putMeta(meta);
      return json({ id });
    }
    if (req.method === 'GET' && HEX32.test(p[2] || '')) {
      const meta = await env.RELAY.get(env.RELAY.idFromName('dir:' + p[2])).getMeta();
      return meta ? json({ id: p[2], meta }) : json({ error: 'not found' }, 404);
    }
  }
  return json({ error: 'not found' }, 404);
}

// ── VALK test faucet (devnet): the user's wallet pays fee + ATA rent; the faucet only co-signs the token transfer ──
function faucetKp(env) { if (!env.FAUCET_SEED) throw new Error('faucet not configured'); return V.edKeypair(V.b58dec(env.FAUCET_SEED)); }
// Solana's public devnet RPC refuses Cloudflare Worker egress (HTTP 403), so the app passes a recent blockhash and checks balances itself;
// the Worker only rate-limits and co-signs. A stale/fake blockhash just yields an invalid transaction.
async function faucet(req, env, p) {
  const kp = faucetKp(env);
  if (req.method === 'GET') return json({ address: kp.address, mint: V.VALK_MINT, amount: String(FAUCET_AMOUNT), drip: String(V.FAUCET_DRIP) });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const { address, blockhash, mode } = await req.json().catch(() => ({})), sponsored = mode === 'sponsored';
  if (!V.isSolAddr(address || '')) return json({ error: 'invalid Solana address' }, 400);
  if (!V.isSolAddr(blockhash || '')) return json({ error: 'invalid blockhash' }, 400);
  const ip = req.headers.get('cf-connecting-ip') || 'local', ipHash = await sha16('valknet-faucet:' + ip);
  const lim = await env.RELAY.get(env.RELAY.idFromName('faucet')).faucetTake(address, ipHash, sponsored ? SPONSORED_PER_DAY : FAUCET_PER_DAY, sponsored ? 's' : 'd');
  if (!lim.ok) return json({ error: lim.error }, 429);
  const ixs = sponsored ? V.sponsoredFaucetIxs(address, kp.address, FAUCET_AMOUNT, V.FAUCET_DRIP) : faucetIxs(address, kp.address);
  const { message } = V.compileMessage(sponsored ? kp.address : address, ixs, blockhash);
  return json({ blockhash, faucet: kp.address, amount: String(FAUCET_AMOUNT), signature: V.b58enc(kp.sign(message)) });
}
export const faucetIxs = (user, faucetAddr) => [V.IX.createAtaIdempotent(user, V.ataOf(user, V.VALK_MINT), user, V.VALK_MINT),
  V.IX.transferChecked(V.ataOf(faucetAddr, V.VALK_MINT), V.VALK_MINT, V.ataOf(user, V.VALK_MINT), faucetAddr, FAUCET_AMOUNT, 9)];

const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.pathname.startsWith('/api/')) { try { return await api(req, env, u); } catch (e) { return json({ error: String(e && e.message || e) }, 500); } }
    const path = u.pathname === '/' ? '/index.html' : u.pathname, a = ASSETS[path];
    if (!a || (req.method !== 'GET' && req.method !== 'HEAD')) return new Response('Not found', { status: 404, headers: SEC });
    const h = { 'content-type': a.type, 'cache-control': a.cache || 'public, max-age=60', ...SEC };
    return new Response(req.method === 'HEAD' ? null : (a.b64 ? b64(a.body) : a.body), { headers: h });
  },
};
