// Локальный запуск ValkNet App Worker без Cloudflare: in-memory Durable Object + node:http.
//   node tools/app-local.mjs [port]   → http://127.0.0.1:8787/ (PWA + relay /api/*)
//   import { localWorker, loadCore } … — для тестов (test/app.test.js)
import fs from 'node:fs';
import http from 'node:http';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildAll, buildCore } from './build-app.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

class MemStorage {
  constructor() { this.m = new Map(); this.alarmAt = null; }
  async setAlarm(t) { this.alarmAt = t == null ? null : Number(t); }
  async getAlarm() { return this.alarmAt; }
  async deleteAlarm() { this.alarmAt = null; }
  async get(k) { return this.m.get(k); }
  async put(k, v) { if (typeof k === 'object') { for (const [a, b] of Object.entries(k)) this.m.set(a, structuredClone(b)); } else this.m.set(k, structuredClone(v)); }
  async delete(ks) { for (const k of [].concat(ks)) this.m.delete(k); }
  async list({ prefix = '', start = '', limit = Infinity, reverse = false } = {}) {
    const keys = [...this.m.keys()].filter((k) => k.startsWith(prefix) && k >= start).sort(); if (reverse) keys.reverse(); keys.splice(limit);
    return new Map(keys.map((k) => [k, structuredClone(this.m.get(k))]));
  }
}
/** Собрать worker.js и загрузить его с заглушкой cloudflare:workers. */
export async function localWorker({ faucetSeed, env: extraEnv = {} } = {}) {
  const { worker } = buildAll();
  const src = worker.replace("import { DurableObject } from 'cloudflare:workers';", 'class DurableObject { constructor(ctx, env) { this.ctx = ctx; this.env = env; } }');
  const file = path.join(fs.mkdtempSync('/tmp/valk-app-'), 'worker.mjs'); fs.writeFileSync(file, src);
  const mod = await import(pathToFileURL(file).href), objs = new Map();
  const env = { ...extraEnv, FAUCET_SEED: faucetSeed, RELAY: { idFromName: (n) => n, get: (id) => { if (!objs.has(id)) objs.set(id, new mod.Relay({ storage: new MemStorage() }, env)); return objs.get(id); } } };
  return { fetch: (req) => mod.default.fetch(req, env), objs };
}
/** app/core.js в изолированном vm-контексте (как в браузере), fetch → локальный worker или настоящий. */
export function loadCore({ fetchImpl = globalThis.fetch } = {}) {
  const ctx = vm.createContext({ crypto: globalThis.crypto, TextEncoder, TextDecoder, URLSearchParams, URL, btoa, atob, setTimeout, console, fetch: fetchImpl });
  ctx.globalThis = ctx;
  vm.runInContext(buildCore(), ctx, { filename: 'app/core.js' });
  return ctx.VALK;
}
export const fetchVia = (w, base = 'http://valk.local') => (url, init) => (String(url).startsWith('/') ? w.fetch(new Request(base + url, init)) : globalThis.fetch(url, init));

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.argv[2] || 8787), w = await localWorker();
  http.createServer(async (req, res) => {
    const body = ['GET', 'HEAD'].includes(req.method) ? undefined : await new Promise((r) => { const c = []; req.on('data', (d) => c.push(d)); req.on('end', () => r(Buffer.concat(c))); });
    const r = await w.fetch(new Request(`http://127.0.0.1:${port}${req.url}`, { method: req.method, headers: req.headers, body }));
    res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(Buffer.from(await r.arrayBuffer()));
  }).listen(port, '127.0.0.1', () => console.log(`ValkNet App local: http://127.0.0.1:${port}/`));
}
