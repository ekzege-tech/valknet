// Живой e2e через настоящий UI (headless Chrome, мобильный вид) ↔ собеседник на Node (то же app/core.js):
//   node tools/app-ui-e2e.mjs --payer <devnet keypair.json> [--url https://valknet-app.valknet.workers.dev/] [--mint <test Token-2022>] [--out /workspace/valknet/app-shots/app]
// 1) UI создаёт хранилище; 2) Bob (Node) пишет ему через relay; 3) UI отвечает через поле ввода; 4) Bob шлёт стелс-чек; 5) UI видит чек и клеймит его кнопкой.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { loadCore } from './app-local.mjs';
import { loadSolanaKeypair, fundWithSol, fundWithToken } from '../src/solana-stealth.js';

const { values: v } = parseArgs({ options: { payer: { type: 'string' }, url: { type: 'string', default: 'https://valknet-app.valknet.workers.dev/' }, mint: { type: 'string' }, out: { type: 'string', default: '/workspace/valknet/app-shots/app' } } });
fs.mkdirSync(path.dirname(v.out), { recursive: true });
const V = loadCore(); V.APP.relay = new URL(v.url).origin; if (v.mint) V.APP.mint = v.mint;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), port = 9341, errors = [];
const chrome = spawn('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', `--user-data-dir=/tmp/vk-app-e2e-${process.pid}`, `--remote-debugging-port=${port}`, 'about:blank'], { stdio: 'ignore' });
try {
  let targets; for (let i = 0; i < 50; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); break; } catch { await sleep(200); } }
  const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
  let id = 0; const pending = new Map();
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); pending.get(d.id)?.(d); };
  const cmd = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (expr) => (await cmd('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
  const shot = async (name) => { const r = await cmd('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(`${v.out}-${name}.png`, Buffer.from(r.result.data, 'base64')); console.log('screenshot', `${v.out}-${name}.png`); };
  const waitFor = async (expr, ms = 60000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(expr)) return true; await sleep(700); } throw new Error('timeout: ' + expr); };
  await cmd('Runtime.enable'); await cmd('Page.enable');
  await cmd('Emulation.setDeviceMetricsOverride', { width: 412, height: 915, deviceScaleFactor: 2, mobile: true });
  await cmd('Page.navigate', { url: v.url }); await sleep(2500);
  await ev(`document.getElementById('bCreate').click()`); await sleep(2500);
  const ui = JSON.parse(await ev(`JSON.stringify({ addr: VALK.parseSolanaSecret(VALK_UI.state.sol).address, id: VALK.myContact(VALK.secretFrom(VALK_UI.state.sk)).id, sw: navigator.serviceWorker.controller ? 'controlled' : 'registered' })`));
  console.log('UI vault: wallet', ui.addr, 'contact', ui.id);
  if (v.mint) await ev(`VALK.APP.mint = ${JSON.stringify(v.mint)}`); // показать баланс тестового минта
  // Bob (Node)
  const bob = { sk: V.rnd(32), kp: V.edKeypair(V.rnd(32)) }; bob.c = V.myContact(bob.sk); await V.dirPut(bob.c.meta);
  const alice = await V.dirGet(ui.id);
  await V.sendEnvelope({ k: 'msg', b: 'Hail from Bob ᚠ — is this channel post-quantum?', f: bob.c.id, ts: Date.now() }, bob.sk, alice);
  await ev(`VALK_UI.pollOnce(true)`); await ev(`document.querySelector('nav.tabs button[data-v=chat]').click()`); await sleep(800);
  await waitFor(`document.getElementById('convList').textContent.includes('Hail from Bob')`);
  await ev(`document.querySelector('[data-room]').click()`); await sleep(500);
  await ev(`(() => { const i = document.getElementById('msgIn'); i.value = 'Yes — X25519 + ML-KEM-768, sealed sender. ᛟ'; document.getElementById('bMsg').click(); })()`);
  await waitFor(`document.getElementById('roomState').textContent.toLowerCase().includes('delivered')`);
  const inbox = await V.relayFetch(bob.c.mbox, 0), rep = V.openEnvelope(inbox.items[0].data, bob.sk), sender = await V.dirGet(rep.body.f);
  console.log('Bob received from UI:', JSON.stringify(rep.body.b), 'sender verified', V.verifySender(sender, rep.senderPub));
  await shot('chat');
  // stealth payment Bob → UI
  if (v.payer) {
    const payer = loadSolanaKeypair(v.payer);
    console.log('fund Bob SOL', (await fundWithSol(payer, bob.kp.address, 12_000_000n)).signature);
    console.log('fund Bob token', (await fundWithToken(payer, bob.kp.address, 5_000_000_000n, { gasLamports: 0n, mint: V.APP.mint })).signature);
    const st = await V.stealthSend(bob.kp, alice.meta, 4_200_000_000n, 'for the mead hall');
    console.log('STEALTH funding tx', st.signature, '→ one-time', st.address);
    await V.sendEnvelope({ k: 'cheque', note: st.note, f: bob.c.id, ts: Date.now() }, bob.sk, alice);
    await ev(`VALK_UI.pollOnce(true)`); await sleep(500); await ev(`VALK_UI.show('private')`);
    await waitFor(`!!document.querySelector('[data-claim]')`); await sleep(2500); await shot('private');
    await ev(`document.querySelector('[data-claim]').click()`);
    await waitFor(`VALK_UI.state.cheques[0].status === 'claimed'`, 90000);
    const txs = JSON.parse(await ev(`JSON.stringify(VALK_UI.state.cheques[0].claimTxs)`)); txs.forEach((t) => console.log('UI CLAIM', t.kind, t.signature));
    const b = await V.getBalances(ui.addr); console.log('UI wallet after claim:', String(b.valk), 'token base units,', String(b.lamports), 'lamports');
    await ev(`VALK_UI.show('wallet')`); await sleep(3000); await shot('wallet');
  }
  await ev(`VALK_UI.show('chat')`); await sleep(600); await shot('chat-list');
  console.log('JS errors', JSON.stringify(errors));
  ws.close();
} finally { chrome.kill(); }
