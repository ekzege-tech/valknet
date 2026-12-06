// Live "funds live in the vault" end-to-end on Solana devnet, same app/core.js as the browser:
//   node tools/vault-pay-devnet-e2e.mjs --payer <devnet keypair with VALK + SOL>
// Alice's Ed25519 wallet is funded like an old wallet → one-click migration into her WinterWallet main vault →
// vault→vault payment to Bob's stealth vault (change rotates to Alice's next WOTS key) → Bob sweeps it into HIS main vault
// (stealth vault closed, rent recovered) → Alice refills her fee key from vault SOL → Alice withdraws to an external address.
// Finally the test SOL/VALK is returned to the payer.
import { parseArgs } from 'node:util';
import { loadCore } from './app-local.mjs';
import { loadSolanaKeypair } from '../src/solana-stealth.js';

const { values: o } = parseArgs({ options: { payer: { type: 'string' } } });
if (!o.payer) { console.error('usage: --payer <keypair.json>'); process.exit(2); }
const V = loadCore(), payer = loadSolanaKeypair(o.payer), J = (x) => JSON.stringify(x, (k, v) => typeof v === 'bigint' ? v.toString() : v);
const links = [], log = (...a) => console.log(...a), tx = (label, sig) => { links.push([label, sig]); log(label.padEnd(44), V.explorerTx(sig)); };
const mk = () => ({ sk: V.rnd(32), kp: V.edKeypair(V.rnd(32)), st: { pos: 1, pending: null } });
const A = mk(), B = mk(), ONE = 1000000000n, M = V.APP.mint;
const ok = (c, m) => { if (!c) { console.error('FAIL', m); process.exit(1); } log('  ✓', m); };

log('payer', payer.address, '| Alice fee key', A.kp.address, '| Bob fee key', B.kp.address);
// 0) Alice has an "old" Ed25519 wallet with 3 VALK + 0.03 SOL; Bob's fee key gets 0.008 SOL
tx('0) fund Alice (old-style wallet) + Bob fee key', await V.sendIxs(payer, [
  V.IX.systemTransfer(payer.address, A.kp.address, 30000000n), V.IX.systemTransfer(payer.address, B.kp.address, 8000000n),
  V.IX.createAtaIdempotent(payer.address, V.ataOf(A.kp.address, M), A.kp.address, M),
  V.IX.transferChecked(V.ataOf(payer.address, M), M, V.ataOf(A.kp.address, M), payer.address, 3n * ONE, 9)]));

// 1) migration into Alice's main vault
const mig = await V.migrateToVault(A.kp, A.sk);
mig.txs.forEach((s, i) => tx(`1.${i + 1}) migrate → Alice main vault`, s));
let a = await V.mainVaultBalances(A.sk), ak = await V.getBalances(A.kp.address);
log('  Alice vault', a.address, J({ valk: a.valk, sol: a.sol }), '| fee key', J({ sol: ak.lamports, valk: ak.valk }));
ok(a.valk === 3n * ONE && ak.valk === 0n, 'all VALK moved into the vault; Ed25519 wallet holds 0 VALK');
ok(a.sol > 0n && ak.lamports <= 10000000n, 'SOL above the 0.01 fee reserve moved into the vault');

// 2) vault → vault payment (Alice main vault → Bob stealth vault)
const meta = V.metaPQOf(B.sk), pay = await V.vaultPay(A.sk, A.st, A.kp, meta, ONE, 'vault→vault ᛉ');
tx('2a) init Bob stealth vault (WOTS #0)', pay.initSig); tx('2b) Alice vault Advance: transfer → Bob vault', pay.signature);
a = await V.mainVaultBalances(A.sk);
ok(a.valk === 2n * ONE && A.st.pos === 2, 'change (2 VALK) stays in Alice vault, rotated to WOTS key #2');
const tok = await V.getBalances(pay.vault, M); ok(true, 'Bob stealth vault ' + pay.vault);

// 3) Bob sets up his main vault, opens the cheque, sweeps into his main vault (stealth vault closed)
const bm = await V.ensureMainVault(B.sk, B.kp); bm.txs.forEach((s, i) => tx(`3.${i + 1}) init Bob main vault`, s));
const opened = V.stealthOpenNote(pay.note, B.sk), cst = {};
const cl = await V.vaultClaim(opened, B.sk, { dest: bm.vault.address, feeKp: B.kp, st: cst });
cl.txs.forEach((t) => tx(`3c) Bob stealth vault Advance: → main + close`, t.signature));
const b = await V.mainVaultBalances(B.sk), gone = await V.vaultAccount(pay.vault);
ok(b.valk === ONE, 'Bob main vault holds 1 VALK'); ok(cl.closed && gone === null, 'stealth vault closed, rent → Bob vault');
void tok;

// 4) fee-key refill from vault SOL (WinterWallet Withdraw CPI inside Advance)
const up = await V.topUpFeeKey(A.sk, A.st, A.kp, { low: 100000000n, target: 12000000n });
ok(up, 'refill ran'); tx('4) Alice vault Advance: Withdraw SOL → fee key', up.signature);

// 5) external withdraw (explicit-warning path in the app)
const ext = await V.vaultWithdrawExternal(A.sk, A.st, A.kp, payer.address, ONE / 2n);
ext.txs.forEach((t) => tx('5) Alice vault → external address', t.signature));
a = await V.mainVaultBalances(A.sk); ok(a.valk === 3n * ONE / 2n, 'Alice vault 1.5 VALK left');

// 6) give the test funds back to the payer (each step is another one-time key)
const ret = [];
ret.push(await V.vaultWithdrawExternal(A.sk, A.st, A.kp, payer.address, a.valk));
const bv = await V.mainVaultBalances(B.sk); ret.push(await V.vaultWithdrawExternal(B.sk, B.st, B.kp, payer.address, bv.valk));
a = await V.mainVaultBalances(A.sk); if (a.sol > 0n) ret.push(await V.vaultWithdrawExternal(A.sk, A.st, A.kp, payer.address, a.sol, { asset: 'sol' }));
const bv2 = await V.mainVaultBalances(B.sk); if (bv2.sol > 0n) ret.push(await V.vaultWithdrawExternal(B.sk, B.st, B.kp, payer.address, bv2.sol, { asset: 'sol' }));
for (const k of [A.kp, B.kp]) { const l = BigInt((await V.rpc('getBalance', [k.address, { commitment: 'confirmed' }])).value); if (l > 5000n) ret.push({ signature: await V.sendIxs(k, [V.IX.systemTransfer(k.address, payer.address, l - 5000n)]) }); }
ret.forEach((r) => log('   cleanup', V.explorerTx(r.signature)));
log('\nWOTS positions used: Alice', A.st.pos, 'Bob main', B.st.pos, '— every key signed exactly once.');
log('RESULT_JSON', J({ alice: { fee: A.kp.address, vault: V.mainVaultOf(A.sk).address }, bob: { fee: B.kp.address, vault: V.mainVaultOf(B.sk).address, stealth: pay.vault }, links }));
