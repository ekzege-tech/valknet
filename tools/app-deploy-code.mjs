// Генерирует JS для Cloudflare MCP `execute` (PUT Worker valknet-app + Durable Object relay): node tools/app-deploy-code.mjs > app/bundle/deploy.js
import { buildAll } from './build-app.mjs';
const { worker, version } = buildAll();
process.stdout.write(`async () => {
  const worker = ${JSON.stringify(worker)};
  const metadata = { main_module: 'worker.js', compatibility_date: '2026-01-01', compatibility_flags: ['global_fetch_strictly_public'], bindings: [{ type: 'durable_object_namespace', name: 'RELAY', class_name: 'Relay' }, { type: 'plain_text', name: 'RELAY_NAME', text: 'ValkNet home relay (Odin)' }, { type: 'plain_text', name: 'REWARD_ADDRESS', text: 'F4DBKui3Wz6hyYwR9rcWnNRbbD4j1p8NiiGAPGfrYqmt' }, { type: 'plain_text', name: 'OPERATOR_CONTACT', text: 'https://t.me/valknet' }], keep_bindings: ['secret_text'] };
  const form = new FormData();
  form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
  form.append('worker.js', new Blob([worker], { type: 'application/javascript+module' }), 'worker.js');
  const r = await cloudflare.request({ method: 'PUT', path: \`/accounts/\${accountId}/workers/scripts/valknet-app\`, body: form });
  return { success: r.success, errors: r.errors, version: ${JSON.stringify(version)}, etag: r.result && r.result.etag };
}`);
