import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  HTML_PATHS, PRIVACY_LINE, REFERRER_BUCKETS, STATS_NOTE,
  bucketReferrer, increment, isSkippedUserAgent, keyMatches, memoryKv,
  providedKey, readStats, shouldCount, statsResponse, workerStatsSource,
} from '../tools/playground-stats.mjs';

const chrome = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const safari = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';
const headers = (h) => ({ method: 'GET', headers: { get: (k) => h[k.toLowerCase()] ?? h[k] ?? null } });

test('referrer hosts are bucketed; full URLs are not kept', () => {
  assert.equal(bucketReferrer('https://x.com/user/status/1?s=20'), 'x.com/t.co');
  assert.equal(bucketReferrer('https://twitter.com/user'), 'x.com/t.co');
  assert.equal(bucketReferrer('https://t.co/abc'), 'x.com/t.co');
  assert.equal(bucketReferrer('https://t.me/valknet'), 't.me/telegram');
  assert.equal(bucketReferrer('https://telegram.org/blog'), 't.me/telegram');
  assert.equal(bucketReferrer('https://github.com/ekzege-tech/valknet'), 'github.com');
  assert.equal(bucketReferrer('https://www.reddit.com/r/solana/'), 'reddit.com');
  assert.equal(bucketReferrer('https://old.reddit.com/r/crypto/'), 'reddit.com');
  assert.equal(bucketReferrer('https://habr.com/ru/articles/1/'), 'habr.com');
  assert.equal(bucketReferrer('https://news.ycombinator.com/item?id=1'), 'news.ycombinator.com');
  assert.equal(bucketReferrer('https://example.com/path?q=1'), 'other');
  assert.equal(bucketReferrer(''), 'direct');
  assert.equal(bucketReferrer(null), 'direct');
  assert.equal(bucketReferrer('https://valknet-playground.valknet.workers.dev/whitepaper'), 'direct');
  assert.equal(bucketReferrer('https://valknet-playground.valknet.workers.dev/', 'valknet-playground.valknet.workers.dev'), 'direct');
  for (const b of REFERRER_BUCKETS) assert.equal(typeof b, 'string');
});

test('bots, curl, python, wrangler, headless and health-check UAs are skipped; browsers are not', () => {
  assert.equal(isSkippedUserAgent(chrome), false);
  assert.equal(isSkippedUserAgent(safari), false);
  assert.equal(isSkippedUserAgent('Mozilla/5.0 (Linux; Android 14; CUBOT X70) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36'), false);
  for (const ua of [
    'curl/8.5.0',
    'Wget/1.21',
    'python-requests/2.32.0',
    'Python/3.12 aiohttp/3.9.0',
    'python-urllib3/2.0',
    'wrangler/4.20.0',
    'Cloudflare-Wrangler',
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/131.0.0.0 Safari/537.36',
    'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
    'kube-probe/1.29',
    'HealthCheck/1.0',
    'Mozilla/5.0 (compatible; pingdom.com_bot_version_1.0)',
    '',
    undefined,
  ]) assert.equal(isSkippedUserAgent(ua), true, String(ua));
});

test('only GET requests for HTML pages are counted', () => {
  assert.equal(shouldCount({ method: 'GET', path: '/', ua: chrome }), true);
  assert.equal(shouldCount({ method: 'GET', path: '/whitepaper', ua: chrome }), true);
  assert.equal(shouldCount({ method: 'GET', path: '/tokenomics', ua: chrome }), true);
  assert.equal(shouldCount({ method: 'GET', path: '/run-a-relay', ua: chrome }), true);
  assert.equal(shouldCount({ method: 'HEAD', path: '/', ua: chrome }), false);
  assert.equal(shouldCount({ method: 'GET', path: '/WHITEPAPER.md', ua: chrome }), false);
  assert.equal(shouldCount({ method: 'GET', path: '/relays.json', ua: chrome }), false);
  assert.equal(shouldCount({ method: 'GET', path: '/stats', ua: chrome }), false);
  assert.equal(shouldCount({ method: 'GET', path: '/', ua: 'curl/8.5.0' }), false);
  assert.deepEqual(HTML_PATHS, ['/', '/whitepaper', '/tokenomics', '/run-a-relay']);
});

test('increment stores only day, path and referrer bucket aggregates', async () => {
  const kv = memoryKv();
  await increment(kv, { day: '2026-12-05', path: '/', referrer: 'x.com/t.co' });
  await increment(kv, { day: '2026-12-05', path: '/', referrer: 'direct' });
  await increment(kv, { day: '2026-12-05', path: '/whitepaper', referrer: 'x.com/t.co' });
  await increment(kv, { day: '2026-12-04', path: '/', referrer: 't.me/telegram' });
  const stats = await readStats(kv);
  assert.equal(stats.timezone, 'UTC');
  assert.equal(stats.total, 4);
  assert.equal(stats.note, STATS_NOTE);
  assert.deepEqual(stats.days[0], {
    day: '2026-12-05',
    views: 3,
    paths: { '/': 2, '/whitepaper': 1 },
    referrers: { 'x.com/t.co': 2, direct: 1 },
  });
  assert.deepEqual(stats.days[1], {
    day: '2026-12-04',
    views: 1,
    paths: { '/': 1 },
    referrers: { 't.me/telegram': 1 },
  });
  const raw = await kv.get('day:2026-12-05');
  assert.equal(raw.includes('http'), false);
  assert.equal(raw.includes('Mozilla'), false);
  assert.equal(raw.includes('192.168'), false);
});

test('/stats requires the key and never reflects it', async () => {
  const kv = memoryKv();
  await increment(kv, { day: '2026-12-05', path: '/', referrer: 'direct' });
  const env = { STATS: kv, STATS_KEY: 'test-secret-key' };
  const unauth = await statsResponse(headers({}), env);
  assert.equal(unauth.status, 401);
  const bad = await statsResponse(headers({ authorization: 'Bearer no' }), env);
  assert.equal(bad.status, 401);
  const ok = await statsResponse(headers({ authorization: 'Bearer test-secret-key' }), env);
  assert.equal(ok.status, 200);
  const json = JSON.parse(await ok.text());
  assert.equal(json.total, 1);
  assert.equal(JSON.stringify(json).includes('test-secret-key'), false);
  const alt = await statsResponse(headers({ 'x-stats-key': 'test-secret-key' }), env);
  assert.equal(alt.status, 200);
  assert.equal(keyMatches('test-secret-key', 'test-secret-key'), true);
  assert.equal(keyMatches('test-secret-key', 'other-secret-key'), false);
  assert.equal(providedKey(headers({ authorization: 'Bearer abc' })), 'abc');
});

test('site privacy line is honest and the worker source inlines the counter', () => {
  const idx = fs.readFileSync(new URL('../playground/index.html', import.meta.url), 'utf8');
  const docs = ['whitepaper.html', 'tokenomics.html', 'run-a-relay.html'].map((f) =>
    fs.readFileSync(new URL('../playground/' + f, import.meta.url), 'utf8'));
  assert.ok(idx.includes(PRIVACY_LINE));
  for (const html of docs) assert.ok(html.includes(PRIVACY_LINE));
  const src = workerStatsSource();
  assert.ok(src.includes('function shouldCount') && src.includes('function statsResponse'));
  assert.ok(!src.includes('export '));
  const deploy = fs.readFileSync(new URL('../tools/playground-deploy-code.mjs', import.meta.url), 'utf8');
  assert.ok(deploy.includes('workerStatsSource') && deploy.includes('keep_bindings'));
});
