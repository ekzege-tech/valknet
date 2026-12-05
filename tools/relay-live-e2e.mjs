// Live end-to-end check of the open relay network (devnet): signed registry → fan-out send → merged/deduped receive
// → failover with one relay unreachable → delivery receipts → epoch tally. Uses throwaway identities; no tokens move.
//   node tools/relay-live-e2e.mjs [https://valknet-app.valknet.workers.dev]
import { loadCore } from './app-local.mjs';
import { tallyEpoch } from './relay-tally.mjs';

const APP_URL = process.argv[2] || 'https://valknet-app.valknet.workers.dev';
let block = null;
const fetchImpl = (url, init) => { const abs = String(url).startsWith('/') ? APP_URL + url : String(url); if (block && abs.startsWith(block)) return Promise.reject(new TypeError('blocked for failover test')); return fetch(abs, init); };
const V = loadCore({ fetchImpl }), log = (...a) => console.log(...a);
V.APP.homeUrl = APP_URL;
const reg = await V.loadRegistry(); if (!reg) throw new Error('registry did not verify');
log(`registry seq ${reg.seq}: ${reg.relays.map((r) => r.url).join(', ')}`);
for (const u of V.relayPool()) { const h = await V.relayCheck(u); log(`  health ${V.relayKey(u)}: ${h.ok ? `ok ${h.ms} ms v${h.version} reward ${h.reward || '-'}` : 'DOWN ' + h.err}`); }
const a = V.rnd(32), b = V.rnd(32), A = V.myContact(a), Bme = V.myContact(b), B = V.parseContact(Bme.meta);
const s = await V.sendEnvelope({ k: 'msg', b: 'live multi-relay ᚹᚨᛚᚲ', f: A.id, ts: Date.now() }, a, B, Date.now() + 3600_000);
log(`sent to ${s.delivered.length} relays: ${s.delivered.join(', ')}`);
const r = await V.relayFetchMulti(Bme.mbox, {});
if (r.items.length !== 1) throw new Error(`expected 1 merged item, got ${r.items.length}`);
log(`received 1 message via ${r.items[0].relays.length} relays (deduped): "${V.openEnvelope(r.items[0].data, b).body.b}"`);
const rec = await V.sendReceipts(b, Bme.mbox, r.items); log(`receipts accepted: ${rec.sent}`);
block = APP_URL; // home relay unreachable → failover
const s2 = await V.sendEnvelope({ k: 'msg', b: 'failover', f: A.id, ts: Date.now() }, a, B, Date.now() + 3600_000);
const r2 = await V.relayFetchMulti(Bme.mbox, r.cursors); block = null;
log(`failover: home blocked → delivered via ${s2.delivered.join(', ')}; received ${r2.items.length} (errors: ${r2.errors.map((e) => e.relay).join(', ')})`);
const t = await tallyEpoch({ relays: reg.relays, epoch: V.epochOf() });
log(`tally epoch ${t.epoch}: ${t.relays.map((x) => `${new URL(x.url).host} valid ${x.valid}`).join(' · ')}`);
log(r.items[0].relays.length >= 2 && r2.items.length === 1 && rec.sent >= 2 ? 'LIVE MULTI-RELAY E2E: OK' : 'LIVE MULTI-RELAY E2E: PARTIAL');
