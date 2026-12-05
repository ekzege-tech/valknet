// Anonymous HTML page-view counters for the playground Worker.
// Counts only: UTC day + path + referrer host bucket. No IPs, cookies, full URLs or user agents.
export const REFERRER_BUCKETS = ['x.com/t.co', 't.me/telegram', 'github.com', 'reddit.com', 'habr.com', 'news.ycombinator.com', 'other', 'direct'];
export const PRIVACY_LINE = 'This site keeps anonymous page-view counts (path and referrer host bucket, by day). No IP addresses, cookies, full URLs or user agents are stored.';

/** Worker-safe source (no imports/exports) inlined into the playground Worker. */
export function workerStatsSource() {
  return `
const HTML_PATHS = ['/', '/whitepaper', '/tokenomics', '/run-a-relay'];
const STATS_NOTE = 'Anonymous HTML page views only. Bots and scripted checks are excluded. No IP addresses, cookies, full URLs or user agents are stored.';

function utcDay(d) {
  return (d || new Date()).toISOString().slice(0, 10);
}

function bucketReferrer(referer, requestHost) {
  if (!referer || !String(referer).trim()) return 'direct';
  let host;
  try { host = new URL(referer).hostname.toLowerCase(); } catch { return 'other'; }
  if (!host) return 'direct';
  const h = host.replace(/^www\\./, '');
  const req = (requestHost || '').toLowerCase().replace(/:\\d+$/, '');
  if (req && (h === req || host === req)) return 'direct';
  if (h === 'valknet-playground.valknet.workers.dev') return 'direct';
  if (h === 'x.com' || h === 'twitter.com' || h === 't.co') return 'x.com/t.co';
  if (h === 't.me' || h === 'telegram.org' || h === 'telegram.me' || h.endsWith('.telegram.org') || h.endsWith('.t.me')) return 't.me/telegram';
  if (h === 'github.com' || h.endsWith('.github.com')) return 'github.com';
  if (h === 'reddit.com' || h.endsWith('.reddit.com')) return 'reddit.com';
  if (h === 'habr.com' || h.endsWith('.habr.com') || h === 'habr.ru') return 'habr.com';
  if (h === 'news.ycombinator.com' || h === 'ycombinator.com') return 'news.ycombinator.com';
  return 'other';
}

function isSkippedUserAgent(ua) {
  if (!ua || !String(ua).trim()) return true;
  const s = String(ua).toLowerCase();
  if (/\\bcubot\\b/.test(s)) return /crawler|spider|headless|curl|wget|wrangler|python/.test(s);
  return /bot|crawler|crawl|spider|slurp|facebookexternalhit|facebot|ia_archiver|embedly/.test(s)
    || /\\bcurl\\b|\\bwget\\b|\\bhttpie\\b|httpclient|libwww|go-http-client|\\bokhttp\\b|python-requests|python-urllib|python-httpx|\\baiohttp\\b|python\\/\\d/.test(s)
    || /\\bwrangler\\b|miniflare|\\bworkerd\\b|cloudflare-wrangler/.test(s)
    || /headlesschrome|\\bheadless\\b|phantomjs|selenium|puppeteer|playwright|chrome-lighthouse|gtmetrix|pagespeed/.test(s)
    || /healthcheck|health-check|health_check|\\buptime\\b|pingdom|statuscake|site24x7|kube-probe|googlehc|amazon-route53/.test(s)
    || /node-fetch|\\bundici\\b|\\baxios\\/|postmanruntime|\\binsomnia\\b/.test(s);
}

function shouldCount(opts) {
  opts = opts || {};
  return opts.method === 'GET' && HTML_PATHS.includes(opts.path) && !isSkippedUserAgent(opts.ua);
}

function providedKey(req) {
  const auth = req.headers.get('authorization') || '';
  const m = /^Bearer\\s+(\\S+)/i.exec(auth);
  if (m) return m[1];
  const h = req.headers.get('x-stats-key');
  return h ? String(h).trim() : '';
}

function keyMatches(got, want) {
  if (typeof got !== 'string' || typeof want !== 'string' || !want) return false;
  const enc = new TextEncoder();
  const a = enc.encode(got), b = enc.encode(want);
  if (a.length !== b.length) {
    let x = 0;
    for (let i = 0; i < b.length; i++) x |= b[i];
    return false;
  }
  let x = 0;
  for (let i = 0; i < b.length; i++) x |= a[i] ^ b[i];
  return x === 0;
}

async function increment(kv, rec) {
  const key = 'day:' + rec.day;
  const cur = JSON.parse(await kv.get(key) || '{"views":0,"paths":{},"referrers":{}}');
  cur.views = (cur.views || 0) + 1;
  cur.paths[rec.path] = (cur.paths[rec.path] || 0) + 1;
  cur.referrers[rec.referrer] = (cur.referrers[rec.referrer] || 0) + 1;
  await kv.put(key, JSON.stringify(cur));
  return cur;
}

async function readStats(kv) {
  const listed = await kv.list({ prefix: 'day:' });
  const names = (listed.keys || []).map((k) => k.name).sort().reverse();
  const days = [];
  let total = 0;
  for (const name of names) {
    const row = JSON.parse(await kv.get(name) || 'null');
    if (!row) continue;
    days.push({ day: name.slice(4), views: row.views || 0, paths: row.paths || {}, referrers: row.referrers || {} });
    total += row.views || 0;
  }
  return { timezone: 'UTC', total, days, note: STATS_NOTE };
}

async function statsResponse(req, env) {
  const headers = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return new Response(JSON.stringify({ error: 'method not allowed' }), { status: 405, headers });
  }
  if (!env || !env.STATS_KEY || !keyMatches(providedKey(req), env.STATS_KEY)) {
    return new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401, headers });
  }
  if (!env.STATS) {
    return new Response(JSON.stringify({ error: 'stats unavailable' }), { status: 503, headers });
  }
  const body = JSON.stringify(await readStats(env.STATS));
  return new Response(req.method === 'HEAD' ? null : body, { headers });
}
`.trim() + '\n';
}

const _lib = await import('data:text/javascript,' + encodeURIComponent(workerStatsSource() + `
export { utcDay, bucketReferrer, isSkippedUserAgent, shouldCount, providedKey, keyMatches, increment, readStats, statsResponse, HTML_PATHS, STATS_NOTE };
`));
export const utcDay = _lib.utcDay;
export const bucketReferrer = _lib.bucketReferrer;
export const isSkippedUserAgent = _lib.isSkippedUserAgent;
export const shouldCount = _lib.shouldCount;
export const providedKey = _lib.providedKey;
export const keyMatches = _lib.keyMatches;
export const increment = _lib.increment;
export const readStats = _lib.readStats;
export const statsResponse = _lib.statsResponse;
export const HTML_PATHS = _lib.HTML_PATHS;
export const STATS_NOTE = _lib.STATS_NOTE;

export function memoryKv(init = {}) {
  const m = new Map(Object.entries(init));
  return {
    async get(k) { return m.has(k) ? m.get(k) : null; },
    async put(k, v) { m.set(k, String(v)); },
    async list({ prefix = '' } = {}) {
      return { keys: [...m.keys()].filter((k) => k.startsWith(prefix)).map((name) => ({ name })) };
    },
  };
}
