// Headless Chrome (CDP) проверка UI ValkNet App: создание хранилища, вкладки, скриншоты, ошибки JS.
//   node tools/app-ui-check.mjs <url> <out-prefix> [--mobile]
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const url = process.argv[2] || 'http://127.0.0.1:8787/', pre = process.argv[3] || '/tmp/app', mobile = process.argv.includes('--mobile');
const W = mobile ? 412 : 1280, H = mobile ? 915 : 1000, port = 9335 + (mobile ? 1 : 0);
const chrome = spawn('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--no-proxy-server', `--user-data-dir=/tmp/vk-app-cdp-${port}-${Date.now()}`, `--remote-debugging-port=${port}`, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const errors = [];
try {
  let targets; for (let i = 0; i < 50; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); break; } catch { await sleep(200); } }
  const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
  let id = 0; const pending = new Map();
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errors.push('console: ' + d.params.args.map((a) => a.value || a.description).join(' ')); pending.get(d.id)?.(d); };
  const cmd = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (expr) => (await cmd('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
  const shot = async (name) => { const r = await cmd('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(`${pre}-${name}.png`, Buffer.from(r.result.data, 'base64')); console.log('screenshot', `${pre}-${name}.png`); };
  await cmd('Runtime.enable'); await cmd('Page.enable');
  await cmd('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: mobile ? 2 : 1, mobile });
  await cmd('Page.navigate', { url }); await sleep(2500);
  await shot('start');
  await ev(`document.getElementById('bCreate').click()`); await sleep(3500);
  console.log('state', await ev(`JSON.stringify({ addr: VALK_UI.state && VALK.parseSolanaSecret(VALK_UI.state.sol).address, view: document.querySelector('.view.on').id, bal: document.getElementById('balSol').textContent, sw: !!navigator.serviceWorker })`));
  await shot('wallet');
  for (const v of ['chat', 'private', 'keys']) { await ev(`document.querySelector('nav.tabs button[data-v=${v}]').click()`); await sleep(1200); await shot(v); }
  console.log('poll', await ev(`document.getElementById('pollState').textContent`));
  console.log('errors', JSON.stringify(errors));
  ws.close();
} finally { chrome.kill(); }
