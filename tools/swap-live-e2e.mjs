// Live devnet e2e: fresh wallet with 0 SOL → free tTokens → swap to VALK → send VALK paying the network fee in VALK.
//   node tools/swap-live-e2e.mjs [--url https://valknet-app.valknet.workers.dev] [--symbol tUSDT]
import { parseArgs } from 'node:util';
import { loadCore } from './app-local.mjs';
const { values: v } = parseArgs({ options: { url: { type: 'string', default: 'https://valknet-app.valknet.workers.dev' }, symbol: { type: 'string', default: 'tUSDT' } } });
const V = loadCore(); V.APP.relay = v.url;
const kp = V.edKeypair(V.rnd(32)), t = V.swapTokenOf(v.symbol), dest = V.edKeypair(V.rnd(32)).address;
const bal = async (m) => (await V.getBalances(kp.address, m)).valk;
console.log('wallet', kp.address, '(0 SOL)');
const info = await V.swapInfo(); console.log('treasury', info.address, info.provider, info.cluster);
const c = await V.requestTestToken(kp, v.symbol); console.log('CLAIM', v.symbol, c.signature, V.fromBase(c.amount, t.decimals));
// the app's sponsored VALK tap (fee + account paid by relay) so the wallet has VALK for fees
const s0 = await V.requestSponsored(kp); console.log('VALK TAP', s0.signature);
const swapIn = String(V.claimBase(v.symbol) / 2n), q = V.swapQuote(v.symbol, swapIn);
const before = { t: await bal(t.mint), v: await bal(V.VALK_MINT) };
const s = await V.swapToValk(kp, v.symbol, swapIn); console.log('SWAP', s.signature, V.fromBase(swapIn, t.decimals), v.symbol, '→', V.fromBase(s.amount), 'VALK');
const after = { t: await bal(t.mint), v: await bal(V.VALK_MINT) };
console.log('balances', { [v.symbol]: [V.fromBase(before.t, t.decimals), V.fromBase(after.t, t.decimals)], VALK: [V.fromBase(before.v), V.fromBase(after.v)] });
if (before.t - after.t !== BigInt(swapIn) || after.v - before.v !== q.out) throw new Error('swap balances do not match the quote');
const f = await V.sendValkFeeInValk(kp, dest, '1000000000'); console.log('FEE-IN-VALK SEND', f.signature, 'fee', V.fromBase(f.fee), 'VALK to', dest);
const after2 = await bal(V.VALK_MINT); console.log('VALK after fee-send', V.fromBase(after2), 'sol', (await V.getBalances(kp.address)).lamports.toString());
console.log('✔ swap + VALK-fee e2e OK');
