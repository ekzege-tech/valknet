// Profile a vault → vault payment on live devnet, step by step (RPC calls, WOTS signing, confirmations, relay).
//   node tools/vault-pay-timing.mjs --payer <keypair.json> [--runs 2]
// Sets up a throwaway sender main vault funded by the payer, times `appSend` (what the app's Send button runs), returns funds.
import { parseArgs } from 'node:util';
import { loadCore } from './app-local.mjs';
import { loadSolanaKeypair } from '../src/solana-stealth.js';

const { values: o } = parseArgs({ options: { payer: { type: 'string' }, runs: { type: 'string', default: '2' }, relay: { type: 'string', default: 'https://valknet-app.valknet.workers.dev' } } });
const relay = o.relay, V = loadCore({ fetchImpl: (u, i) => globalThis.fetch(String(u).startsWith('/') ? relay + u : u, i) });
V.APP.homeUrl = relay;
const payer = loadSolanaKeypair(o.payer), M = V.APP.mint, ONE = 1_000_000_000n;
// RPC call log
const calls = []; const f0 = V.APP.fetch;
V.APP.fetch = async (u, init) => { const t = performance.now(); const r = await f0(u, init); let m = 'relay'; try { m = JSON.parse(init.body).method; } catch (_) {} calls.push([m, performance.now() - t]); return r; };
const A = { sk: V.rnd(32), kp: V.edKeypair(V.rnd(32)), st: { pos: 1, pending: null } }, B = { sk: V.rnd(32) };
await V.sendIxs(payer, [V.IX.systemTransfer(payer.address, A.kp.address, 12_000_000n), V.IX.createAtaIdempotent(payer.address, V.ataOf(A.kp.address, M), A.kp.address, M), V.IX.transferChecked(V.ataOf(payer.address, M), M, V.ataOf(A.kp.address, M), payer.address, 3n * ONE, 9)]);
await V.migrateToVault(A.kp, A.sk, { keep: 9_000_000n });
const contact = V.parseContact(V.metaPQOf(B.sk)), results = [];
for (let i = 0; i < Number(o.runs); i++) {
  calls.length = 0; const steps = []; let last = performance.now(); const t0 = last;
  const onStep = (name) => { const now = performance.now(); steps.push([name, Math.round(now - last)]); last = now; };
  if (V.appSend) await V.appSend(A.sk, A.st, A.kp, contact, ONE / 10n, 'timing', { onStep });
  else { // the pre-optimisation path the UI ran (doSend): vaultReady checks, vaultPay, then the encrypted note
    await V.getBalances(A.kp.address); await V.vaultAccount(V.mainVaultOf(A.sk).address); await V.topUpFeeKey(A.sk, A.st, A.kp, {}).catch(() => null); onStep('checks (balances, vault, fee top-up)');
    const r = await V.vaultPay(A.sk, A.st, A.kp, contact.meta, ONE / 10n, 'timing', {}); onStep('vaultPay (init vault, ATA, Advance)');
    await V.sendEnvelope({ k: 'cheque', note: r.note, f: 'x', ts: Date.now() }, A.sk, contact); onStep('encrypted note to relay');
  }
  const total = Math.round(performance.now() - t0), byM = {};
  for (const [m, d] of calls) { byM[m] ||= [0, 0]; byM[m][0]++; byM[m][1] += d; }
  results.push(total); console.log(`run ${i + 1}: total ${total} ms`); for (const s of steps) console.log('   ', s[1].toString().padStart(6), 'ms', s[0]);
  console.log('    rpc/relay calls:', Object.entries(byM).map(([m, [n, d]]) => `${m}×${n}=${Math.round(d)}ms`).join(', '));
}
// cleanup
const b = await V.mainVaultBalances(A.sk);
if (b.valk) await V.vaultWithdrawExternal(A.sk, A.st, A.kp, payer.address, b.valk);
const b2 = await V.mainVaultBalances(A.sk); if (b2.sol > 0n) await V.vaultWithdrawExternal(A.sk, A.st, A.kp, payer.address, b2.sol, { asset: 'sol' });
const l = BigInt((await V.rpc('getBalance', [A.kp.address, { commitment: 'confirmed' }])).value); if (l > 5000n) await V.sendIxs(A.kp, [V.IX.systemTransfer(A.kp.address, payer.address, l - 5000n)]);
console.log('TIMING_JSON', JSON.stringify({ runs: results, median: results.sort((x, y) => x - y)[Math.floor(results.length / 2)] }));
