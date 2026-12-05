// ValkNet App Worker: serves the PWA shell and a ciphertext-only relay (Durable Object per mailbox).
// The relay never sees keys or plaintext: it stores opaque rune packets under a 128-bit mailbox id for at most 14 days.
// tools/build-app.mjs replaces the ASSETS placeholder with the built static files.
import { DurableObject } from 'cloudflare:workers';

const ASSETS = /*__ASSETS__*/ {};
// app/core.js (same code as the browser) — used by the VALK test faucet to build byte-identical transactions
(function () { /*__CORE__*/ })();
const V = globalThis.VALK;
const FAUCET_AMOUNT = 100_000_000_000n, FAUCET_PER_DAY = 500, SPONSORED_PER_DAY = 25, IP_PER_DAY = 6, DAY = 24 * 3600 * 1000;
// Shared relay core (relay/relay-core.mjs, inlined by tools/build-app.mjs) — same code as the self-hostable relay.
/*__RELAYCORE__*/

export class Relay extends DurableObject {
  post(data, exp) { return RelayOps.post(this.ctx.storage, data, exp); }
  list(after) { return RelayOps.list(this.ctx.storage, after); }
  has(seq, h) { return RelayOps.has(this.ctx.storage, seq, h); }
  putMeta(meta) { return RelayOps.putMeta(this.ctx.storage, meta); }
  getMeta() { return RelayOps.getMeta(this.ctx.storage); }
  receiptAdd(r) { return RelayOps.receiptAdd(this.ctx.storage, r); }
  receiptList(after, limit) { return RelayOps.receiptList(this.ctx.storage, after, limit); }
  async faucetTake(addr, ipHash, cap = FAUCET_PER_DAY, kind = 'd') {
    const now = Date.now(), a = await this.ctx.storage.get('a:' + addr), i = (await this.ctx.storage.get('i:' + ipHash)) || [];
    if (a && now - a < DAY) return { ok: false, error: 'this address already received test VALK in the last 24 h' };
    const recent = i.filter((t) => now - t < DAY); if (recent.length >= IP_PER_DAY) return { ok: false, error: 'faucet limit reached for your network today' };
    const day = Math.floor(now / DAY), cnt = (await this.ctx.storage.get(kind + ':' + day)) || 0; if (cnt >= cap) return { ok: false, error: 'daily faucet budget exhausted, try tomorrow' };
    await this.ctx.storage.put({ ['a:' + addr]: now, ['i:' + ipHash]: [...recent, now], [kind + ':' + day]: cnt + 1 });
    return { ok: true };
  }
}

async function sha16(text) { return (await sha256hex(text)).slice(0, 32); }

async function api(req, env, u) {
  const stub = (name) => env.RELAY.get(env.RELAY.idFromName(name));
  const r = await relayApi(req, env, u, stub); if (r) return r;
  const p = u.pathname.split('/').filter(Boolean);
  if (p[1] === 'faucet') return faucet(req, env, p);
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
    const h = { 'content-type': a.type, 'cache-control': a.cache || 'public, max-age=60', ...SEC, ...(path === '/relays.json' ? CORS : {}) };
    return new Response(req.method === 'HEAD' ? null : (a.b64 ? b64(a.body) : a.body), { headers: h });
  },
};
