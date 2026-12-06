// Browser (headless Chrome) + live devnet: the app keeps the balance in the user's WinterWallet main vault.
//   node tools/app-main-vault-ui-e2e.mjs <app url> <payer keypair.json> [out-prefix] [--faucet]
// 1) an "old" wallet: VALK + SOL arrive on the Ed25519 key → the app migrates them into the vault automatically
// 2) "Try it on myself": vault → fresh stealth vault → Inbox "Move to my vault" (stealth vault closed into the main vault)
// 3) "Withdraw to address": explicit warning, then vault → external address
// --faucet: also tap "Get free test tokens" (needs the deployed Worker's faucet) and check VALK lands in the vault.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { loadCore } from './app-local.mjs';
import { loadSolanaKeypair } from '../src/solana-stealth.js';

const args = process.argv.slice(2).filter((a) => !a.startsWith('--')), useFaucet = process.argv.includes('--faucet');
const url = args[0] || 'http://127.0.0.1:8797/', payer = loadSolanaKeypair(args[1]), pre = args[2] || '/tmp/main-vault-ui';
const port = 9342, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), errors = [], V = loadCore(), ONE = 1_000_000_000n, M = V.APP.mint;
const chrome = spawn('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--no-proxy-server', `--user-data-dir=/tmp/vk-mv-cdp-${Date.now()}`, `--remote-debugging-port=${port}`, 'about:blank'], { stdio: 'ignore' });
let ok = true; const check = (c, m) => { console.log(c ? '  ✓' : '  ✗', m); if (!c) ok = false; };
try {
  let targets; for (let i = 0; i < 50; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); break; } catch { await sleep(200); } }
  const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
  let id = 0; const pending = new Map();
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); pending.get(d.id)?.(d); };
  const cmd = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (expr) => (await cmd('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
  const shot = async (name) => { const r = await cmd('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(`${pre}-${name}.png`, Buffer.from(r.result.data, 'base64')); console.log('screenshot', `${pre}-${name}.png`); };
  const until = async (expr, ms = 120000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(expr)) return true; await sleep(1500); } console.log('last out:', await ev(`[...document.querySelectorAll('.out')].map((e) => e.textContent).filter(Boolean).join(' | ')`)); throw new Error('timeout: ' + expr); };
  await cmd('Runtime.enable'); await cmd('Page.enable');
  await cmd('Emulation.setDeviceMetricsOverride', { width: 430, height: 1200, deviceScaleFactor: 1, mobile: true });
  await cmd('Page.navigate', { url }); await sleep(2500);
  await ev(`document.getElementById('bCreate').click()`); await sleep(3000);
  const me = await ev(`JSON.stringify({ fee: VALK.parseSolanaSecret(VALK_UI.state.sol).address, vault: VALK.mainVaultOf(VALK.secretFrom(VALK_UI.state.sk)).address })`).then(JSON.parse);
  console.log('fee key', me.fee, '| main vault', me.vault);
  const vbal = () => V.getBalances(me.vault, M);
  // 1) old-style funds on the Ed25519 key → automatic migration
  console.log('fund old wallet', V.explorerTx(await V.sendIxs(payer, [V.IX.systemTransfer(payer.address, me.fee, 14_000_000n),
    V.IX.createAtaIdempotent(payer.address, V.ataOf(me.fee, M), me.fee, M), V.IX.transferChecked(V.ataOf(payer.address, M), M, V.ataOf(me.fee, M), payer.address, 2n * ONE, 9)])));
  await ev(`document.querySelector('nav.tabs button[data-v=wallet]').click()`); await sleep(500);
  await ev(`document.getElementById('bRefresh').click()`);
  await until(`/Your funds now live in your quantum vault/.test(document.getElementById('walOut').textContent)`);
  await sleep(2500); await ev(`window.scrollTo(0,0)`); await shot('migrated');
  let k = await V.getBalances(me.fee, M), v = await vbal(); check(k.valk === 0n && v.valk === 2n * ONE, `migrated: fee key VALK ${V.fromBase(k.valk)}, vault VALK ${V.fromBase(v.valk)}`);
  if (useFaucet) {
    await ev(`document.getElementById('bFaucet').click()`);
    await until(`/You received/.test(document.getElementById('walOut').textContent) || /bad/.test(document.getElementById('walOut').className)`);
    console.log('faucet:', await ev(`document.getElementById('walOut').textContent`));
    v = await vbal(); k = await V.getBalances(me.fee, M); check(v.valk > 2n * ONE && k.valk === 0n, `faucet VALK went to the vault (vault ${V.fromBase(v.valk)})`);
  }
  // 2) pay myself vault → vault, then move it into my main vault
  const before = (await vbal()).valk;
  await ev(`document.getElementById('bPaySelf').click()`);
  await until(`/vault → vault/.test(document.getElementById('sendOut').textContent) || /bad/.test(document.getElementById('sendOut').className)`);
  console.log('pay:', await ev(`document.getElementById('sendOut').textContent`)); await ev(`document.getElementById('sendCard').scrollIntoView()`); await shot('paid');
  check((await vbal()).valk === before - ONE, 'vault paid 1 VALK out (change stayed in the vault)');
  await ev(`document.querySelector('nav.tabs button[data-v=private]').click()`);
  await until(`(VALK_UI.pollOnce(true), document.querySelector('[data-claim="0"]'))`);
  await sleep(2000); await shot('inbox');
  await ev(`document.querySelector('[data-claim="0"]').click()`);
  await until(`VALK_UI.state.cheques[0].status === 'claimed'`); await sleep(1500); await shot('moved');
  console.log('claim txs', JSON.stringify(await ev(`VALK_UI.state.cheques[0].claimTxs`)));
  check((await vbal()).valk === before, 'the 1 VALK is back in my main vault');
  check(!(await V.vaultAccount(await ev(`VALK_UI.state.cheques[0].vault`))), 'stealth vault closed');
  // 3) external withdraw behind a warning
  await ev(`document.querySelector('nav.tabs button[data-v=wallet]').click()`); await sleep(400);
  await ev(`(() => { window.__confirmText = ''; window.confirm = (t) => { window.__confirmText = t; return true; }; document.querySelector('#sendMode button[data-m=public]').click(); })()`); await sleep(300);
  await ev(`(() => { document.getElementById('toAddr').value = ${JSON.stringify(payer.address)}; document.getElementById('amt').value = '0.5'; document.getElementById('bSend').click(); })()`);
  await until(`/out of your vault/.test(document.getElementById('sendOut').textContent) || /bad/.test(document.getElementById('sendOut').className)`);
  console.log('withdraw:', await ev(`document.getElementById('sendOut').textContent`)); await shot('withdraw');
  check(/OUT of your quantum vault/.test(await ev('window.__confirmText')), 'explicit quantum warning shown before leaving the vault');
  check((await vbal()).valk === before - ONE / 2n, 'external withdraw 0.5 VALK');
  const st = await ev(`JSON.stringify(VALK_UI.state.vault)`); console.log('vault state', st);
  check(JSON.parse(st).pending === null, 'no pending (unsent) WOTS spend left');
  // give it back
  await ev(`(() => { document.getElementById('amt').value = ${JSON.stringify(V.fromBase(String(before - ONE / 2n)))}; document.getElementById('bSend').click(); })()`);
  await until(`/out of your vault/.test(document.getElementById('sendOut').textContent) && !/spin/.test(document.getElementById('sendOut').innerHTML)`).catch(() => {});
  // sweep the throwaway test wallet's vault SOL and fee-key SOL back to the payer (runs inside the page, keys never leave it)
  console.log('sweep', await ev(`(async () => { const V = VALK, S = VALK_UI.state, sk = V.secretFrom(S.sk), kp = V.parseSolanaSecret(S.sol), out = [];
    try { const b = await V.mainVaultBalances(sk); if (b.sol > 0n) out.push((await V.vaultWithdrawExternal(sk, S.vault, kp, ${JSON.stringify(payer.address)}, b.sol, { asset: 'sol' })).signature); } catch (e) { out.push('vault: ' + e.message); }
    const l = BigInt((await V.rpc('getBalance', [kp.address, { commitment: 'confirmed' }])).value); if (l > 5000n) out.push(await V.sendIxs(kp, [V.IX.systemTransfer(kp.address, ${JSON.stringify(payer.address)}, l - 5000n)]));
    return JSON.stringify(out); })()`));
  console.log('errors', JSON.stringify(errors)); if (errors.length) ok = false;
  ws.close();
} finally { chrome.kill(); }
process.exitCode = ok ? 0 : 1;
