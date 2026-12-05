// Live devnet e2e: fund a fresh wallet with practice SOL, swap native SOL → VALK (demo rate 1 SOL = 500 VALK).
//   node tools/swap-sol-live-e2e.mjs [--url https://valknet-app.valknet.workers.dev] [--payer /workspace/valknet-solana/.secrets/devnet-payer.json]
import fs from 'node:fs';
import { parseArgs } from 'node:util';
import { loadCore } from './app-local.mjs';
const { values: v } = parseArgs({ options: {
  url: { type: 'string', default: 'https://valknet-app.valknet.workers.dev' },
  payer: { type: 'string', default: '/workspace/valknet-solana/.secrets/devnet-payer.json' },
} });
const V = loadCore(); V.APP.relay = v.url;
const kp = V.edKeypair(V.rnd(32));
const raw = JSON.parse(fs.readFileSync(v.payer, 'utf8'));
const payer = V.edKeypair(Uint8Array.from(raw.slice(0, 32)));
const fund = 15_000_000n, swapIn = 10_000_000n, expect = V.swapQuote('SOL', swapIn).out;
const info = await V.swapInfo();
if (!info.tokens.SOL || info.tokens.SOL.rate !== '500') throw new Error('deployed /api/swap is missing SOL at the demo rate');
console.log('wallet', kp.address, '(0 SOL)');
console.log('treasury', info.address, 'demo rate 1 SOL =', info.tokens.SOL.rate, 'VALK');
const fundSig = await V.sendSol(payer, kp.address, fund);
console.log('FUND', fundSig, V.fromBase(fund), 'SOL');
const before = await V.getBalances(kp.address);
if (before.lamports < swapIn) throw new Error('funding did not land');
const s = await V.swapToValk(kp, 'SOL', String(swapIn));
console.log('SWAP SOL→VALK', s.signature, V.fromBase(swapIn), 'SOL →', V.fromBase(s.amount), 'VALK');
const after = await V.getBalances(kp.address);
console.log('balances', { SOL: [V.fromBase(before.lamports), V.fromBase(after.lamports)], VALK: [V.fromBase(before.valk), V.fromBase(after.valk)] });
if (before.lamports - after.lamports !== swapIn) throw new Error('SOL delta ' + (before.lamports - after.lamports));
if (after.valk - before.valk !== expect) throw new Error('VALK delta ' + (after.valk - before.valk) + ' expected ' + expect);
console.log('✔ SOL→VALK e2e OK');
