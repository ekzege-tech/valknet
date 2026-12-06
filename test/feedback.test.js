// Tester feedback + milestone counters of the app Worker (POST /api/feedback, POST /api/event, GET /api/stats).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { localWorker } from '../tools/app-local.mjs';

const req = (path, body, headers = {}) => new Request('http://valk.local' + path, body === undefined ? { headers } : { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });
const U = (n) => String(n).padStart(24, 'a').replace(/[^a-f0-9]/g, 'b');

test('feedback is stored; counts are public, texts need the stats key', async () => {
  const w = await localWorker({ env: { STATS_KEY: 'k-secret' } });
  let r = await w.fetch(req('/api/feedback', { uid: U(1), worked: 'got tokens', broke: 'inbox slow', contact: '@tester', ua: 'UA', view: 'v-wallet' }));
  assert.equal(r.status, 200); assert.equal((await r.json()).n, 1);
  r = await w.fetch(req('/api/feedback', { uid: U(1), worked: '', broke: '' })); assert.equal(r.status, 400);
  r = await w.fetch(req('/api/feedback', { uid: 'bad', worked: 'x' })); assert.equal(r.status, 400);
  let s = await (await w.fetch(req('/api/stats'))).json();
  assert.equal(s.feedback, 1); assert.equal(s.recent, undefined);
  s = await (await w.fetch(req('/api/stats', undefined, { 'x-stats-key': 'wrong' }))).json(); assert.equal(s.recent, undefined);
  s = await (await w.fetch(req('/api/stats', undefined, { 'x-stats-key': 'k-secret' }))).json();
  assert.equal(s.recent.length, 1); assert.equal(s.recent[0].contact, '@tester'); assert.equal(s.recent[0].broke, 'inbox slow');
});

test('milestones count unique devices once; unknown events are rejected', async () => {
  const w = await localWorker();
  for (const [u, n] of [[1, 'message_sent'], [1, 'message_sent'], [2, 'message_sent'], [1, 'vault_used']]) assert.equal((await w.fetch(req('/api/event', { uid: U(u), name: n }))).status, 200);
  assert.equal((await w.fetch(req('/api/event', { uid: U(1), name: 'drop_table' }))).status, 400);
  const s = await (await w.fetch(req('/api/stats'))).json();
  assert.deepEqual(s.uniqueDevices, { message_sent: 2, vault_used: 1 });
});

test('feedback is rate-limited per network and long text is clipped', async () => {
  const w = await localWorker();
  let last; for (let i = 0; i < 9; i++) last = await w.fetch(req('/api/feedback', { uid: U(i), worked: 'x'.repeat(5000) }));
  assert.equal(last.status, 429);
  const s = await (await w.fetch(req('/api/stats'))).json(); assert.equal(s.feedback, 8);
});
