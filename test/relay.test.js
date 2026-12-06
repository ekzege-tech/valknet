// Open relay network: shared relay core, self-hostable relays (Cloudflare template + Node), signed registry,
// multi-relay client (fan-out, merge/dedupe, failover, backward compatibility), delivery receipts and the epoch tally.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { localWorker, loadCore } from '../tools/app-local.mjs';
import { relayHandler, startServer, FileStore } from '../relay/node/server.mjs';
import { verifyRegistryDoc, corePub, signRegistry } from '../tools/registry-sign.mjs';
import { tally, tallyEpoch, EPOCH_BUDGET } from '../tools/relay-tally.mjs';
import { registerCheck } from '../tools/relay-register.mjs';

const HOME = 'http://valk.local', R2 = 'http://relay2.local', R3 = 'http://relay3.local';
const REWARD = 'F4DBKui3Wz6hyYwR9rcWnNRbbD4j1p8NiiGAPGfrYqmt';

async function network() {
  const home = await localWorker();
  const r2 = relayHandler({ env: { RELAY_NAME: 'two', REWARD_ADDRESS: REWARD }, publicUrl: R2 });
  const r3 = relayHandler({ env: { RELAY_NAME: 'three' }, publicUrl: R3 });
  const down = new Set();
  const route = { [HOME]: (req) => home.fetch(req), [R2]: r2, [R3]: r3 };
  const fetchImpl = async (url, init) => {
    const abs = String(url).startsWith('/') ? HOME + url : String(url), o = new URL(abs).origin;
    if (down.has(o) || !route[o]) throw new TypeError('fetch failed');
    return route[o](new Request(abs, init));
  };
  const V = loadCore({ fetchImpl });
  Object.assign(V.APP, { homeUrl: HOME, registry: [{ url: R2 }, { url: R3 }], custom: [], fanout: 3, receipts: true, health: {} });
  return { V, down, fetchImpl, home };
}
const people = (V) => { const a = V.rnd(32), b = V.rnd(32); return { a, b, A: V.myContact(a), B: V.parseContact(V.myContact(b).meta), Bme: V.myContact(b) }; };

test('relay: Ed25519 verify in the browser core matches node:crypto', async () => {
  const { V } = await network();
  const { privateKey, publicKey } = crypto.generateKeyPairSync('ed25519');
  const pub = Buffer.from(publicKey.export({ format: 'jwk' }).x, 'base64url'), msg = Buffer.from('valknet registry ᚹᚨᛚᚲ');
  const sig = crypto.sign(null, msg, privateKey);
  assert.equal(V.edVerify(pub, msg, sig), true);
  assert.equal(V.edVerify(pub, Buffer.from('valknet registry x'), sig), false);
  const bad = Buffer.from(sig); bad[40] ^= 1; assert.equal(V.edVerify(pub, msg, bad), false);
  const kp = V.edKeypair(V.rnd(32)), m2 = new TextEncoder().encode('receipt');
  const nodeKey = crypto.createPublicKey({ key: { kty: 'OKP', crv: 'Ed25519', x: Buffer.from(kp.publicKey).toString('base64url') }, format: 'jwk' });
  assert.equal(crypto.verify(null, m2, nodeKey, Buffer.from(kp.sign(m2))), true);
  assert.equal(V.edVerify(kp.publicKey, m2, kp.sign(m2)), true);
});

test('relay registry: signed playground/relays.json verifies in the app; tampering is rejected', async () => {
  const { V } = await network();
  const doc = JSON.parse(fs.readFileSync(new URL('../playground/relays.json', import.meta.url), 'utf8'));
  assert.equal(doc.pub, V.REGISTRY_PUB); assert.equal(corePub(), V.REGISTRY_PUB);
  const reg = V.verifyRegistry(doc); assert.ok(reg.relays.length >= 2); assert.ok(reg.relays.every((r) => r.url.startsWith('https://')));
  assert.equal(JSON.stringify(verifyRegistryDoc(doc, V.REGISTRY_PUB).relays.map((r) => r.url)), JSON.stringify(reg.relays.map((r) => r.url)));
  assert.throws(() => V.verifyRegistry({ ...doc, payload: doc.payload.replace('valknet-relay-2', 'evil-relay') }), /bad signature/);
  const { privateKey, publicKey } = crypto.generateKeyPairSync('ed25519'), pub = Buffer.from(publicKey.export({ format: 'jwk' }).x, 'base64url').toString('hex');
  const other = signRegistry({ network: 'solana-devnet', relays: [] }, { privateKey, pub });
  assert.throws(() => V.verifyRegistry(other), /bad signature/); // signed, but not by the ValkNet registry key
  assert.throws(() => V.verifyRegistry(signRegistry({ network: 'mainnet', relays: [] }, { privateKey, pub }), pub), /wrong network/);
});

test('relay client: fan-out to 3 relays, recipient merges and dedupes; legacy single-relay polling still works', async () => {
  const { V } = await network(), p = people(V);
  const ranked = V.pickRelays(p.B.mbox); assert.equal(ranked[0].url, ''); assert.deepEqual(V.pickRelays(p.B.mbox), ranked);
  assert.deepEqual(new Set(ranked.map((r) => r.url)), new Set(['', R2, R3]));
  const s = await V.sendEnvelope({ k: 'msg', b: 'skål', f: p.A.id, ts: Date.now() }, p.a, p.B);
  assert.equal(s.delivered.length, 3); assert.deepEqual(new Set(s.delivered), new Set([HOME, R2, R3]));
  const r = await V.relayFetchMulti(p.Bme.mbox, {});
  assert.equal(r.items.length, 1, 'one message, not three'); assert.equal(r.items[0].relays.length, 3);
  assert.equal(r.items[0].h, V.packetHash(s.packet));
  assert.equal(V.openEnvelope(r.items[0].data, p.b).body.b, 'skål');
  for (const k of [HOME, R2, R3]) assert.equal(r.cursors[k], 1);
  const again = await V.relayFetchMulti(p.Bme.mbox, r.cursors); assert.equal(again.items.length, 0);
  const legacy = await V.relayFetch(p.Bme.mbox, 0); assert.equal(legacy.items.length, 1); // old clients poll only the home relay
  assert.equal(V.openEnvelope(legacy.items[0].data, p.b).body.b, 'skål');
});

test('relay client: failover when relays are down; error only when none accepts', async () => {
  const { V, down } = await network(), p = people(V);
  down.add(HOME);
  V.APP.fanout = 2;
  const s = await V.sendEnvelope({ k: 'msg', b: 'via others', f: p.A.id, ts: Date.now() }, p.a, p.B);
  assert.deepEqual(new Set(s.delivered), new Set([R2, R3]), 'fell over to the third-ranked relay'); assert.equal(s.failed[0].relay, HOME);
  const r = await V.relayFetchMulti(p.Bme.mbox, {});
  assert.equal(r.items.length, 1); assert.equal(r.errors.length, 1); assert.equal(V.APP.health[HOME].ok, false);
  down.delete(HOME); down.add(R2);
  const s2 = await V.sendEnvelope({ k: 'msg', b: 'second', f: p.A.id, ts: Date.now() }, p.a, p.B);
  assert.equal(s2.delivered.length, 2);
  const r2 = await V.relayFetchMulti(p.Bme.mbox, r.cursors); assert.equal(r2.items.length, 1); assert.equal(V.openEnvelope(r2.items[0].data, p.b).body.b, 'second');
  down.add(HOME); down.add(R3);
  await assert.rejects(V.sendEnvelope({ k: 'msg', b: 'x', f: p.A.id, ts: Date.now() }, p.a, p.B), /no relay accepted/);
  await assert.rejects(V.relayFetchMulti(p.Bme.mbox, {}), /all relays unreachable/);
});

test('relay client: custom relay URL is validated, health-checked and used', async () => {
  const { V } = await network();
  assert.throws(() => V.normRelayUrl('ftp://x'), /https/); assert.equal(V.normRelayUrl('https://a.example/x/'), 'https://a.example');
  V.APP.registry = []; V.APP.custom = [R3];
  assert.equal(JSON.stringify(V.relayPool()), JSON.stringify(['', R3]));
  const h = await V.relayCheck(R3); assert.equal(h.ok, true); assert.equal(h.name, 'three'); assert.equal(h.version, '1.1.0');
  const bad = await V.relayCheck('http://nowhere.local'); assert.equal(bad.ok, false);
});

test('relay receipts: recipient signs per-relay receipts; relays verify, dedupe and publish them without mailbox ids', async () => {
  const { V, fetchImpl } = await network(), p = people(V);
  await V.sendEnvelope({ k: 'msg', b: 'pay the relays', f: p.A.id, ts: Date.now() }, p.a, p.B);
  const r = await V.relayFetchMulti(p.Bme.mbox, {});
  const sent = await V.sendReceipts(p.b, p.Bme.mbox, r.items); assert.equal(sent.sent, 3);
  const epoch = V.epochOf();
  const list = await (await fetchImpl(`${R2}/api/receipts?epoch=${epoch}`)).json();
  assert.equal(list.items.length, 1); assert.equal(list.relay, R2); assert.ok(!JSON.stringify(list).includes(p.Bme.mbox), 'no mailbox id in public receipts');
  assert.equal(V.verifyReceipt({ ...list.items[0], relay: R2, epoch }), true);
  assert.equal(V.verifyReceipt({ ...list.items[0], relay: R3, epoch }), false, 'a receipt is bound to one relay');
  const it = r.items[0], post = (recs, base = R2) => fetchImpl(`${base}/api/receipt`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ receipts: recs }) }).then((x) => x.json());
  const seq2 = it.relays.find((x) => x.relay === R2).seq;
  assert.equal((await post([V.makeReceipt(p.b, R2, p.Bme.mbox, seq2, it.h)])).duplicate, 1);
  assert.equal((await post([V.makeReceipt(p.b, R3, p.Bme.mbox, seq2, it.h)])).errors[0], 'wrong relay');
  const forged = V.makeReceipt(p.b, R2, p.Bme.mbox, seq2, it.h); forged.sig = forged.sig.replace(/^./, (c) => (c === '0' ? '1' : '0'));
  assert.equal((await post([forged])).errors[0], 'bad signature');
  assert.equal((await post([V.makeReceipt(p.b, R2, p.Bme.mbox, seq2, 'ab'.repeat(32))])).errors[0], 'unknown item');
  assert.equal((await post([V.makeReceipt(p.b, R2, p.Bme.mbox, seq2, it.h, epoch - 5)])).errors[0], 'stale epoch');
  assert.notEqual(V.makeReceipt(p.b, R2, p.Bme.mbox, 1, it.h, epoch).pk, V.makeReceipt(p.b, R2, p.Bme.mbox, 1, it.h, epoch + 1).pk, 'daily receipt keys');
});

test('relay tally: verifies receipts, splits the epoch budget pro rata, keeps unclaimed share in the pool', async () => {
  const { V, fetchImpl } = await network(), p = people(V);
  for (let i = 0; i < 3; i++) await V.sendEnvelope({ k: 'msg', b: 'm' + i, f: p.A.id, ts: Date.now() }, p.a, p.B);
  const r = await V.relayFetchMulti(p.Bme.mbox, {}); assert.equal(r.items.length, 3);
  await V.sendReceipts(p.b, p.Bme.mbox, r.items);
  const epoch = V.epochOf();
  const t = await tallyEpoch({ relays: [{ url: HOME, reward: REWARD }, { url: R2 }, { url: R3 }], epoch, fetchImpl });
  assert.equal(t.totalValid, 9); assert.deepEqual(t.relays.map((x) => x.valid), [3, 3, 3]);
  assert.equal(t.relays[1].reward, REWARD, 'reward address read from /api/info'); assert.equal(t.relays[2].reward, null);
  assert.equal(t.relays[0].payout, EPOCH_BUDGET / 3n); assert.equal(t.relays[2].payout, 0n);
  assert.equal(t.allocated + t.unallocated, EPOCH_BUDGET); assert.ok(t.unallocated >= EPOCH_BUDGET / 3n);
  const recs = await (await fetchImpl(`${R2}/api/receipts?epoch=${epoch}`)).json();
  const pure = tally([{ url: R2, reward: REWARD, receipts: [...recs.items, { ...recs.items[0], sig: '00'.repeat(64) }, recs.items[1]] }], epoch, { perKeyCap: 2 });
  assert.equal(pure.relays[0].invalid, 1); assert.equal(pure.relays[0].duplicate, 1); assert.equal(pure.relays[0].capped, 1); assert.equal(pure.relays[0].valid, 2);
});

test('self-hosted Node relay: HTTP API, operator reward config, persistence across restarts, register check', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'valk-relay-'));
  const env = { RELAY_NAME: 'Freya test relay', REWARD_ADDRESS: REWARD, OPERATOR_CONTACT: '@valknet' };
  let { server, port } = await startServer({ port: 0, host: '127.0.0.1', env, dataDir: dir }), base = `http://127.0.0.1:${port}`;
  try {
    const info = await (await fetch(base + '/api/info')).json();
    assert.equal(info.reward, REWARD); assert.equal(info.name, 'Freya test relay'); assert.equal(info.stores, 'ciphertext only'); assert.equal(info.relay, base);
    assert.equal((await fetch(base + '/api/health')).headers.get('access-control-allow-origin'), '*');
    const mbox = 'ab'.repeat(16);
    assert.equal((await fetch(`${base}/api/mbox/${mbox}`, { method: 'POST', body: 'hello plaintext' })).status, 400, 'plaintext refused');
    assert.equal((await fetch(`${base}/api/mbox/${mbox}`, { method: 'POST', body: 'ᚹᚨᛚᚲᚠᚢᚦ' })).status, 200);
    const reg = await registerCheck(base); assert.equal(reg.ok, true); assert.equal(reg.entry.reward, REWARD); assert.ok(reg.issue.startsWith('https://github.com/ekzege-tech/valknet/issues/new'));
  } finally { await new Promise((r) => server.close(r)); }
  ({ server, port } = await startServer({ port: 0, host: '127.0.0.1', env: {}, dataDir: dir })); base = `http://127.0.0.1:${port}`;
  try {
    const l = await (await fetch(`${base}/api/mbox/${'ab'.repeat(16)}?after=0`)).json();
    assert.equal(l.items.length, 1); assert.equal(l.items[0].data, 'ᚹᚨᛚᚲᚠᚢᚦ');
    assert.equal((await (await fetch(base + '/api/info')).json()).reward, null, 'no reward address configured');
  } finally { await new Promise((r) => server.close(r)); }
  assert.ok(new FileStore(path.join(dir, 'relay.json')).names.size >= 1);
});

test('Cloudflare relay template: worker.js runs with Durable Objects and serves the relay API', async () => {
  const core = pathToFileURL(path.resolve('relay/relay-core.mjs')).href;
  const src = fs.readFileSync('relay/cloudflare/worker.js', 'utf8').replace("import { DurableObject } from 'cloudflare:workers';", 'class DurableObject { constructor(ctx, env) { this.ctx = ctx; this.env = env; } }').replace("'../relay-core.mjs'", JSON.stringify(core));
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'valk-cf-')), 'worker.mjs'); fs.writeFileSync(file, src);
  const mod = await import(pathToFileURL(file).href), store = new FileStore(null), objs = new Map();
  const env = { RELAY_NAME: 'cf', REWARD_ADDRESS: REWARD, RELAY: { idFromName: (n) => n, get: (id) => { if (!objs.has(id)) objs.set(id, new mod.Relay({ storage: store.storage(id) }, {})); return objs.get(id); } } };
  const f = (p, init) => mod.default.fetch(new Request('https://relay.example' + p, init), env);
  assert.equal((await (await f('/api/info')).json()).reward, REWARD);
  const toml = fs.readFileSync('relay/cloudflare/wrangler.toml', 'utf8'); assert.match(toml, /REWARD_ADDRESS/); assert.match(toml, /new_sqlite_classes = \["Relay"\]/);
  const mbox = 'cd'.repeat(16);
  assert.equal((await f(`/api/mbox/${mbox}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ data: 'ᛩᚹᚨᛚᚲᚠ', exp: Date.now() + 60_000 }) })).status, 200);
  const l = await (await f(`/api/mbox/${mbox}?after=0`)).json(); assert.equal(l.items.length, 1); assert.ok(l.items[0].exp);
  assert.match(await (await f('/')).text(), /ValkNet relay/);
  assert.equal((await f('/api/faucet')).status, 404, 'community relays have no faucet');
});

test('relay hops: messages go client → entry relay → exit relay; the entry never sees the mailbox, the exit never sees the client', async () => {
  const { V, fetchImpl } = await network(), p = people(V), realFetch = globalThis.fetch, seen = [];
  globalThis.fetch = async (url, init) => { if (String(url).endsWith('/api/hop-in')) seen.push(String(init.body)); return fetchImpl(url, init); }; // relay → relay calls
  const cf = V.APP.fetch; const bodies = []; V.APP.fetch = async (url, init) => { if (String(url).endsWith('/api/hop')) bodies.push(String(init.body)); return cf(url, init); };
  try {
    V.APP.hopStats.hop = V.APP.hopStats.direct = 0;
    await V.sendEnvelope({ k: 'msg', b: 'two hops', f: p.A.id, ts: Date.now() }, p.a, p.B);
    assert.ok(V.APP.hopStats.hop >= 3 && V.APP.hopStats.direct === 0, JSON.stringify(V.APP.hopStats));
    assert.ok(bodies.length >= 3 && bodies.every((b) => !b.includes(p.Bme.mbox)), 'entry relay sees no mailbox id');
    assert.ok(seen.length >= 3 && seen.every((b) => !b.includes(p.Bme.mbox) && !b.includes('"to"')), 'relay→relay blob is opaque');
    assert.notEqual(V.APP.lastRoute.entry, V.APP.lastRoute.exit);
    const r = await V.relayFetchMulti(p.Bme.mbox, {}); assert.equal(r.items.length, 1);
    const o = V.openEnvelope(r.items[0].data, p.b); assert.equal(o.body.b, 'two hops');
    // a tampered hop blob is rejected by the exit relay; a relay will not forward to itself or to plain http from https
    const bad = await fetchImpl(`${R2}/api/hop-in`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ eph: 'AAAA', iv: 'AAAA', ct: 'AAAA' }) });
    assert.equal(bad.status, 400);
    const self = await fetchImpl(`${R2}/api/hop`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ to: R2, eph: 'AA', iv: 'AA', ct: 'AA' }) });
    assert.equal(self.status, 400);
    // hops off → direct posts
    V.APP.hops = false; await V.sendEnvelope({ k: 'msg', b: 'direct', f: p.A.id, ts: Date.now() }, p.a, p.B); assert.ok(V.APP.hopStats.direct >= 3); V.APP.hops = true;
  } finally { globalThis.fetch = realFetch; V.APP.fetch = cf; }
});
