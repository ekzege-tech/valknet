// ValkNet relay core — shared by the official app Worker, the self-hostable Cloudflare Worker template and the Node/Docker relay.
// A relay stores only opaque ciphertext rune packets under 128-bit mailbox ids. It never holds keys and cannot read messages.
// Storage interface (Cloudflare Durable Object storage compatible): get(k), put(k, v) | put({k: v}), delete(k | [k]), list({prefix, start, limit}) → Map.
// No imports: this file must run unchanged in Cloudflare Workers, Node ≥ 20 and the browser test harness.

export const RELAY_VERSION = '1.1.0';
export const HOP_INFO = 'valknet/hop/v1', HOP_MAX = 96 * 1024;
export const RELAY_TTL_MS = 14 * 24 * 3600 * 1000, RELAY_MAX_ITEMS = 200, RELAY_MAX_BYTES = 64 * 1024, RELAY_MAX_META = 16 * 1024;
export const EPOCH_MS = 24 * 3600 * 1000, RECEIPTS_PER_EPOCH = 50_000, RECEIPTS_PER_POST = 100;
export const HEX32 = /^[0-9a-f]{32}$/, HEX64 = /^[0-9a-f]{64}$/, HEX128 = /^[0-9a-f]{128}$/;
export const SOL_ADDR = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
/** Hop targets must be public relays: refuse loopback, private, link-local and internal names (SSRF guard for self-hosted relays). Only enforced when this relay itself is served over https. */
export function isInternalHost(h) {
  h = String(h || '').toLowerCase().replace(/^\[|\]$/g, '');
  if (!h || h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local') || h.endsWith('.internal') || h.endsWith('.lan') || !h.includes('.') && !h.includes(':')) return true;
  const m = h.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (m) { const [a, b] = [Number(m[1]), Number(m[2])]; return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224; }
  if (h.includes(':')) return h === '::' || h === '::1' || h.startsWith('fc') || h.startsWith('fd') || h.startsWith('fe80') || h.startsWith('::ffff:');
  return false;
}
export const SEC = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'permissions-policy': 'camera=(self), microphone=(), geolocation=()' };
export const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'content-type' };
export const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...SEC, ...CORS } });
export const epochOf = (t = Date.now()) => Math.floor(t / EPOCH_MS);
export const receiptMessage = (relay, epoch, h) => `valknet-receipt/v1|${relay}|${epoch}|${h}`;

const pad = (n) => String(n).padStart(10, '0');
const b64e = (u) => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64d = (s) => { s = String(s).replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); };
const B64U = /^[A-Za-z0-9_-]+$/;
// ── Two-hop routing ("hop" layer). The client encrypts {op, mbox, …} to the EXIT relay's X25519 key and hands it to an ENTRY
// relay, which only sees "forward this blob to <exit>". The exit relay sees the mailbox but only the entry relay's address,
// never the client's. Hop layer: X25519 + HKDF-SHA256 + AES-256-GCM (message contents inside are already hybrid-PQ sealed).
async function hopKeys(pkB64, skB64) {
  const sk = await crypto.subtle.importKey('pkcs8', b64d(skB64), { name: 'X25519' }, false, ['deriveBits']);
  return { pk: b64d(pkB64), sk };
}
async function hopAesKey(shared, eph, pk) {
  const ikm = await crypto.subtle.importKey('raw', shared, 'HKDF', false, ['deriveKey']);
  const salt = new Uint8Array(64); salt.set(eph, 0); salt.set(pk, 32);
  return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt, info: new TextEncoder().encode(HOP_INFO) }, ikm, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
const hexOfBytes = (u) => [...u].map((b) => b.toString(16).padStart(2, '0')).join('');
const bytesOfHex = (h) => Uint8Array.from(h.match(/../g).map((x) => parseInt(x, 16)));
export async function sha256hex(text) { return hexOfBytes(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))); }
async function edVerifyWeb(pkHex, sigHex, msg) {
  try {
    const key = await crypto.subtle.importKey('raw', bytesOfHex(pkHex), { name: 'Ed25519' }, false, ['verify']);
    return await crypto.subtle.verify({ name: 'Ed25519' }, key, bytesOfHex(sigHex), new TextEncoder().encode(msg));
  } catch (_) { return false; }
}

/** Per-name storage operations (one Durable Object or one local store per mailbox / directory entry / receipt epoch). */
export const RelayOps = {
  expired(it, now) { return (it.exp && now > it.exp) || (now - it.ts > RELAY_TTL_MS); },
  async post(st, data, exp) {
    const now = Date.now(), seq = ((await st.get('seq')) || 0) + 1;
    const item = { seq, ts: now, data, h: await sha256hex(data) };
    const e = Number(exp);
    if (Number.isFinite(e) && e > now) item.exp = Math.min(Math.floor(e), now + RELAY_TTL_MS);
    await st.put({ seq, ['m:' + pad(seq)]: item });
    const all = await st.list({ prefix: 'm:' }), keys = [...all.keys()], drop = [];
    keys.forEach((k, i) => { if (keys.length - i > RELAY_MAX_ITEMS || RelayOps.expired(all.get(k), now)) drop.push(k); });
    if (drop.length) await st.delete(drop);
    return { seq, ts: now, exp: item.exp || null, h: item.h };
  },
  async list(st, after) {
    const now = Date.now(), items = [], drop = [];
    const all = await st.list({ prefix: 'm:', start: 'm:' + pad(after + 1), limit: 100 });
    for (const [k, v] of all) { if (RelayOps.expired(v, now)) drop.push(k); else items.push(v); }
    if (drop.length) await st.delete(drop);
    return { items, last: (await st.get('seq')) || 0 };
  },
  /** Does this mailbox hold (or has it just served) item `seq` with ciphertext hash `h`? Used to accept delivery receipts. */
  async has(st, seq, h) {
    const it = await st.get('m:' + pad(seq)); if (!it || RelayOps.expired(it, Date.now())) return false;
    return (it.h || await sha256hex(it.data)) === h;
  },
  async putMeta(st, meta) { const old = await st.get('meta'); if (!old) await st.put('meta', meta); return true; },
  async getMeta(st) { return (await st.get('meta')) || null; },
  async receiptAdd(st, r) {
    const key = 'r:' + r.h; if (await st.get(key)) return 'duplicate';
    const n = (await st.get('rc')) || 0; if (n >= RECEIPTS_PER_EPOCH) return 'full';
    await st.put({ rc: n + 1, [key]: { h: r.h, pk: r.pk, sig: r.sig, ts: Date.now() } });
    return 'ok';
  },
  /** This relay's long-term X25519 hop key (generated on first use, kept in its own storage; never leaves the relay). */
  async hopKey(st) {
    let k = await st.get('hopkey');
    if (!k) {
      const kp = await crypto.subtle.generateKey({ name: 'X25519' }, true, ['deriveBits']);
      k = { pk: b64e(new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey))), sk: b64e(new Uint8Array(await crypto.subtle.exportKey('pkcs8', kp.privateKey))), ts: Date.now() };
      await st.put('hopkey', k);
    }
    return k;
  },
  async receiptList(st, after, limit = 1000) {
    const all = await st.list({ prefix: 'r:', start: after ? 'r:' + after + '\u0000' : 'r:', limit });
    const items = [...all.values()];
    return { items, next: items.length === limit ? items[items.length - 1].h : null, total: (await st.get('rc')) || 0 };
  },
};
/** Methods a Durable Object class (or a local stub) must expose; each delegates to RelayOps with its own storage. */
export const RELAY_METHODS = ['post', 'list', 'has', 'putMeta', 'getMeta', 'receiptAdd', 'receiptList', 'hopKey'];
export function bindRelayMethods(target, storageOf) {
  for (const m of RELAY_METHODS) target[m] = function (...a) { return RelayOps[m](storageOf(this), ...a); };
  return target;
}

export function relayInfo(env, origin) {
  const reward = String(env.REWARD_ADDRESS || '').trim();
  return {
    service: 'valknet-relay', version: RELAY_VERSION, network: 'solana-devnet', stores: 'ciphertext only', relay: origin,
    name: String(env.RELAY_NAME || '').slice(0, 64) || null, operator: String(env.OPERATOR_CONTACT || '').slice(0, 120) || null,
    reward: SOL_ADDR.test(reward) ? reward : null, ttlDays: RELAY_TTL_MS / 86_400_000, epochMs: EPOCH_MS, epoch: epochOf(), receipts: true, hops: true,
    source: 'https://github.com/ekzege-tech/valknet',
  };
}

/** Relay HTTP API. `stub(name)` returns an object with RELAY_METHODS (Durable Object stub or local store).
 *  Returns a Response, or null when the route is not a relay route (the caller may serve other things, e.g. a faucet). */
export async function relayApi(req, env, u, stub) {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  const p = u.pathname.split('/').filter(Boolean); if (p[0] !== 'api') return null;
  const origin = u.origin;
  if (p[1] === 'health' && p.length === 2) return json({ ok: true, service: 'valknet-relay', version: RELAY_VERSION, network: 'solana-devnet', stores: 'ciphertext only', receipts: true, epoch: epochOf() });
  if (p[1] === 'info' && p.length === 2) return json(relayInfo(env, origin));
  if (p[1] === 'hop-key' && p.length === 2 && req.method === 'GET') { const k = await stub('hopkey').hopKey(); return json({ v: 1, pk: k.pk, relay: origin }); }
  // ENTRY: forward an opaque hop blob to another relay's /api/hop-in. Nothing about the caller is passed on.
  if (p[1] === 'hop' && p.length === 2 && req.method === 'POST') {
    const j = await req.json().catch(() => null);
    if (!j || typeof j.to !== 'string' || !B64U.test(j.eph || '') || !B64U.test(j.iv || '') || !B64U.test(j.ct || '') || j.ct.length > HOP_MAX) return json({ error: 'bad hop packet' }, 400);
    let to; try { to = new URL(j.to); } catch (_) { return json({ error: 'bad hop target' }, 400); }
    if (to.protocol !== 'https:' && !(to.protocol === 'http:' && u.protocol === 'http:')) return json({ error: 'hop target must be https' }, 400); // http only between local/test relays
    if (to.origin === origin) return json({ error: 'hop target must be another relay' }, 400);
    if (u.protocol === 'https:' && isInternalHost(to.hostname)) return json({ error: 'hop target must be a public relay' }, 400);
    let r; try { r = await fetch(to.origin + '/api/hop-in', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ eph: j.eph, iv: j.iv, ct: j.ct }), redirect: 'manual' }); }
    catch (e) { return json({ error: 'exit relay unreachable' }, 502); }
    const body = await r.text(); return new Response(body.slice(0, HOP_MAX * 2), { status: r.status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...SEC, ...CORS } });
  }
  // EXIT: decrypt, run the mailbox operation, answer encrypted under the same key (the entry relay sees only ciphertext).
  if (p[1] === 'hop-in' && p.length === 2 && req.method === 'POST') {
    const j = await req.json().catch(() => null);
    if (!j || !B64U.test(j.eph || '') || !B64U.test(j.iv || '') || !B64U.test(j.ct || '') || j.ct.length > HOP_MAX) return json({ error: 'bad hop packet' }, 400);
    const hk = await stub('hopkey').hopKey(), keys = await hopKeys(hk.pk, hk.sk), eph = b64d(j.eph);
    let aes, msg;
    try {
      const epk = await crypto.subtle.importKey('raw', eph, { name: 'X25519' }, false, []);
      const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'X25519', public: epk }, keys.sk, 256));
      aes = await hopAesKey(shared, eph, keys.pk);
      msg = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(j.iv) }, aes, b64d(j.ct))));
    } catch (_) { return json({ error: 'hop decrypt failed' }, 400); }
    let out;
    if (!msg || !HEX32.test(msg.mbox || '')) out = { error: 'bad mailbox' };
    else if (msg.op === 'post') {
      const data = String(msg.data || '').replace(/\s+/g, '');
      if (!data || data.length > RELAY_MAX_BYTES) out = { error: 'empty or too large' };
      else if (!data.startsWith('ᛩᚹᚨᛚᚲ') && !data.startsWith('ᚹᚨᛚᚲ')) out = { error: 'only ValkNet rune packets are accepted' };
      else out = await stub('mbox:' + msg.mbox).post(data, msg.exp);
    } else if (msg.op === 'list') out = await stub('mbox:' + msg.mbox).list(Math.max(0, parseInt(msg.after || 0, 10) || 0));
    else out = { error: 'unknown op' };
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aes, new TextEncoder().encode(JSON.stringify(out))));
    return json({ iv: b64e(iv), ct: b64e(ct) });
  }
  if (p[1] === 'mbox' && HEX32.test(p[2] || '') && p.length === 3) {
    const s = stub('mbox:' + p[2]);
    if (req.method === 'GET') { const after = Math.max(0, parseInt(u.searchParams.get('after') || '0', 10) || 0); return json(await s.list(after)); }
    if (req.method === 'POST') {
      const ctype = (req.headers.get('content-type') || '').toLowerCase();
      let data, exp;
      if (ctype.includes('application/json')) { const j = await req.json().catch(() => ({})); data = String(j.data || '').replace(/\s+/g, ''); exp = j.exp; }
      else data = (await req.text()).replace(/\s+/g, '');
      if (!data || data.length > RELAY_MAX_BYTES) return json({ error: 'empty or too large' }, 413);
      if (!data.startsWith('ᛩᚹᚨᛚᚲ') && !data.startsWith('ᚹᚨᛚᚲ')) return json({ error: 'only ValkNet rune packets are accepted' }, 400);
      return json(await s.post(data, exp));
    }
  }
  if (p[1] === 'dir') {
    if (req.method === 'POST' && p.length === 2) {
      const meta = (await req.text()).replace(/\s+/g, '');
      if (!meta.startsWith('valk-stealth-pq:') || meta.length > RELAY_MAX_META) return json({ error: 'expected a valk-stealth-pq: contact' }, 400);
      const id = (await sha256hex(meta)).slice(0, 32); await stub('dir:' + id).putMeta(meta);
      return json({ id });
    }
    if (req.method === 'GET' && HEX32.test(p[2] || '') && p.length === 3) {
      const meta = await stub('dir:' + p[2]).getMeta();
      return meta ? json({ id: p[2], meta }) : json({ error: 'not found' }, 404);
    }
  }
  // Delivery receipts: the recipient signs "this relay served me ciphertext h in epoch e" with a per-epoch key derived from its secret.
  // The relay checks the signature, that the receipt names this relay and the current/previous epoch, and that it holds item (mbox, seq) with hash h.
  // Only {h, pk, sig, ts} is published — no mailbox id.
  if (p[1] === 'receipt' && p.length === 2 && req.method === 'POST') {
    const j = await req.json().catch(() => null), list = j && Array.isArray(j.receipts) ? j.receipts.slice(0, RECEIPTS_PER_POST) : null;
    if (!list) return json({ error: 'expected {receipts: [...]}' }, 400);
    const now = epochOf(), out = { accepted: 0, duplicate: 0, rejected: 0, errors: [] };
    for (const r of list) {
      const bad = (why) => { out.rejected++; if (out.errors.length < 5) out.errors.push(why); };
      if (!r || r.relay !== origin) { bad('wrong relay'); continue; }
      if (!(r.epoch === now || r.epoch === now - 1)) { bad('stale epoch'); continue; }
      if (!HEX32.test(r.mbox || '') || !(Number.isInteger(r.seq) && r.seq > 0) || !HEX64.test(r.h || '') || !HEX64.test(r.pk || '') || !HEX128.test(r.sig || '')) { bad('malformed'); continue; }
      if (!(await edVerifyWeb(r.pk, r.sig, receiptMessage(r.relay, r.epoch, r.h)))) { bad('bad signature'); continue; }
      if (!(await stub('mbox:' + r.mbox).has(r.seq, r.h))) { bad('unknown item'); continue; }
      const res = await stub('receipts:' + r.epoch).receiptAdd({ h: r.h, pk: r.pk, sig: r.sig });
      if (res === 'ok') out.accepted++; else if (res === 'duplicate') out.duplicate++; else bad('epoch full');
    }
    return json(out);
  }
  if (p[1] === 'receipts' && p.length === 2 && req.method === 'GET') {
    const epoch = parseInt(u.searchParams.get('epoch') ?? String(epochOf()), 10);
    if (!Number.isInteger(epoch) || epoch < 0) return json({ error: 'epoch' }, 400);
    const after = u.searchParams.get('after'); if (after && !HEX64.test(after)) return json({ error: 'after' }, 400);
    const r = await stub('receipts:' + epoch).receiptList(after || '');
    return json({ relay: origin, epoch, ...r });
  }
  return null;
}
