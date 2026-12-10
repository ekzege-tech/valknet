// Quantum Legacy (dead man's switch): client packages (hybrid PQ encryption per heir + hybrid signature) and the relay logic
// (signed heartbeats, alarm-driven warnings and release, cancellation, replay / size / rate checks). No network.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadCore, localWorker } from '../tools/app-local.mjs';
import { LegacyOps, LEGACY_DAY, LEGACY_MAX_BODY } from '../relay/legacy-core.mjs';

const V = loadCore();
const enc = new TextEncoder();
const sha256hex = async (t) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(t)))].map((b) => b.toString(16).padStart(2, '0')).join('');
class Mem {
  constructor() { this.m = new Map(); this.alarmAt = null; }
  async get(k) { return structuredClone(this.m.get(k)); }
  async put(k, v) { if (typeof k === 'object') for (const [a, b] of Object.entries(k)) this.m.set(a, structuredClone(b)); else this.m.set(k, structuredClone(v)); }
  async delete(k) { for (const x of [].concat(k)) this.m.delete(x); }
  async setAlarm(t) { this.alarmAt = t; } async deleteAlarm() { this.alarmAt = null; }
}
function deps() {
  const sent = [];
  return { sent, sha256hex,
    verify: (pk, text, sig) => { try { return V.hybridVerify(V.b64uDec(pk), enc.encode(text), V.b64uDec(sig)); } catch (_) { return false; } },
    keyId: (pk) => V.hexOf(V.sigPkHash(V.b64uDec(pk))),
    deliver: async (mbox, data, exp) => { sent.push({ mbox, data, exp }); } };
}
const owner = V.rnd(32), heir1 = V.rnd(32), heir2 = V.rnd(32), stranger = V.rnd(32);
const C = (sk) => V.parseContact(V.myContact(sk).meta);
const H = (sk) => V.hexOf(V.sigIdOf(sk).h);
const T0 = Date.UTC(2026, 11, 10);

test('legacy: package decrypts only for each heir, carries message + vault access, hybrid-signed by the owner', () => {
  const req = V.legacyBuild(owner, [C(heir1), C(heir2)], { days: 30, message: 'Ключи в сейфе ❤', vault: { sk: V.secretOf(owner), pos: 5 }, name: 'Nik', ts: T0 });
  assert.equal(req.op, 'set'); assert.equal(req.p.heirs.length, 2); assert.equal(req.h, H(owner));
  assert.ok(req.p.warn.d7 && req.p.warn.d1);
  for (const [sk, i] of [[heir1, 0], [heir2, 1]]) {
    const pkg = req.p.heirs[i]; assert.equal(pkg.mbox, C(sk).mbox);
    assert.ok(!pkg.data.includes('Ключи')); // ciphertext only
    const o = V.openEnvelope(pkg.data, sk);
    assert.equal(o.body.k, 'inh'); assert.equal(o.body.msg, 'Ключи в сейфе ❤'); assert.equal(o.body.days, 30);
    assert.equal(o.body.vault.sk, V.secretOf(owner)); assert.equal(o.body.vault.pos, 5);
    assert.equal(o.sig.ok, true); assert.equal(o.sig.h, H(owner)); assert.ok(V.verifySender(C(owner), o.senderPub));
  }
  assert.throws(() => V.openEnvelope(req.p.heirs[0].data, heir2)); assert.throws(() => V.openEnvelope(req.p.heirs[0].data, stranger));
  const w = V.openEnvelope(req.p.warn.d1, owner); assert.equal(w.body.k, 'inhw'); assert.equal(w.body.d, 1);
  const m = V.legacyBuild(owner, [C(heir1)], { days: 7, message: 'only words', ts: T0 });
  assert.equal(m.p.warn.d7, undefined); assert.equal(V.openEnvelope(m.p.heirs[0].data, heir1).body.vault, undefined);
  assert.throws(() => V.legacyBuild(owner, [C(heir1)], { days: 30, message: '' }), /message or include vault/);
  assert.throws(() => V.legacyBuild(owner, [C(heir1), C(heir2), C(stranger), C(V.rnd(32))], { days: 30, message: 'x' }), /1 to 3/);
  assert.throws(() => V.legacyBuild(owner, [C(heir1)], { days: 12, message: 'x' }), /period/);
});

test('legacy: heartbeat is accepted only with the registered owner signature; replays and tampering are refused', async () => {
  const st = new Mem(), d = deps(), h = H(owner);
  const set = await LegacyOps.op(st, V.legacyBuild(owner, [C(heir1)], { days: 30, message: 'hi', ts: T0 }), h, d, T0);
  assert.equal(set.active, true); assert.equal(set.deadline, T0 + 30 * LEGACY_DAY); assert.equal(st.alarmAt, T0 + 23 * LEGACY_DAY);
  const t1 = T0 + 10 * LEGACY_DAY, beat = V.legacyReq(owner, 'beat', null, t1);
  const ok = await LegacyOps.op(st, beat, h, d, t1); assert.equal(ok.deadline, t1 + 30 * LEGACY_DAY); assert.equal(st.alarmAt, t1 + 23 * LEGACY_DAY);
  assert.equal((await LegacyOps.op(st, beat, h, d, t1 + 1000)).status, 409, 'replayed heartbeat');
  const forged = { ...V.legacyReq(stranger, 'beat', null, t1 + 2000), h };
  assert.equal((await LegacyOps.op(st, forged, h, d, t1 + 2000)).status, 403, 'heartbeat signed by another key');
  const evil = V.legacyBuild(owner, [C(stranger)], { days: 30, message: 'x', ts: t1 + 3000 }); evil.p.heirs[0].mbox = C(heir2).mbox;
  assert.equal((await LegacyOps.op(st, evil, h, d, t1 + 3000)).status, 403, 'tampered payload');
  const steal = V.legacyBuild(stranger, [C(stranger)], { days: 7, message: 'x', ts: t1 + 4000 });
  assert.equal((await LegacyOps.op(st, { ...steal, h }, h, d, t1 + 4000)).status, 400, 'someone else\'s key cannot overwrite');
  assert.equal((await LegacyOps.op(st, V.legacyReq(owner, 'beat', null, t1 - 3600_000), h, d, t1 + 5000)).status, 400, 'stale timestamp');
  assert.equal(d.sent.length, 0);
});

test('legacy: nothing is released before the timeout; warnings go to the owner at 7 days and 1 day', async () => {
  const st = new Mem(), d = deps(), h = H(owner), own = V.myContact(owner).mbox;
  const r = await LegacyOps.op(st, V.legacyBuild(owner, [C(heir1), C(heir2)], { days: 30, message: 'bye', ts: T0 }), h, d, T0), dl = r.deadline;
  assert.equal((await LegacyOps.alarm(st, d, T0 + LEGACY_DAY)).fired, 'wait'); // early wake-up
  assert.equal((await LegacyOps.alarm(st, d, dl - 7 * LEGACY_DAY)).fired, 'warn7');
  assert.equal(d.sent.length, 1); assert.equal(d.sent[0].mbox, own); assert.equal(V.openEnvelope(d.sent[0].data, owner).body.d, 7);
  assert.equal(st.alarmAt, dl - LEGACY_DAY);
  assert.equal((await LegacyOps.alarm(st, d, dl - LEGACY_DAY)).fired, 'warn1'); assert.equal(st.alarmAt, dl);
  assert.equal((await LegacyOps.alarm(st, d, dl - 1)).fired, 'wait');
  assert.ok(d.sent.every((x) => x.mbox === own), 'no heir got anything before the deadline');
  const b = await LegacyOps.op(st, V.legacyReq(owner, 'beat', null, dl - 10), h, d, dl - 10); // owner came back
  assert.equal(b.rewarn, true); assert.equal(b.deadline, dl - 10 + 30 * LEGACY_DAY);
  assert.equal((await LegacyOps.alarm(st, d, dl + 5)).fired, 'wait'); assert.ok(d.sent.every((x) => x.mbox === own));
});

test('legacy: at the deadline the alarm delivers each heir\'s ciphertext to that heir\'s mailbox, once', async () => {
  const st = new Mem(), d = deps(), h = H(owner);
  const r = await LegacyOps.op(st, V.legacyBuild(owner, [C(heir1), C(heir2)], { days: 7, message: 'the end', vault: { sk: V.secretOf(owner), pos: 1 }, ts: T0 }), h, d, T0);
  assert.equal(st.alarmAt, r.deadline - LEGACY_DAY); // 7-day period: no 7-day warning
  await LegacyOps.alarm(st, d, r.deadline - LEGACY_DAY); assert.equal(d.sent.length, 1);
  assert.equal((await LegacyOps.alarm(st, d, r.deadline)).fired, 'release');
  const heirs = d.sent.slice(1); assert.deepEqual(heirs.map((x) => x.mbox), [C(heir1).mbox, C(heir2).mbox]);
  assert.equal(V.openEnvelope(heirs[0].data, heir1).body.msg, 'the end'); assert.equal(V.openEnvelope(heirs[1].data, heir2).body.vault.sk, V.secretOf(owner));
  assert.equal(st.alarmAt, null); const rec = await st.get('rec'); assert.ok(rec.released); assert.equal(rec.heirs, undefined, 'ciphertext forgotten after delivery');
  assert.equal((await LegacyOps.alarm(st, d, r.deadline + LEGACY_DAY)).fired, 'none'); assert.equal(d.sent.length, 3);
  const after = await LegacyOps.op(st, V.legacyReq(owner, 'beat', null, r.deadline + 1000), h, d, r.deadline + 1000);
  assert.equal(after.released, true); assert.equal(after.active, false);
});

test('legacy: cancellation (signed) deletes the packages and the alarm; old requests cannot revive it', async () => {
  const st = new Mem(), d = deps(), h = H(owner), set = V.legacyBuild(owner, [C(heir1)], { days: 30, message: 'x', ts: T0 });
  await LegacyOps.op(st, set, h, d, T0);
  assert.equal((await LegacyOps.op(st, { ...V.legacyReq(stranger, 'cancel', null, T0 + 1), h }, h, d, T0 + 1)).status, 403);
  const c = await LegacyOps.op(st, V.legacyReq(owner, 'cancel', null, T0 + 2), h, d, T0 + 2); assert.equal(c.cancelled, true);
  assert.equal(st.alarmAt, null); assert.equal(await st.get('rec'), undefined);
  assert.equal((await LegacyOps.alarm(st, d, T0 + 40 * LEGACY_DAY)).fired, 'none'); assert.equal(d.sent.length, 0);
  assert.equal((await LegacyOps.op(st, set, h, d, T0 + 3)).status, 409, 'replayed old set');
  assert.equal((await LegacyOps.op(st, V.legacyReq(owner, 'beat', null, T0 + 4), h, d, T0 + 4)).status, 404);
});

test('legacy: worker API stores, beats, caps size and cancels; relay sees only ciphertext', async () => {
  const w = await localWorker(), post = (body) => w.fetch(new Request('http://valk.local/api/legacy', { method: 'POST', headers: { 'content-type': 'application/json' }, body }));
  const req = V.legacyBuild(owner, [C(heir1)], { days: 90, message: 'secret words', vault: { sk: V.secretOf(owner), pos: 2 } });
  const r1 = await post(JSON.stringify(req)), j1 = await r1.json(); assert.equal(r1.status, 200, JSON.stringify(j1)); assert.equal(j1.active, true); assert.equal(j1.heirs, 1);
  const obj = w.objs.get('legacy:' + H(owner)); assert.ok(obj); const stored = JSON.stringify([...obj.ctx.storage.m.values()]);
  assert.ok(!stored.includes('secret words') && !stored.includes(V.secretOf(owner)), 'no plaintext at the relay');
  assert.ok(obj.ctx.storage.alarmAt > Date.now());
  const r2 = await post(JSON.stringify(V.legacyReq(owner, 'beat', null, Date.now() + 5))); assert.equal(r2.status, 200);
  const bad = { ...V.legacyReq(stranger, 'beat', null, Date.now() + 10), h: H(owner) }; assert.equal((await post(JSON.stringify(bad))).status, 403);
  assert.equal((await post('x'.repeat(LEGACY_MAX_BODY + 1))).status, 413);
  const r3 = await post(JSON.stringify(V.legacyReq(owner, 'cancel', null, Date.now() + 20))); assert.equal((await r3.json()).cancelled, true);
  assert.equal(obj.ctx.storage.alarmAt, null);
});

test('legacy: worker Durable Object alarm posts the heir package into the heir mailbox', async () => {
  const w = await localWorker(), req = V.legacyBuild(owner, [C(heir2)], { days: 7, message: 'delivered' });
  const r = await w.fetch(new Request('http://valk.local/api/legacy', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(req) }));
  assert.equal(r.status, 200);
  const obj = w.objs.get('legacy:' + H(owner)), rec = obj.ctx.storage.m.get('rec'); rec.deadline = Date.now() - 1; obj.ctx.storage.m.set('rec', rec);
  await obj.alarm();
  const box = await (await w.fetch(new Request('http://valk.local/api/mbox/' + C(heir2).mbox))).json();
  assert.equal(box.items.length, 1); assert.equal(V.openEnvelope(box.items[0].data, heir2).body.msg, 'delivered');
});

