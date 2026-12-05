// Health check of every relay in the signed registry (or given URLs): /api/health, /api/info, CORS, latency.
//   node tools/relay-health.mjs [--registry <file|url>] [--json] [--strict] [url ...]
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readRegistry, fetchJson, origin } from './relay-lib.mjs';

export async function checkRelay(url, { fetchImpl = fetch } = {}) {
  const o = origin(url), out = { url: o, ok: false };
  try {
    const h = await fetchJson(`${o}/api/health`, {}, { fetchImpl });
    out.ms = h.ms; out.status = h.status; out.cors = h.headers.get('access-control-allow-origin') === '*';
    if (!h.ok || !h.body || h.body.service !== 'valknet-relay') throw new Error('not a ValkNet relay');
    out.version = h.body.version || 'legacy'; out.receipts = !!h.body.receipts;
    const i = await fetchJson(`${o}/api/info`, {}, { fetchImpl }).catch(() => null);
    if (i && i.ok && i.body) { out.name = i.body.name; out.reward = i.body.reward; out.network = i.body.network; }
    out.ok = out.cors && (!out.network || out.network === 'solana-devnet');
    if (!out.cors) out.error = 'missing CORS header (browsers cannot use this relay)';
  } catch (e) { out.error = String(e.name === 'AbortError' ? 'timeout' : e.message || e); }
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), opt = (k) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : undefined; };
  const urls = a.filter((x) => /^https?:/.test(x) && x !== opt('--registry'));
  const list = urls.length ? urls : (await readRegistry(opt('--registry'))).relays.map((r) => r.url);
  const res = await Promise.all(list.map((u) => checkRelay(u)));
  if (a.includes('--json')) console.log(JSON.stringify(res, null, 1));
  else for (const r of res) console.log(`${r.ok ? '✔' : '✖'} ${r.url}  ${r.ok ? `${r.ms} ms · v${r.version} · ${r.name || ''} · reward ${r.reward || '—'}` : r.error}`);
  if (a.includes('--strict') && res.some((r) => !r.ok)) process.exit(1);
}
