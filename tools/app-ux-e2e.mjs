// Живой UX e2e в headless Chrome (мобильный 390px) на боевом relay + Solana devnet:
//  A) новый кошелёк с 0 SOL → «Get free test tokens» (комиссии платит кран) → «Try it on myself» → Claim → чат с собой → чек-лист 4/4
//  B) друг открывает ссылку-приглашение БЕЗ хранилища → «Join» создаёт хранилище, берёт токены и открывает чат → пишет → A получает
//  C) ссылка-запрос платежа открывается с суммой и заметкой
//   node tools/app-ux-e2e.mjs [--url https://valknet-app.valknet.workers.dev/] [--out /workspace/valknet/app-shots/ux]
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { loadCore } from './app-local.mjs';

const { values: v } = parseArgs({ options: { url: { type: 'string', default: 'https://valknet-app.valknet.workers.dev/' }, out: { type: 'string', default: '/workspace/valknet/app-shots/ux' } } });
fs.mkdirSync(path.dirname(v.out), { recursive: true });
const V = loadCore(); V.APP.relay = new URL(v.url).origin;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), errors = [];
async function browser(port, mobile = true) {
  const chrome = spawn('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', `--user-data-dir=/tmp/vk-ux-${port}-${process.pid}`, `--remote-debugging-port=${port}`, 'about:blank'], { stdio: 'ignore' });
  let targets; for (let i = 0; i < 50; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); break; } catch { await sleep(200); } }
  const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
  let id = 0; const pending = new Map();
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.method === 'Runtime.exceptionThrown') errors.push(port + ': ' + (d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text)); pending.get(d.id)?.(d); };
  const cmd = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (expr) => (await cmd('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
  const b = { cmd, ev, close: () => { ws.close(); chrome.kill(); },
    go: async (url) => { await cmd('Page.navigate', { url }); await sleep(2500); },
    shot: async (name) => { const r = await cmd('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(`${v.out}-${name}.png`, Buffer.from(r.result.data, 'base64')); console.log('screenshot', `${v.out}-${name}.png`); },
    waitFor: async (expr, ms = 90000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(expr)) return true; await sleep(700); } throw new Error('timeout: ' + expr); } };
  await cmd('Runtime.enable'); await cmd('Page.enable');
  await cmd('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile });
  return b;
}
const A = await browser(9351), B = await browser(9352);
try {
  // ── A: brand-new user with 0 SOL ──
  await A.go(v.url); await A.shot('1-start');
  await A.ev(`document.getElementById('bCreate').click()`); await sleep(2500);
  const a = JSON.parse(await A.ev(`JSON.stringify({ addr: VALK.parseSolanaSecret(VALK_UI.state.sol).address, id: VALK.myContact(VALK.secretFrom(VALK_UI.state.sk)).id })`));
  const b0 = await V.getBalances(a.addr); console.log('A wallet', a.addr, 'balance before:', String(b0.lamports), 'lamports,', String(b0.valk), 'VALK'); if (b0.lamports !== 0n) throw new Error('expected 0 SOL');
  await A.shot('2-wallet-checklist');
  await A.ev(`document.getElementById('bFaucet').click()`);
  await A.waitFor(`document.getElementById('walOut').innerText.includes('✔')`);
  console.log('A tokens:', await A.ev(`document.getElementById('walOut').innerText`));
  const b1 = await V.getBalances(a.addr); console.log('A on-chain after free tokens:', String(b1.valk), 'VALK base,', String(b1.lamports), 'lamports (user paid nothing)'); if (b1.valk !== 100_000_000_000n) throw new Error('no VALK');
  await sleep(1500); await A.shot('3-got-tokens');
  // private payment to myself → inbox → claim
  await A.ev(`document.getElementById('bPaySelf').click()`);
  await A.waitFor(`document.getElementById('sendOut').innerText.includes('✔')`);
  console.log('A self payment:', (await A.ev(`document.getElementById('sendOut').innerText`)).replace(/\n/g, ' '));
  await A.ev(`VALK_UI.show('private')`); await A.waitFor(`!!document.querySelector('[data-claim]')`, 60000); await sleep(1500); await A.shot('4-inbox');
  await A.ev(`document.querySelector('[data-claim]').click()`); await A.waitFor(`VALK_UI.state.cheques[0].status === 'claimed'`, 90000);
  console.log('A claim txs:', await A.ev(`VALK_UI.state.cheques[0].claimTxs.map(t => t.kind + ':' + t.signature.slice(0, 12)).join(' ')`));
  // chat with myself
  await A.ev(`VALK_UI.show('chat')`); await sleep(500); await A.ev(`(document.getElementById('chatSelf') || document.querySelector('[data-room]')).click()`); await sleep(500);
  await A.ev(`(() => { document.getElementById('msgIn').value = 'Hello from the practice net ᚠ'; document.getElementById('bMsg').click(); })()`);
  await A.waitFor(`document.getElementById('roomState').textContent.toLowerCase().includes('delivered')`);
  await A.ev(`VALK_UI.show('wallet')`); await sleep(2500); await A.shot('5-checklist-done');
  console.log('A progress', await A.ev(`JSON.stringify(Object.keys(VALK_UI.state.prog))`));

  // ── B: friend opens A's invite link, no vault ──
  const invite = `${new URL(v.url).origin}/#c=${a.id}&n=Odin`;
  await B.go(invite); await B.shot('6-invited');
  console.log('B landing:', await B.ev(`document.getElementById('invTitle').innerText + ' | view=' + document.querySelector('.view.on').id`));
  await B.ev(`document.getElementById('bJoin').click()`);
  await B.waitFor(`document.getElementById('chatRoom').style.display === '' && document.getElementById('roomName').textContent === 'Odin'`, 60000);
  await B.waitFor(`VALK_UI.state.lastBal && BigInt(VALK_UI.state.lastBal.valk) > 0n`, 90000);
  const bAddr = await B.ev(`VALK.parseSolanaSecret(VALK_UI.state.sol).address`); const bb = await V.getBalances(bAddr);
  console.log('B joined: chat with', await B.ev(`document.getElementById('roomName').textContent`), '| on-chain', String(bb.valk), 'VALK,', String(bb.lamports), 'lamports (joined with 0 SOL)');
  await B.ev(`(() => { document.getElementById('msgIn').value = 'Hi Odin, joined from your link!'; document.getElementById('bMsg').click(); })()`);
  await B.waitFor(`document.getElementById('roomState').textContent.toLowerCase().includes('delivered')`);
  await B.shot('7-friend-chat');
  await A.ev(`VALK_UI.pollOnce(true)`); await A.waitFor(`Object.values(VALK_UI.state.msgs).flat().some(m => m.dir === 'in' && m.text.includes('joined from your link'))`, 30000);
  console.log('A received B’s message through the invite flow ✔');

  // ── C: payment-request link ──
  const payLink = `${new URL(v.url).origin}/#pay=${a.id}&a=2.5&m=${encodeURIComponent('mead for the hall')}&n=Odin`;
  await B.ev(`VALK_UI.show('wallet')`);
  await B.go(payLink); await B.waitFor(`document.getElementById('payReq').style.display !== 'none'`, 20000); await sleep(500);
  console.log('B payment request card:', (await B.ev(`document.getElementById('payReqText').innerText`)).replace(/\n/g, ' '));
  await B.ev(`document.getElementById('bPayReqGo').click()`); await sleep(2500);
  console.log('B send form prefilled: amount', await B.ev(`document.getElementById('amt').value`), 'memo', await B.ev(`document.getElementById('memo').value`));
  await B.shot('8-pay-request');
  console.log('JS errors', JSON.stringify(errors)); if (errors.length) process.exitCode = 1;
} finally { A.close(); B.close(); }
