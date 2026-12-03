// P2P-узел ValkNet: HTTP + SSE, без зависимостей.
//  GET  /info            — имя, адрес, пиры
//  POST /peers           — {url} установить пиринг (взаимный)
//  POST /relay           — конверт от соседа:
//                            обычный: {id, to, packet, ttl, hops, fees?}
//                            луковый: {kind:'onion', id, onion, prev}  (id новый на каждом хопе)
//  POST /send            — {to, text, mode?, relays?} (только локально)
//  GET  /inbox, /events  — входящие и поток событий (SSE)
import http from 'node:http';
import { EventEmitter } from 'node:events';
import { randomUUID, randomBytes } from 'node:crypto';
import {
  addressFromPublic, publicFromPrivate, toPriv, encryptEx, openPacket, isValidPacket, tamperPacket,
} from './crypto.js';
import { onionEncrypt, peelOnionLayer, isValidOnion, tamperOnion } from './onion.js';
import { pqAddressFromSecret, openAnyPacket } from './pq.js';
import { buyVouchers } from './token.js';

const readJson = (req) => new Promise((res, rej) => {
  let b = ''; req.on('data', (c) => { b += c; if (b.length > 2e6) req.destroy(); });
  req.on('end', () => { try { res(b ? JSON.parse(b) : {}); } catch (e) { rej(e); } });
  req.on('error', rej);
});
const post = (url, body) => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(5000) });
const newId = () => randomUUID().slice(0, 8);
const runeLen = (s) => [...s].length;

export class ValkNode extends EventEmitter {
  constructor({ name, secret, port = 0, host = '127.0.0.1', ttl = 8, ledger = null }) {
    super();
    this.name = name; this.host = host; this.port = port; this.defaultTtl = ttl;
    this.priv = toPriv(secret);
    this.address = addressFromPublic(publicFromPrivate(this.priv));
    this.pqAddress = pqAddressFromSecret(this.priv); // valk-pq:… — X25519 + ML-KEM-768 (постквантовые луки)
    this.peers = new Map();   // url -> {url, name, address}
    this.seen = new Set();
    this.inbox = [];
    this.tamper = false;      // демо «злой ретранслятор»
    this.ledger = ledger;     // VALK-леджер (опционально)
    this.sseClients = new Set();
    this.on('event', (e) => { for (const c of this.sseClients) c.write(`data: ${JSON.stringify(e)}\n\n`); });
  }
  get url() { return `http://${this.host}:${this.port}`; }
  info() { return { name: this.name, address: this.address, pqAddress: this.pqAddress, url: this.url, peers: [...this.peers.values()].map(({ url, name, address }) => ({ url, name, address })) }; }
  emitEvent(type, data) { this.emit('event', { type, node: this.name, t: Date.now(), ...data }); }
  peerByAddress(a) { return [...this.peers.values()].find((p) => p.address === a); }

  async start() {
    this.server = http.createServer((req, res) => this.#handle(req, res).catch((e) => {
      if (res.headersSent) return;
      res.writeHead(400, { 'content-type': 'application/json' }); res.end(JSON.stringify({ error: String(e.message || e) }));
    }));
    await new Promise((r) => this.server.listen(this.port, this.host, r));
    this.port = this.server.address().port;
    return this;
  }
  async stop() {
    for (const c of this.sseClients) c.end();
    await new Promise((r) => { this.server.close(r); this.server.closeAllConnections?.(); });
  }

  async #handle(req, res) {
    const u = new URL(req.url, 'http://x');
    const json = (o, code = 200) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
    if (req.method === 'GET' && u.pathname === '/info') return json(this.info());
    if (req.method === 'GET' && u.pathname === '/inbox') return json(this.inbox);
    if (req.method === 'GET' && u.pathname === '/events') {
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', connection: 'keep-alive' });
      res.write(': ok\n\n'); this.sseClients.add(res); req.on('close', () => this.sseClients.delete(res)); return;
    }
    if (req.method === 'POST' && u.pathname === '/peers') {
      const { url } = await readJson(req);
      return json({ ok: true, peer: await this.addPeer(url, false) });
    }
    if (req.method === 'POST' && u.pathname === '/relay') {
      const env = await readJson(req);
      if (typeof env.id !== 'string') return json({ error: 'bad envelope' }, 400);
      if (env.kind === 'onion') {
        if (typeof env.onion !== 'string') return json({ error: 'bad envelope' }, 400);
        setImmediate(() => this.routeOnion(env));
      } else {
        if (typeof env.to !== 'string' || typeof env.packet !== 'string') return json({ error: 'bad envelope' }, 400);
        setImmediate(() => this.route(env));
      }
      return json({ ok: true }, 202);
    }
    if (req.method === 'POST' && u.pathname === '/send') {
      const ra = req.socket.remoteAddress;
      if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(ra)) return json({ error: 'только локально' }, 403);
      const { to, text, mode, relays } = await readJson(req);
      return json({ ok: true, ...this.send(to, text, { mode, relays }) });
    }
    json({ error: 'not found' }, 404);
  }

  async addPeer(url, reciprocal = true) {
    url = url.replace(/\/$/, '');
    if (url === this.url) throw new Error('нельзя подружиться с собой');
    const info = await (await fetch(url + '/info', { signal: AbortSignal.timeout(5000) })).json();
    const peer = { url, name: info.name, address: info.address, pqAddress: info.pqAddress };
    const isNew = !this.peers.has(url);
    this.peers.set(url, peer);
    if (isNew) this.emitEvent('peer', { peer });
    if (reciprocal) await post(url + '/peers', { url: this.url });
    return peer;
  }

  #vouchers(n, receipt) {
    if (!this.ledger || !n) return [];
    try { return buyVouchers(this.ledger, this.address, n, receipt); }
    catch (e) { this.emitEvent('fee-error', { reason: e.message }); return []; }
  }

  /**
   * Отправить сообщение.
   *  mode 'direct' (обычный): пакет + адрес получателя видны ретрансляторам; feeHops — сколько ваучеров приложить.
   *  mode 'onion' (анонимный): relays = [адреса ретрансляторов по порядку]; каждый видит только следующий хоп.
   *    Если to и relays — PQ-адреса valk-pq:…, лук постквантовый (X25519 + ML-KEM-768 на каждом слое).
   */
  send(to, text, { mode = 'direct', relays = [], feeHops = 0 } = {}) {
    if (mode === 'onion') {
      const receipt = randomBytes(16);
      const vouchers = this.#vouchers(relays.length, receipt);
      const { onion, firstHop, size } = onionEncrypt(String(text), this.priv, to, relays, { vouchers, receipt });
      const peer = this.peerByAddress(firstHop);
      if (!peer) throw new Error('первый хоп луковой цепочки не является соседом');
      const id = newId();
      this.emitEvent('send', { id, to, mode, packet: onion, size, runes: runeLen(onion), fees: vouchers.length, firstHop });
      this.emitEvent('wire', { id, toNode: peer.name, mode, packet: onion, runes: runeLen(onion) });
      post(peer.url + '/relay', { kind: 'onion', id, onion, prev: this.address }).catch(() => {});
      return { id, packet: onion, runes: runeLen(onion) };
    }
    const r = encryptEx(String(text), this.priv, to);
    const fees = this.#vouchers(feeHops, r.receipt).map((v) => v.toString('base64'));
    const env = { id: newId(), to, packet: r.packet, ttl: this.defaultTtl, hops: [], fees };
    this.emitEvent('send', { id: env.id, to, mode, packet: r.packet, runes: runeLen(r.packet), fees: fees.length });
    this.route(env, true);
    return { id: env.id, packet: r.packet, runes: runeLen(r.packet) };
  }

  #claim(voucher) { if (this.ledger && voucher) this.ledger.claim(voucher, this.address); }
  #accuse(prev, reason) { if (this.ledger && prev) this.ledger.reportTamper(this.address, prev, reason); }

  /** Обычная маршрутизация (flood + прямой сосед). */
  route(env, origin = false) {
    if (this.seen.has(env.id)) return;
    this.seen.add(env.id);
    const prev = env.hops?.[env.hops.length - 1];
    if (!isValidPacket(env.packet)) return this.emitEvent('drop', { id: env.id, reason: 'битая контрольная сумма/формат' });
    const hops = [...(env.hops || []), this.address];
    if (env.to === this.address) {
      try {
        const { sender, plaintext, receipt } = openPacket(env.packet, this.priv);
        const msg = { id: env.id, mode: 'direct', from: sender, text: plaintext, packet: env.packet, hops: hops.length - 1, t: Date.now() };
        this.inbox.push(msg);
        this.emitEvent('deliver', msg);
        this.ledger?.confirmDelivery(receipt, this.address);
      } catch (e) {
        this.emitEvent('reject', { id: env.id, packet: env.packet, reason: e.message, prev });
        this.#accuse(prev, e.message);
      }
      return;
    }
    let fees = env.fees || [];
    if (!origin) {
      this.emitEvent('relay', { id: env.id, mode: 'direct', to: env.to, packet: env.packet, runes: runeLen(env.packet), prev });
      if (fees.length) { this.#claim(Buffer.from(fees[0], 'base64')); fees = fees.slice(1); }
    }
    if (env.ttl <= 0) return this.emitEvent('drop', { id: env.id, reason: 'TTL исчерпан' });
    const direct = [...this.peers.values()].filter((p) => p.address === env.to);
    const targets = (direct.length ? direct : [...this.peers.values()]).filter((p) => !hops.includes(p.address));
    for (const p of targets) {
      const packet = this.tamper && !origin ? tamperPacket(env.packet, 20) : env.packet;
      if (this.tamper && !origin) this.emitEvent('tamper', { id: env.id });
      this.emitEvent('wire', { id: env.id, toNode: p.name, mode: 'direct', to: env.to, packet });
      post(p.url + '/relay', { id: env.id, to: env.to, packet, ttl: env.ttl - 1, hops, fees }).catch(() => this.peers.delete(p.url));
    }
  }

  /** Луковая маршрутизация: снять свой слой → переслать следующему хопу или доставить себе. */
  routeOnion(env) {
    if (this.seen.has(env.id)) return;
    this.seen.add(env.id);
    if (!isValidOnion(env.onion)) return this.emitEvent('drop', { id: env.id, reason: 'битая контрольная сумма/формат лука' });
    let layer;
    try { layer = peelOnionLayer(env.onion, this.priv); }
    catch (e) {
      this.emitEvent('reject', { id: env.id, mode: 'onion', packet: env.onion, reason: e.message, prev: env.prev });
      return this.#accuse(env.prev, e.message);
    }
    if (layer.type === 'deliver') {
      try {
        const { sender, plaintext, receipt, suite } = openAnyPacket(layer.frame, this.priv);
        const msg = { id: env.id, mode: 'onion', suite, from: sender, text: plaintext, packet: env.onion, runes: runeLen(env.onion), prev: env.prev, t: Date.now() };
        this.inbox.push(msg);
        this.emitEvent('deliver', msg);
        this.ledger?.confirmDelivery(receipt, this.address);
      } catch (e) {
        this.emitEvent('reject', { id: env.id, mode: 'onion', reason: e.message, prev: env.prev });
        this.#accuse(env.prev, e.message);
      }
      return;
    }
    // ретранслятор: видит только prev (сосед), next (сосед) и непрозрачные руны одинакового размера
    const peer = this.peerByAddress(layer.next);
    const outId = newId();
    let out = layer.onion;
    if (this.tamper) { out = tamperOnion(out); this.emitEvent('tamper', { id: env.id, outId }); }
    this.emitEvent('relay', { id: env.id, outId, mode: 'onion', prev: env.prev, next: layer.next, packet: env.onion, out,
      runes: runeLen(env.onion), outRunes: runeLen(out), voucher: !!layer.voucher });
    this.#claim(layer.voucher);
    if (!peer) return this.emitEvent('drop', { id: env.id, reason: 'следующий хоп не сосед' });
    this.emitEvent('wire', { id: outId, inId: env.id, toNode: peer.name, mode: 'onion', packet: out, runes: runeLen(out) });
    post(peer.url + '/relay', { kind: 'onion', id: outId, onion: out, prev: this.address }).catch(() => this.peers.delete(peer.url));
  }
}
