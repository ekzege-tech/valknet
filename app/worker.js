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
// Quantum Legacy relay logic (relay/legacy-core.mjs, inlined by tools/build-app.mjs).
/*__LEGACYCORE__*/
const enc8w = new TextEncoder();
function legacyDeps(env) {
  return {
    verify: (pk, text, sig) => { try { return V.hybridVerify(V.b64uDec(pk), enc8w.encode(text), V.b64uDec(sig)); } catch (_) { return false; } },
    keyId: (pk) => { try { const b = V.b64uDec(pk); return b.length === V.SIGPK_LEN ? V.hexOf(V.sigPkHash(b)) : ''; } catch (_) { return ''; } },
    sha256hex,
    deliver: (mbox, data, exp) => env.RELAY.get(env.RELAY.idFromName('mbox:' + mbox)).post(data, exp),
  };
}

export class Relay extends DurableObject {
  post(data, exp) { return RelayOps.post(this.ctx.storage, data, exp); }
  list(after) { return RelayOps.list(this.ctx.storage, after); }
  has(seq, h) { return RelayOps.has(this.ctx.storage, seq, h); }
  putMeta(meta) { return RelayOps.putMeta(this.ctx.storage, meta); }
  getMeta() { return RelayOps.getMeta(this.ctx.storage); }
  receiptAdd(r) { return RelayOps.receiptAdd(this.ctx.storage, r); }
  receiptList(after, limit) { return RelayOps.receiptList(this.ctx.storage, after, limit); }
  hopKey() { return RelayOps.hopKey(this.ctx.storage); }
  // Quantum Legacy: one instance per owner key id ('legacy:' + h); the alarm sends warnings and, at the deadline, the heirs' ciphertext.
  legacyOp(req, h) { return LegacyOps.op(this.ctx.storage, req, h, legacyDeps(this.env)); }
  async alarm() { await LegacyOps.alarm(this.ctx.storage, legacyDeps(this.env)); }
  // Tester feedback + anonymous per-device milestone counters (no IPs, no keys). Lives in its own DO instance ('feedback').
  async fbAdd(rec) {
    const st = this.ctx.storage, n = Number((await st.get('fbn')) || 0) + 1;
    await st.put({ fbn: n, ['fb:' + String(Date.now()).padStart(14, '0') + ':' + n]: rec });
    return n;
  }
  async evAdd(name, uid) {
    const st = this.ctx.storage, k = 'ev:' + name + ':' + uid; if (await st.get(k)) return false;
    await st.put({ [k]: Date.now(), ['evn:' + name]: Number((await st.get('evn:' + name)) || 0) + 1 }); return true;
  }
  async fbStats(recent) {
    const st = this.ctx.storage, ev = {};
    for (const [k, v] of await st.list({ prefix: 'evn:' })) ev[k.slice(4)] = v;
    const out = { feedback: Number((await st.get('fbn')) || 0), uniqueDevices: ev };
    if (recent) out.recent = [...(await st.list({ prefix: 'fb:', reverse: true, limit: recent })).values()];
    return out;
  }
  async limitTake(dedupe, counters) {
    const st = this.ctx.storage, now = Date.now(), day = Math.floor(now / DAY);
    if (dedupe) { const t = await st.get('dd:' + dedupe); if (t && now - t < 15 * 60 * 1000) return { ok: true, repeat: true }; }
    const put = {};
    for (const c of counters) { const key = 'L:' + day + ':' + c.k, v = Number((await st.get(key)) || 0), nv = v + Number(c.add ?? 1); if (nv > c.max) return { ok: false, error: c.err }; put[key] = nv; }
    if (dedupe) put['dd:' + dedupe] = now;
    await st.put(put);
    const old = await st.list({ prefix: 'L:' + (day - 2) + ':', limit: 50 }); if (old.size) await st.delete([...old.keys()]);
    return { ok: true };
  }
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
  if (p[1] === 'legacy' && p.length === 2) return legacyApi(req, env);
  if (p[1] === 'swap') return swapApi(req, env);
  if (p[1] === 'feepay') return feePayApi(req, env);
  if (p[1] === 'feedback' || p[1] === 'event' || p[1] === 'stats') return feedbackApi(req, env, p[1]);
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
  const { address, blockhash, mode, vault } = await req.json().catch(() => ({})), sponsored = mode === 'sponsored';
  if (!V.isSolAddr(address || '')) return json({ error: 'invalid Solana address' }, 400);
  if (vault != null && (!sponsored || !V.isSolAddr(String(vault)))) return json({ error: 'invalid vault address' }, 400);
  if (!V.isSolAddr(blockhash || '')) return json({ error: 'invalid blockhash' }, 400);
  const ip = req.headers.get('cf-connecting-ip') || 'local', ipHash = await sha16('valknet-faucet:' + ip);
  const lim = await env.RELAY.get(env.RELAY.idFromName('faucet')).faucetTake(address, ipHash, sponsored ? SPONSORED_PER_DAY : FAUCET_PER_DAY, sponsored ? 's' : 'd');
  if (!lim.ok) return json({ error: lim.error }, 429);
  const ixs = sponsored ? V.sponsoredFaucetIxs(address, kp.address, FAUCET_AMOUNT, V.FAUCET_DRIP, vault || address) : faucetIxs(address, kp.address);
  const { message } = V.compileMessage(sponsored ? kp.address : address, ixs, blockhash);
  return json({ blockhash, faucet: kp.address, amount: String(FAUCET_AMOUNT), signature: V.b58enc(kp.sign(message)) });
}
export const faucetIxs = (user, faucetAddr) => [V.IX.createAtaIdempotent(user, V.ataOf(user, V.VALK_MINT), user, V.VALK_MINT),
  V.IX.transferChecked(V.ataOf(faucetAddr, V.VALK_MINT), V.VALK_MINT, V.ataOf(user, V.VALK_MINT), faucetAddr, FAUCET_AMOUNT, 9)];

// ── Test-token claims + devnet swap (atomic, relay is fee payer and co-signs only a message it rebuilt itself) ──
const ipOf = async (req) => sha16('valknet-swap:' + (req.headers.get('cf-connecting-ip') || 'local'));
const dayLimit = (k, max, err, add = 1) => ({ k, max, err, add });
async function swapApi(req, env) {
  const kp = faucetKp(env), L = V.SWAP_CONFIG.limits, net = V.swapNet();
  if (req.method === 'GET') return json({ address: kp.address, valkMint: V.VALK_MINT, cluster: net.cluster, provider: net.provider, label: V.SWAP_CONFIG.label, limits: L,
    tokens: Object.fromEntries(Object.entries(net.tokens).map(([s, t]) => [s, { mint: t.mint, decimals: t.decimals, name: t.name, rate: String(t.rate), claim: t.claim }])) });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  let r; try { r = V.parseSwapRequest(await req.json().catch(() => ({}))); } catch (e) { return json({ error: String(e.message) }, 400); }
  const ip = await ipOf(req), { message } = V.swapRequestMessage(r, kp.address), dedupe = await sha16(V.b58enc(message));
  const c = [dayLimit('ip:' + ip, L.ipOpsDay, 'swap/claim limit reached for your network today')];
  if (r.action === 'claim') c.push(dayLimit('cl:' + r.symbol + ':' + r.address, L.claimPerAddressDay, 'this address already claimed free ' + r.symbol + ' today'), dayLimit('cln', L.claimsDay, 'daily test-token budget exhausted, try tomorrow'));
  else c.push(dayLimit('sw:' + r.address, L.perAddressSwapsDay, 'daily swap limit reached for this address'), dayLimit('swv:' + r.address, L.perAddressValkDay * 1e9, 'daily VALK limit reached for this address', Number(r.out)), dayLimit('swtot', L.dailyValkBudget * 1e9, 'daily VALK swap budget exhausted, try tomorrow', Number(r.out)));
  const lim = await env.RELAY.get(env.RELAY.idFromName('faucet')).limitTake(dedupe, c);
  if (!lim.ok) return json({ error: lim.error }, 429);
  return json({ blockhash: r.blockhash, faucet: kp.address, amount: String(r.out ?? ''), signature: V.b58enc(kp.sign(message)) });
}

// ── Pay network fees in VALK: the relay is fee payer; it co-signs only a message that passes V.verifyFeePayerMessage (see app/core.js) ──
async function feePayApi(req, env) {
  const kp = faucetKp(env), F = V.SWAP_CONFIG.fee;
  if (req.method === 'GET') return json({ address: kp.address, treasury: V.faucetValkAta(kp.address), mint: V.VALK_MINT, fee: String(F.valk), feeNewAccount: String(F.valkWithNewAccount) });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const body = await req.json().catch(() => ({})); if (typeof body.message !== 'string' || body.message.length > 2000) return json({ error: 'bad message' }, 400);
  let msg, v; try { msg = b64(body.message); v = V.verifyFeePayerMessage(msg, kp.address); } catch (e) { return json({ error: 'rejected: ' + String(e.message) }, 400); }
  const ip = await ipOf(req), dedupe = await sha16(body.message);
  const c = [dayLimit('fip:' + ip, V.SWAP_CONFIG.limits.ipOpsDay * 3, 'fee-relay limit reached for your network today'), dayLimit('fa:' + v.user, F.perAddressDay, 'daily fee-relay limit reached for this address'), dayLimit('ft', F.dailyTotal, 'daily fee-relay budget exhausted, try tomorrow')];
  if (v.creates) c.push(dayLimit('fn', F.dailyNewAccounts, 'daily new-account budget exhausted, try tomorrow'));
  const lim = await env.RELAY.get(env.RELAY.idFromName('faucet')).limitTake(dedupe, c);
  if (!lim.ok) return json({ error: lim.error }, 429);
  return json({ faucet: kp.address, fee: String(v.fee), signature: V.b58enc(kp.sign(msg)) });
}

// ── Tester feedback + milestone counters. GET /api/stats = public counts; with header x-stats-key = STATS_KEY it also returns the latest feedback.
// Optional Telegram ping to the owner when the TG_BOT_TOKEN and TG_CHAT_ID secrets are set (otherwise feedback is only stored).
const EVENTS = new Set(['open', 'got_tokens', 'message_sent', 'stealth_payment', 'vault_used', 'claimed']);
const clip = (x, n) => String(x ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, n);
async function feedbackApi(req, env, kind) {
  const box = env.RELAY.get(env.RELAY.idFromName('feedback'));
  if (kind === 'stats') {
    if (req.method !== 'GET') return json({ error: 'method' }, 405);
    const k = req.headers.get('x-stats-key') || '', ok = !!env.STATS_KEY && k.length === env.STATS_KEY.length && [...k].reduce((a, c, i) => a | (c.charCodeAt(0) ^ env.STATS_KEY.charCodeAt(i)), 0) === 0;
    return json(await box.fbStats(ok ? 30 : 0));
  }
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const b = await req.json().catch(() => ({})), uid = clip(b.uid, 24);
  if (!/^[a-f0-9]{24}$/.test(uid)) return json({ error: 'bad id' }, 400);
  const ip = await sha16('valknet-fb:' + (req.headers.get('cf-connecting-ip') || 'local'));
  if (kind === 'event') {
    if (!EVENTS.has(b.name)) return json({ error: 'bad event' }, 400);
    const lim = await box.limitTake(null, [dayLimit('eip:' + ip, 60, 'too many events')]); if (!lim.ok) return json({ error: lim.error }, 429);
    return json({ ok: true, first: await box.evAdd(b.name, uid) });
  }
  const rec = { ts: new Date().toISOString(), uid: uid.slice(0, 6), worked: clip(b.worked, 1000), broke: clip(b.broke, 1000), contact: clip(b.contact, 120), ua: clip(b.ua, 160), view: clip(b.view, 20) };
  if (!rec.worked && !rec.broke) return json({ error: 'empty feedback' }, 400);
  const lim = await box.limitTake(null, [dayLimit('fip:' + ip, 8, 'too many messages today, thank you!'), dayLimit('ftot', 300, 'feedback box is full today, try tomorrow')]);
  if (!lim.ok) return json({ error: lim.error }, 429);
  const n = await box.fbAdd(rec);
  if (env.TG_BOT_TOKEN && env.TG_CHAT_ID) {
    const text = `ValkNet tester feedback #${n}\nWorked: ${rec.worked || '-'}\nBroke: ${rec.broke || '-'}\nContact: ${rec.contact || '-'}\n${rec.ua}`.slice(0, 3500);
    try { await fetch('https://api.telegram.org/bot' + env.TG_BOT_TOKEN + '/sendMessage', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat_id: env.TG_CHAT_ID, text }) }); } catch (_) {}
  }
  return json({ ok: true, n });
}

// ── Quantum Legacy API: POST /api/legacy with a signed owner request (see app/core.js legacyReq). Ciphertext only. ──
async function legacyApi(req, env) {
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const text = await req.text(); if (text.length > LEGACY_MAX_BODY) return json({ error: 'legacy package too large' }, 413);
  let j; try { j = JSON.parse(text); } catch (_) { return json({ error: 'bad json' }, 400); }
  if (!j || typeof j !== 'object') return json({ error: 'bad request' }, 400);
  const ip = await sha16('valknet-legacy:' + (req.headers.get('cf-connecting-ip') || 'local'));
  const lim = await env.RELAY.get(env.RELAY.idFromName('faucet')).limitTake(null, [dayLimit('lg:' + ip, 200, 'too many legacy requests from your network today')]);
  if (!lim.ok) return json({ error: lim.error }, 429);
  const h = j.op === 'set' ? legacyDeps(env).keyId(String(j.pk || '')) : String(j.h || '');
  if (!/^[0-9a-f]{64}$/.test(h)) return json({ error: 'bad key id' }, 400);
  const r = await env.RELAY.get(env.RELAY.idFromName('legacy:' + h)).legacyOp(j, h), st = r.status || 200; delete r.status;
  return json(r, st);
}

const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.pathname.startsWith('/api/')) { try { return await api(req, env, u); } catch (e) { return json({ error: String(e && e.message || e) }, 500); } }
    const path = u.pathname === '/' ? '/index.html' : u.pathname, a = ASSETS[path];
    if (!a || (req.method !== 'GET' && req.method !== 'HEAD')) return new Response('Not found', { status: 404, headers: SEC });
    const h = { 'content-type': a.type, 'cache-control': a.cache || 'public, max-age=60', ...SEC, ...(path === '/relays.json' ? CORS : {}), ...(a.type.startsWith('text/html') ? { 'content-security-policy': "frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'none'", 'x-frame-options': 'DENY' } : {}) };
    return new Response(req.method === 'HEAD' ? null : (a.b64 ? b64(a.body) : a.body), { headers: h });
  },
};
