// Check a new relay and prepare its registry entry.
//   node tools/relay-register.mjs https://my-relay.example.workers.dev
// Runs health/info/CORS checks and a ciphertext round trip (a throwaway packet that expires in 2 minutes),
// then prints the JSON entry and a link to open a registry request on GitHub. The maintainer adds the entry to
// relays/registry.json, re-signs (node tools/registry-sign.mjs) and redeploys the site and the app.
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { fetchJson, origin } from './relay-lib.mjs';
import { checkRelay } from './relay-health.mjs';

const RUNES = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟᚪᚫᚣᛠᛡᛢᛣᛤ';
export async function registerCheck(url, { fetchImpl = fetch } = {}) {
  const o = origin(url), h = await checkRelay(o, { fetchImpl });
  if (!h.ok) return { ok: false, step: 'health', ...h };
  const mbox = crypto.randomBytes(16).toString('hex'), data = 'ᚹᚨᛚᚲ' + [...crypto.randomBytes(48)].map((b) => [...RUNES][b % 32]).join('');
  const p = await fetchJson(`${o}/api/mbox/${mbox}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ data, exp: Date.now() + 120_000 }) }, { fetchImpl });
  if (!p.ok) return { ok: false, step: 'post', ...h, error: `POST HTTP ${p.status}` };
  const g = await fetchJson(`${o}/api/mbox/${mbox}?after=0`, {}, { fetchImpl });
  if (!g.ok || !(g.body.items || []).some((it) => it.data === data)) return { ok: false, step: 'roundtrip', ...h, error: 'packet did not come back' };
  const entry = { url: o, name: h.name || new URL(o).host, operator: '', reward: h.reward || '', kind: 'self-hosted', added: new Date().toISOString().slice(0, 10) };
  const issue = `https://github.com/ekzege-tech/valknet/issues/new?title=${encodeURIComponent('Relay registry: ' + new URL(o).host)}&body=${encodeURIComponent('Please add my relay to the ValkNet devnet registry.\n\n```json\n' + JSON.stringify(entry, null, 1) + '\n```\n\nChecked with tools/relay-register.mjs: health, CORS and round trip OK.')}`;
  return { ok: true, ...h, entry, issue };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const url = process.argv[2]; if (!url) { console.error('usage: node tools/relay-register.mjs <relay URL>'); process.exit(2); }
  const r = await registerCheck(url);
  if (!r.ok) { console.error(`✖ ${r.url}: ${r.step} failed — ${r.error}`); process.exit(1); }
  console.log(`✔ ${r.url} is a working ValkNet relay (${r.ms} ms, v${r.version}, reward ${r.reward || 'NOT SET — add REWARD_ADDRESS'})\n\nRegistry entry:\n${JSON.stringify(r.entry, null, 1)}\n\nRequest listing (opens a prefilled GitHub issue):\n${r.issue}`);
}
