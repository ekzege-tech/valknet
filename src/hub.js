// Демо-хаб: 4 настоящих узла на 127.0.0.1:7801-7804 + VALK-леджер + дашборд на http://localhost:7742.
// Топология-цепочка: Odin — Heimdall — Loki — Freya (Heimdall и Loki — ретрансляторы, Loki недоверенный).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ValkNode } from './node.js';
import { newIdentity, loadIdentity, saveIdentity } from './keys.js';
import { encrypt, openPacket } from './crypto.js';
import { peelOnionLayer } from './onion.js';
import { ValkLedger } from './token.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// [имя, порт, роль, стартовый баланс VALK, стейк VALK]
export const DEMO_NODES = [
  ['Odin', 7801, 'endpoint', 100, 0],
  ['Heimdall', 7804, 'relay', 10, 50],
  ['Loki', 7802, 'relay', 10, 50],
  ['Freya', 7803, 'endpoint', 100, 0],
];
export const DEMO_EDGES = [['Odin', 'Heimdall'], ['Heimdall', 'Loki'], ['Loki', 'Freya']];

function shortestPath(from, to) {
  const adj = {}; for (const [a, b] of DEMO_EDGES) { (adj[a] ||= []).push(b); (adj[b] ||= []).push(a); }
  const prev = { [from]: null }, q = [from];
  while (q.length) { const x = q.shift(); if (x === to) break; for (const y of adj[x] || []) if (!(y in prev)) { prev[y] = x; q.push(y); } }
  const p = []; for (let x = to; x; x = prev[x]) p.unshift(x);
  return p[0] === from ? p : null;
}

export async function startHub({ port = 7742, dataDir = path.join(ROOT, 'data'), randomPorts = false, ledgerBits = 2048 } = {}) {
  fs.mkdirSync(dataDir, { recursive: true });
  const ledger = new ValkLedger({ bits: ledgerBits });
  const nodes = {};
  for (const [name, p, role, balance, stake] of DEMO_NODES) {
    const f = path.join(dataDir, `${name.toLowerCase()}.key.json`);
    if (!fs.existsSync(f)) saveIdentity(f, newIdentity(name));
    const id = loadIdentity(f);
    const n = new ValkNode({ name, secret: id.secret, port: randomPorts ? 0 : p, ledger });
    n.role = role; nodes[name] = n; await n.start();
    ledger.open(n.address, { name, balance, stake });
  }
  for (const [a, b] of DEMO_EDGES) await nodes[a].addPeer(nodes[b].url);
  const byAddr = Object.fromEntries(Object.values(nodes).map((n) => [n.address, n.name]));

  const history = []; const clients = new Set();
  const push = (e) => { history.push(e); if (history.length > 400) history.shift(); for (const c of clients) c.write(`data: ${JSON.stringify(e)}\n\n`); };
  for (const n of Object.values(nodes)) n.on('event', (e) => push({ ...e, prevName: byAddr[e.prev], nextName: byAddr[e.next], toName: byAddr[e.to], fromName: byAddr[e.from] }));
  ledger.on('ledger', (e) => { push({ ...e, type: 'ledger', kind: e.type }); push({ type: 'balances', ledger: ledger.snapshot() }); });
  const expireTimer = setInterval(() => { const before = ledger.totals.burned; ledger.expire(); if (ledger.totals.burned !== before) push({ type: 'balances', ledger: ledger.snapshot() }); }, 2000);

  const state = () => ({
    nodes: Object.values(nodes).map((n) => ({ name: n.name, address: n.address, role: n.role, url: n.url, tamper: n.tamper })),
    edges: DEMO_EDGES, history, ledger: ledger.snapshot(),
  });
  const body = (req) => new Promise((res, rej) => { let b = ''; req.on('data', (c) => (b += c)); req.on('end', () => { try { res(b ? JSON.parse(b) : {}); } catch (e) { rej(e); } }); });

  const server = http.createServer(async (req, res) => {
    const u = new URL(req.url, 'http://x');
    const json = (o, c = 200) => { res.writeHead(c, { 'content-type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(o)); };
    try {
      if (req.method === 'GET' && (u.pathname === '/' || u.pathname === '/index.html')) {
        const html = fs.readFileSync(path.join(ROOT, 'public/index.html')); res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return res.end(html);
      }
      if (req.method === 'GET' && u.pathname === '/fonts/NotoSansRunic-Regular.woff2') {
        res.writeHead(200, { 'content-type': 'font/woff2', 'cache-control': 'public, max-age=86400' });
        return res.end(fs.readFileSync(path.join(ROOT, 'public/fonts/NotoSansRunic-Regular.woff2')));
      }
      if (req.method === 'GET' && u.pathname === '/api/state') return json(state());
      if (req.method === 'GET' && u.pathname === '/api/events') {
        res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', connection: 'keep-alive' });
        res.write(': ok\n\n'); clients.add(res); req.on('close', () => clients.delete(res)); return;
      }
      if (req.method === 'POST' && u.pathname === '/api/send') {
        const { from, to, text, mode = 'direct', pq = false } = await body(req);
        if (!nodes[from] || !nodes[to] || from === to) return json({ error: 'неверные узлы' }, 400);
        if (!String(text || '').trim()) return json({ error: 'пустое сообщение' }, 400);
        const p = shortestPath(from, to);
        const relays = p.slice(1, -1);
        const r = mode === 'onion'
          ? (pq ? nodes[from].send(nodes[to].pqAddress, String(text), { mode: 'onion', relays: relays.map((x) => nodes[x].pqAddress) })
            : nodes[from].send(nodes[to].address, String(text), { mode: 'onion', relays: relays.map((x) => nodes[x].address) }))
          : nodes[from].send(nodes[to].address, String(text), { mode: 'direct', feeHops: relays.length });
        push({ type: 'plain', node: from, id: r.id, text: String(text), path: p, mode, pq: !!pq, t: Date.now() }); // демо: «экран отправителя»
        return json({ ...r, path: p });
      }
      if (req.method === 'POST' && u.pathname === '/api/encrypt') {
        const { from, to, text } = await body(req);
        return json({ packet: encrypt(String(text), nodes[from].priv, nodes[to].address) });
      }
      if (req.method === 'POST' && u.pathname === '/api/decrypt') { // «попробовать открыть пакет ключом узла X»
        const { as, packet } = await body(req);
        try {
          if (packet.startsWith('ᛚᚢᚲ')) {
            const l = peelOnionLayer(packet, nodes[as].priv);
            if (l.type === 'forward') return json({ ok: false, error: `слой снят, но внутри только следующий хоп (${byAddr[l.next] || 'неизвестный'}) и новые руны` });
            const r = openPacket(l.frame, nodes[as].priv); return json({ ok: true, ...r, receipt: undefined });
          }
          const r = openPacket(packet, nodes[as].priv); return json({ ok: true, ...r, receipt: undefined });
        } catch (e) { return json({ ok: false, error: e.message }); }
      }
      if (req.method === 'POST' && u.pathname === '/api/tamper') {
        const { on } = await body(req); nodes.Loki.tamper = !!on; return json({ tamper: nodes.Loki.tamper });
      }
      json({ error: 'not found' }, 404);
    } catch (e) { if (res.headersSent) return console.error(e); json({ error: String(e.message || e) }, 400); }
  });
  await new Promise((r) => server.listen(port, '127.0.0.1', r));
  const actualPort = server.address().port;
  return {
    nodes, ledger, port: actualPort, url: `http://localhost:${actualPort}`, history,
    async stop() {
      clearInterval(expireTimer);
      for (const c of clients) c.end();
      await new Promise((r) => { server.close(r); server.closeAllConnections?.(); });
      for (const n of Object.values(nodes)) await n.stop();
    },
  };
}
