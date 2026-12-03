import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ValkNode } from '../src/node.js';
import { newIdentity } from '../src/keys.js';
import { startHub } from '../src/hub.js';
import { generateKeyPair, toPriv } from '../src/crypto.js';

const until = (cond, ms = 4000) => new Promise((res, rej) => {
  const t0 = Date.now();
  const tick = () => { const v = cond(); if (v) return res(v); if (Date.now() - t0 > ms) return rej(new Error('timeout')); setTimeout(tick, 20); };
  tick();
});
const mk = async (name) => { const id = newIdentity(name); const n = new ValkNode({ name, secret: id.secret }); await n.start(); return n; };

test('P2P: Odin → Loki(relay) → Freya; Loki видит только руны и не может расшифровать', async () => {
  const [odin, loki, freya] = await Promise.all(['Odin', 'Loki', 'Freya'].map(mk));
  await odin.addPeer(loki.url); await freya.addPeer(loki.url);
  assert.equal(loki.peers.size, 2);
  assert.ok(![...odin.peers.values()].some((p) => p.name === 'Freya'), 'Odin и Freya напрямую не знакомы');

  const seenByLoki = [];
  loki.on('event', (e) => { if (e.type === 'relay') seenByLoki.push(e); });
  const text = 'Привет, Фрейя! Секретное сообщение ᚠᚢᚦ';
  const { packet } = odin.send(freya.address, text);

  const msg = await until(() => freya.inbox[0]);
  assert.equal(msg.text, text);
  assert.equal(msg.from, odin.address);
  assert.equal(msg.hops, 2);
  assert.equal(seenByLoki.length, 1);
  assert.equal(seenByLoki[0].packet, packet);
  assert.equal(seenByLoki[0].to, freya.address);
  assert.ok(!JSON.stringify(seenByLoki).includes('Привет'), 'открытого текста у Loki нет');
  assert.equal(loki.inbox.length, 0);
  const { decrypt } = await import('../src/crypto.js');
  assert.throws(() => decrypt(packet, loki.priv), /аутентификация/);
  await Promise.all([odin, loki, freya].map((n) => n.stop()));
});

test('P2P: ответ в обратную сторону и дедупликация (цикл в топологии)', async () => {
  const [a, b, c] = await Promise.all(['A', 'B', 'C'].map(mk));
  await a.addPeer(b.url); await b.addPeer(c.url); await c.addPeer(a.url); // треугольник
  a.send(c.address, 'прямо'); c.send(a.address, 'обратно'); b.send(a.address, 'от B');
  await until(() => c.inbox.length === 1 && a.inbox.length === 2);
  await new Promise((r) => setTimeout(r, 200));
  assert.equal(c.inbox.length, 1); assert.equal(a.inbox.length, 2); assert.equal(b.inbox.length, 0);
  await Promise.all([a, b, c].map((n) => n.stop()));
});

test('P2P: злой ретранслятор меняет руну (с пересчётом чексуммы) — получатель отвергает пакет', async () => {
  const [odin, loki, freya] = await Promise.all(['Odin', 'Loki', 'Freya'].map(mk));
  await odin.addPeer(loki.url); await freya.addPeer(loki.url);
  loki.tamper = true;
  odin.send(freya.address, 'не подменят');
  const rej = await new Promise((res) => freya.once('event', res));
  assert.equal(rej.type, 'reject');
  assert.match(rej.reason, /аутентификация/);
  assert.equal(freya.inbox.length, 0);
  await Promise.all([odin, loki, freya].map((n) => n.stop()));
});

test('P2P: ретранслятор отбрасывает мусор, TTL ограничивает пересылку', async () => {
  const [a, b] = await Promise.all(['A', 'B'].map(mk));
  await a.addPeer(b.url);
  const drops = [];
  b.on('event', (e) => e.type === 'drop' && drops.push(e));
  await fetch(b.url + '/relay', { method: 'POST', body: JSON.stringify({ id: 'junk1', to: 'valk:x', packet: 'ᚹᚨᛚᚲᚠᚠᚠ' }) });
  await until(() => drops.length === 1);
  assert.match(drops[0].reason, /контрольн/);
  await Promise.all([a, b].map((n) => n.stop()));
});

test('HTTP /send доступен локально и доставляет сообщение', async () => {
  const [a, b] = await Promise.all(['A', 'B'].map(mk));
  await a.addPeer(b.url);
  const r = await fetch(a.url + '/send', { method: 'POST', body: JSON.stringify({ to: b.address, text: 'через HTTP' }) });
  assert.equal(r.status, 200);
  await until(() => b.inbox[0]);
  assert.equal(b.inbox[0].text, 'через HTTP');
  assert.equal((await (await fetch(b.url + '/inbox')).json())[0].text, 'через HTTP');
  await Promise.all([a, b].map((n) => n.stop()));
});

test('Демо-хаб: 4 узла, обычный и луковый режимы, VALK-награды, злой Loki → слэшинг', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'valk-'));
  const hub = await startHub({ port: 0, dataDir: dir, randomPorts: true, ledgerBits: 1024 });
  try {
    const j = (p, b) => fetch(hub.url + p, { method: 'POST', body: JSON.stringify(b) }).then((r) => r.json());
    const st = await (await fetch(hub.url + '/api/state')).json();
    assert.deepEqual(st.nodes.map((n) => n.name), ['Odin', 'Heimdall', 'Loki', 'Freya']);
    assert.ok((await (await fetch(hub.url + '/')).text()).includes('ValkNet'));
    const bal = (n) => hub.ledger.acct(hub.nodes[n].address);

    // обычный режим: 2 хопа-ретранслятора, по 1 VALK каждому
    const d = await j('/api/send', { from: 'Odin', to: 'Freya', text: 'Привет из хаба', mode: 'direct' });
    assert.deepEqual(d.path, ['Odin', 'Heimdall', 'Loki', 'Freya']);
    await until(() => hub.nodes.Freya.inbox[0]);
    assert.equal(hub.nodes.Freya.inbox[0].text, 'Привет из хаба');
    await until(() => bal('Loki').earned === 1 && bal('Heimdall').earned === 1);
    assert.equal(bal('Odin').balance, 98);
    assert.equal((await j('/api/decrypt', { as: 'Loki', packet: d.packet })).ok, false);

    // луковый режим
    const o = await j('/api/send', { from: 'Odin', to: 'Freya', text: 'Тайно через лук', mode: 'onion' });
    assert.ok(o.packet.startsWith('ᛚᚢᚲ'));
    await until(() => hub.nodes.Freya.inbox.length === 2);
    assert.equal(hub.nodes.Freya.inbox[1].text, 'Тайно через лук');
    assert.equal(hub.nodes.Freya.inbox[1].from, hub.nodes.Odin.address);
    await until(() => bal('Loki').earned === 2 && bal('Heimdall').earned === 2);
    const lokiTry = await j('/api/decrypt', { as: 'Loki', packet: o.packet });
    assert.equal(lokiTry.ok, false);
    const relayEvents = hub.history.filter((e) => e.type === 'relay' && e.mode === 'onion');
    const h = relayEvents.find((e) => e.node === 'Heimdall'), l = relayEvents.find((e) => e.node === 'Loki');
    assert.equal(h.prevName, 'Odin'); assert.equal(h.nextName, 'Loki');
    assert.equal(l.prevName, 'Heimdall'); assert.equal(l.nextName, 'Freya');
    assert.equal(h.runes, l.runes, 'одинаковый размер на каждом хопе');
    assert.notEqual(h.id, l.id, 'id меняется на каждом хопе (нет сквозного идентификатора)');

    // злой Loki в луковом режиме
    await j('/api/tamper', { on: true });
    await j('/api/send', { from: 'Odin', to: 'Freya', text: 'подменят?', mode: 'onion' });
    await until(() => hub.history.some((e) => e.type === 'reject' && e.node === 'Freya'));
    await until(() => bal('Loki').slashed > 0);
    assert.equal(hub.nodes.Freya.inbox.length, 2);
    assert.equal(bal('Loki').stake, 40);
    assert.equal(bal('Heimdall').stake, 50);
    assert.equal(bal('Loki').earned, 2, 'за испорченную доставку награды нет');
  } finally {
    await hub.stop();
    fs.rmSync(dir, { recursive: true });
  }
});

test('Демо-хаб v2-PQ: луковый маршрут X25519 + ML-KEM-768 через живые узлы, награды VALK, злой Loki → слэшинг', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'valk-pq-'));
  const hub = await startHub({ port: 0, dataDir: dir, randomPorts: true, ledgerBits: 1024 });
  try {
    const j = (p, b) => fetch(hub.url + p, { method: 'POST', body: JSON.stringify(b) }).then((r) => r.json());
    const bal = (n) => hub.ledger.acct(hub.nodes[n].address);
    const info = await (await fetch(hub.nodes.Freya.url + '/info')).json();
    assert.ok(info.pqAddress.startsWith('valk-pq:'));
    const o = await j('/api/send', { from: 'Odin', to: 'Freya', text: 'Постквантово через лук', mode: 'onion', pq: true });
    assert.ok(o.packet.startsWith('ᛩᛚᚢᚲ'), 'PQ-лук');
    await until(() => hub.nodes.Freya.inbox.length === 1);
    const msg = hub.nodes.Freya.inbox[0];
    assert.equal(msg.text, 'Постквантово через лук'); assert.equal(msg.suite, 'pq');
    assert.equal(msg.from, hub.nodes.Odin.address);
    await until(() => bal('Loki').earned === 1 && bal('Heimdall').earned === 1);
    const relayEvents = hub.history.filter((e) => e.type === 'relay' && e.mode === 'onion');
    const h = relayEvents.find((e) => e.node === 'Heimdall'), l = relayEvents.find((e) => e.node === 'Loki');
    assert.equal(h.runes, l.runes, 'одинаковый размер на каждом хопе');
    await j('/api/tamper', { on: true });
    await j('/api/send', { from: 'Odin', to: 'Freya', text: 'подменят?', mode: 'onion', pq: true });
    await until(() => hub.history.some((e) => e.type === 'reject' && e.node === 'Freya'));
    await until(() => bal('Loki').slashed > 0);
    assert.equal(hub.nodes.Freya.inbox.length, 1);
    assert.equal(bal('Loki').stake, 40); assert.equal(bal('Heimdall').stake, 50);
  } finally {
    await hub.stop();
    fs.rmSync(dir, { recursive: true });
  }
});
