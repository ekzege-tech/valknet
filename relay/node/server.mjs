#!/usr/bin/env node
// Self-hostable ValkNet relay for Node ≥ 20 (no dependencies). Same API and code as the Cloudflare relay.
//   PORT=8790 REWARD_ADDRESS=<solana address> RELAY_NAME="My relay" node relay/node/server.mjs
// Env: PORT (8790), HOST (0.0.0.0), DATA_DIR (./relay-data), PUBLIC_URL (https://relay.example.org — the URL clients use; needed behind a proxy),
//      RELAY_NAME, REWARD_ADDRESS, OPERATOR_CONTACT. Stores only opaque ciphertext (JSON file in DATA_DIR), never keys or plaintext.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { RelayOps, RELAY_METHODS, relayApi, relayInfo, json, SEC } from '../relay-core.mjs';

/** Durable-Object-like storage: a Map per name, persisted as one JSON file. */
export class FileStore {
  constructor(file) {
    this.file = file; this.names = new Map(); this.timer = null;
    if (file && fs.existsSync(file)) { const j = JSON.parse(fs.readFileSync(file, 'utf8')); for (const [n, kv] of Object.entries(j)) this.names.set(n, new Map(Object.entries(kv))); }
  }
  storage(name) {
    if (!this.names.has(name)) this.names.set(name, new Map());
    const m = this.names.get(name), self = this, clone = (v) => (v === undefined ? v : structuredClone(v));
    return {
      async get(k) { return clone(m.get(k)); },
      async put(k, v) { if (typeof k === 'object') for (const [a, b] of Object.entries(k)) m.set(a, clone(b)); else m.set(k, clone(v)); self.dirty(); },
      async delete(ks) { for (const k of [].concat(ks)) m.delete(k); self.dirty(); },
      async list({ prefix = '', start = '', limit = Infinity } = {}) {
        const keys = [...m.keys()].filter((k) => k.startsWith(prefix) && k >= start).sort().slice(0, limit);
        return new Map(keys.map((k) => [k, clone(m.get(k))]));
      },
    };
  }
  dirty() { if (!this.file || this.timer) return; this.timer = setTimeout(() => this.flush(), 250); }
  flush() {
    clearTimeout(this.timer); this.timer = null; if (!this.file) return;
    const out = {}; for (const [n, m] of this.names) if (m.size) out[n] = Object.fromEntries(m);
    fs.mkdirSync(path.dirname(this.file), { recursive: true }); const tmp = this.file + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(out)); fs.renameSync(tmp, this.file);
  }
}

/** A stub per name with Durable-Object-style serialized calls (one call at a time per mailbox). */
export function makeStubs(store) {
  const stubs = new Map();
  return (name) => {
    if (stubs.has(name)) return stubs.get(name);
    const st = store.storage(name); let chain = Promise.resolve(); const s = {};
    for (const m of RELAY_METHODS) s[m] = (...a) => { const r = chain.then(() => RelayOps[m](st, ...a)); chain = r.catch(() => {}); return r; };
    stubs.set(name, s); return s;
  };
}

/** Fetch-style handler (for tests and embedding). */
export function relayHandler({ env = process.env, store = new FileStore(null), publicUrl } = {}) {
  const stub = makeStubs(store);
  return async (req) => {
    let u = new URL(req.url); if (publicUrl) u = new URL(u.pathname + u.search, publicUrl);
    try {
      const r = await relayApi(req, env, u, stub); if (r) return r;
      if (u.pathname.startsWith('/api/')) return json({ error: 'not found' }, 404);
      if (u.pathname === '/') return json({ ...relayInfo(env, u.origin), hint: 'ValkNet relay. See /api/health and /api/info.' });
      return new Response('Not found', { status: 404, headers: SEC });
    } catch (e) { return json({ error: String((e && e.message) || e) }, 500); }
  };
}

export function startServer({ port = 8790, host = '0.0.0.0', env = process.env, dataDir = './relay-data', publicUrl } = {}) {
  const store = new FileStore(dataDir ? path.join(dataDir, 'relay.json') : null), handle = relayHandler({ env, store, publicUrl });
  const server = http.createServer(async (req, res) => {
    const body = ['GET', 'HEAD', 'OPTIONS'].includes(req.method) ? undefined : await new Promise((r) => { const c = []; let n = 0; req.on('data', (d) => { n += d.length; if (n < 512 * 1024) c.push(d); }); req.on('end', () => r(Buffer.concat(c))); });
    const base = publicUrl || `http://${req.headers.host || host + ':' + port}`;
    const r = await handle(new Request(new URL(req.url, base), { method: req.method, headers: req.headers, body }));
    res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(req.method === 'HEAD' ? undefined : Buffer.from(await r.arrayBuffer()));
  });
  server.on('close', () => store.flush());
  return new Promise((ok) => server.listen(port, host, () => ok({ server, store, port: server.address().port })));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const e = process.env;
  const { port } = await startServer({ port: Number(e.PORT || 8790), host: e.HOST || '0.0.0.0', dataDir: e.DATA_DIR || './relay-data', publicUrl: e.PUBLIC_URL || undefined });
  console.log(`ValkNet relay listening on :${port} (data: ${e.DATA_DIR || './relay-data'}, reward: ${e.REWARD_ADDRESS || 'not set'})`);
  for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => process.exit(0));
}
