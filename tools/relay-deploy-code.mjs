// JS for the Cloudflare MCP `execute` tool: deploy the self-hostable relay template (relay/cloudflare) as its own Worker.
//   node tools/relay-deploy-code.mjs <script-name> [--first] [--name "Relay name"] [--reward <solana addr>] > app/bundle/deploy-relay.js
// --first adds the Durable Object migration (only on the very first upload) and enables the workers.dev route.
// Self-hosters normally just run `npx wrangler deploy` in relay/cloudflare; this tool is the same upload without wrangler.
import fs from 'node:fs';
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const name = args[0]; if (!/^[a-z0-9-]{3,63}$/.test(name || '')) throw new Error('usage: relay-deploy-code.mjs <script-name> [--first]');
const first = args.includes('--first');
const worker = fs.readFileSync(new URL('../relay/cloudflare/worker.js', import.meta.url), 'utf8').replace("from '../relay-core.mjs'", "from './relay-core.mjs'");
const core = fs.readFileSync(new URL('../relay/relay-core.mjs', import.meta.url), 'utf8');
const vars = { RELAY_NAME: opt('--name', 'ValkNet relay'), REWARD_ADDRESS: opt('--reward', ''), OPERATOR_CONTACT: opt('--contact', '') };
const metadata = {
  main_module: 'worker.js', compatibility_date: '2026-01-01', compatibility_flags: ['global_fetch_strictly_public'], // relay → relay hops over the public internet
  bindings: [{ type: 'durable_object_namespace', name: 'RELAY', class_name: 'Relay' }, ...Object.entries(vars).map(([k, v]) => ({ type: 'plain_text', name: k, text: v }))],
  ...(first ? { migrations: { new_tag: 'v1', new_sqlite_classes: ['Relay'] } } : {}),
};
process.stdout.write(`async () => {
  const form = new FormData();
  form.append('metadata', new Blob([${JSON.stringify(JSON.stringify(metadata))}], { type: 'application/json' }));
  form.append('worker.js', new Blob([${JSON.stringify(worker)}], { type: 'application/javascript+module' }), 'worker.js');
  form.append('relay-core.mjs', new Blob([${JSON.stringify(core)}], { type: 'application/javascript+module' }), 'relay-core.mjs');
  const r = await cloudflare.request({ method: 'PUT', path: \`/accounts/\${accountId}/workers/scripts/${name}\`, body: form });
  let sub = null;
  ${first ? `sub = await cloudflare.request({ method: 'POST', path: \`/accounts/\${accountId}/workers/scripts/${name}/subdomain\`, body: { enabled: true, previews_enabled: false } }).then((x) => x.success, (e) => String(e.message || e));` : ''}
  return { success: r.success, errors: r.errors, etag: r.result && r.result.etag, subdomain: sub };
}`);
