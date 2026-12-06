// Time "Try it on myself" (vault → vault payment) in the real app in headless Chrome, 4× CPU throttle ≈ mid-range phone.
//   node tools/app-pay-timing-ui.mjs <app url> <payer keypair.json> [runs=2]
import { openBrowser } from './cdp-lib.mjs';
import { loadCore } from './app-local.mjs';
import { loadSolanaKeypair } from '../src/solana-stealth.js';
const [url, payerFile, runsArg] = process.argv.slice(2), runs = Number(runsArg || 2);
const V = loadCore(), payer = loadSolanaKeypair(payerFile), M = V.APP.mint, ONE = 1_000_000_000n;
const b = await openBrowser({ port: 9361 });
try {
  await b.cmd('Page.navigate', { url }); await b.sleep(2500); await b.ev(`document.getElementById('bCreate').scrollIntoView({ block: 'center' })`); await b.sleep(300); await b.click('#bCreate'); await b.sleep(2500);
  const fee = await b.ev(`VALK.parseSolanaSecret(VALK_UI.state.sol).address`);
  await V.sendIxs(payer, [V.IX.systemTransfer(payer.address, fee, 16_000_000n), V.IX.createAtaIdempotent(payer.address, V.ataOf(fee, M), fee, M), V.IX.transferChecked(V.ataOf(payer.address, M), M, V.ataOf(fee, M), payer.address, 3n * ONE, 9)]);
  await b.ev(`document.querySelector('nav.tabs button[data-v=wallet]').click()`); await b.sleep(300); await b.ev(`document.getElementById('bRefresh').click()`);
  await b.until(`/quantum vault \\(/.test(document.getElementById('walOut').textContent)`, 120000, 500);
  await b.cmd('Emulation.setCPUThrottlingRate', { rate: 4 });
  const times = [];
  for (let i = 0; i < runs; i++) {
    await b.ev(`document.getElementById('sendOut').textContent = ''`);
    await b.ev(`document.getElementById('bPaySelf').scrollIntoView({ block: 'center' })`); await b.sleep(300);
    const t0 = Date.now(); await b.click('#bPaySelf');
    await b.until(`/vault → vault|Sent 1 VALK|хранилище → хранилище/.test(document.getElementById('sendOut').textContent) || /bad/.test(document.getElementById('sendOut').className)`, 180000, 200);
    const ms = Date.now() - t0; times.push(ms); console.log(`run ${i + 1}: ${ms} ms —`, (await b.ev(`document.getElementById('sendOut').textContent`)).replace(/\s+/g,' ').slice(0, 700));
    await b.sleep(1500);
  }
  await b.cmd('Emulation.setCPUThrottlingRate', { rate: 1 });
  // return funds: claim nothing, just sweep vault + fee key to the payer from inside the page
  console.log('sweep', await b.ev(`(async () => { const V = VALK, S = VALK_UI.state, sk = V.secretFrom(S.sk), kp = V.parseSolanaSecret(S.sol), out = [];
    try { const x = await V.mainVaultBalances(sk); if (x.valk > 0n) out.push((await V.vaultWithdrawExternal(sk, S.vault, kp, ${JSON.stringify(payer.address)}, x.valk)).signature);
      const y = await V.mainVaultBalances(sk); if (y.sol > 0n) out.push((await V.vaultWithdrawExternal(sk, S.vault, kp, ${JSON.stringify(payer.address)}, y.sol, { asset: 'sol' })).signature); } catch (e) { out.push('vault: ' + e.message); }
    const l = BigInt((await V.rpc('getBalance', [kp.address, { commitment: 'confirmed' }])).value); if (l > 5000n) out.push(await V.sendIxs(kp, [V.IX.systemTransfer(kp.address, ${JSON.stringify(payer.address)}, l - 5000n)]));
    return out.length; })()`));
  console.log('UI_TIMING_JSON', JSON.stringify({ times, errors: b.errors }));
} finally { b.close(); }
