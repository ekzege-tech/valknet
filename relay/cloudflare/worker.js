// Self-hostable ValkNet relay for Cloudflare Workers (free plan works). Deploy: cd relay/cloudflare && npx wrangler deploy
// Stores only opaque ciphertext rune packets per mailbox (Durable Objects, ≤ 14 days). No keys, no plaintext, no faucet.
import { DurableObject } from 'cloudflare:workers';
import { RelayOps, relayApi, relayInfo, json, SEC } from '../relay-core.mjs';

export class Relay extends DurableObject {
  post(data, exp) { return RelayOps.post(this.ctx.storage, data, exp); }
  list(after) { return RelayOps.list(this.ctx.storage, after); }
  has(seq, h) { return RelayOps.has(this.ctx.storage, seq, h); }
  putMeta(meta) { return RelayOps.putMeta(this.ctx.storage, meta); }
  getMeta() { return RelayOps.getMeta(this.ctx.storage); }
  receiptAdd(r) { return RelayOps.receiptAdd(this.ctx.storage, r); }
  receiptList(after, limit) { return RelayOps.receiptList(this.ctx.storage, after, limit); }
  hopKey() { return RelayOps.hopKey(this.ctx.storage); }
}

const page = (info) => `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ValkNet relay</title>
<body style="font:15px/1.6 system-ui;background:#0c0a0e;color:#e8dcc4;max-width:720px;margin:40px auto;padding:0 20px">
<h1 style="color:#f0c96e">ᚹᚨᛚᚲ ValkNet relay</h1><p>This is a ValkNet relay on Solana <b>devnet</b>. It stores only encrypted rune packets for up to ${info.ttlDays} days and cannot read them.</p>
<p>Name: <b>${String(info.name || 'unnamed').replace(/[<&>"]/g, '')}</b> · version ${info.version} · reward address: <code>${info.reward || 'not set'}</code></p>
<p>Use it from the app: Backup → Relays → add <code>${info.relay}</code>. API: <a style="color:#9fd3ff" href="/api/health">/api/health</a> · <a style="color:#9fd3ff" href="/api/info">/api/info</a></p>
<p><a style="color:#9fd3ff" href="https://valknet-playground.valknet.workers.dev/run-a-relay">Run your own relay</a> · <a style="color:#9fd3ff" href="https://github.com/ekzege-tech/valknet">Source</a></p></body>`;

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    try {
      const r = await relayApi(req, env, u, (name) => env.RELAY.get(env.RELAY.idFromName(name)));
      if (r) return r;
      if (u.pathname.startsWith('/api/')) return json({ error: 'not found' }, 404);
      if (u.pathname === '/' && (req.method === 'GET' || req.method === 'HEAD')) return new Response(req.method === 'HEAD' ? null : page(relayInfo(env, u.origin)), { headers: { 'content-type': 'text/html; charset=utf-8', ...SEC } });
      return new Response('Not found', { status: 404, headers: SEC });
    } catch (e) { return json({ error: String((e && e.message) || e) }, 500); }
  },
};
