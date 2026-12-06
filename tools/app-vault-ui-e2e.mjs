// Browser (headless Chrome) + live devnet: a PQ-vault cheque arrives in the app inbox, "Keep in vault" rotates it to an
// owner-only Winternitz key, "Withdraw" moves the VALK to the app wallet. Screenshots for docs.
//   node tools/app-vault-ui-e2e.mjs <app url> <payer keypair.json> [out-prefix]
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { loadCore } from './app-local.mjs';
import { loadSolanaKeypair } from '../src/solana-stealth.js';

const url = process.argv[2] || 'http://127.0.0.1:8797/', payerFile = process.argv[3], pre = process.argv[4] || '/tmp/vault-ui';
const port = 9341, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), errors = [];
const V = loadCore(), payer = loadSolanaKeypair(payerFile);
const chrome = spawn('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--no-proxy-server', `--user-data-dir=/tmp/vk-vault-cdp-${Date.now()}`, `--remote-debugging-port=${port}`, 'about:blank'], { stdio: 'ignore' });
try {
  let targets; for (let i = 0; i < 50; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); break; } catch { await sleep(200); } }
  const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
  let id = 0; const pending = new Map();
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); pending.get(d.id)?.(d); };
  const cmd = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (expr) => (await cmd('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
  const shot = async (name) => { const r = await cmd('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(`${pre}-${name}.png`, Buffer.from(r.result.data, 'base64')); console.log('screenshot', `${pre}-${name}.png`); };
  const until = async (expr, ms = 90000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(expr)) return true; await sleep(1000); } throw new Error('timeout: ' + expr); };
  await cmd('Runtime.enable'); await cmd('Page.enable');
  await cmd('Emulation.setDeviceMetricsOverride', { width: 430, height: 1100, deviceScaleFactor: 1, mobile: true });
  await cmd('Page.navigate', { url }); await sleep(2500);
  await ev(`document.getElementById('bCreate').click()`); await sleep(3000);
  const me = await ev(`JSON.stringify({ meta: VALK.myContact(VALK.secretFrom(VALK_UI.state.sk)).meta, addr: VALK.parseSolanaSecret(VALK_UI.state.sol).address })`).then(JSON.parse);
  console.log('app wallet', me.addr);
  await ev(`document.getElementById('sendCard').scrollIntoView()`); await sleep(400); await shot('send-toggle');
  const st = await V.stealthSendVault(payer, me.meta, 2_000_000_000n, 'quantum vault ᛟ');
  console.log('vault init', V.explorerTx(st.initSig), '\ndeposit   ', V.explorerTx(st.signature), '\nvault     ', st.vault);
  await ev(`document.querySelector('nav.tabs button[data-v=private]').click()`); await sleep(500);
  await ev(`(() => { document.querySelector('#v-private details.fold').open = true; document.getElementById('chqIn').value = ${JSON.stringify(st.note)}; document.getElementById('bChqOpen').click(); })()`);
  await until(`/locked/.test(document.getElementById('chqb0')?.textContent || '')`);
  await ev(`window.scrollTo(0,0)`); await shot('inbox-vault');
  await ev(`document.querySelector('[data-secure="0"]').click()`);
  await until(`VALK_UI.state.cheques[0].status === 'vault'`);
  await until(`/only your key/.test(document.getElementById('chqb0')?.textContent || '')`);
  await shot('inbox-secured'); console.log('secure tx', JSON.stringify(await ev(`VALK_UI.state.cheques[0].claimTxs`)));
  await ev(`document.querySelector('[data-claim="0"]').click()`);
  try { await until(`VALK_UI.state.cheques[0].status === 'claimed'`); } catch (e) { console.log('toast:', await ev(`document.querySelector('.toast')?.textContent || document.body.innerText.slice(-300)`)); throw e; }
  await sleep(1500); await shot('inbox-withdrawn');
  console.log('claim txs', JSON.stringify(await ev(`VALK_UI.state.cheques[0].claimTxs`)));
  const b = await V.getBalances(me.addr); console.log('app wallet VALK', V.fromBase(b.valk));
  console.log('errors', JSON.stringify(errors));
  ws.close(); if (b.valk !== 2_000_000_000n || errors.length) process.exitCode = 1;
} finally { chrome.kill(); }
