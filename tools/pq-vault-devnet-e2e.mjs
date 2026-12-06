// Live PQ-vault end-to-end on Solana devnet with the same app/core.js the browser runs:
//   node tools/pq-vault-devnet-e2e.mjs --payer <devnet keypair with VALK + SOL>
// Alice → stealth cheque into a Winternitz vault (WinterWallet PDA) → Bob opens the cheque, withdraws part with a WOTS signature
// (vault rotates to an owner-only key, change stays inside), then withdraws the rest (vault token account closed).
import { parseArgs } from 'node:util';
import { loadCore } from './app-local.mjs';
import { loadSolanaKeypair } from '../src/solana-stealth.js';

const { values: o } = parseArgs({ options: { payer: { type: 'string' }, amount: { type: 'string', default: '1000000000' } } });
if (!o.payer) { console.error('usage: --payer <keypair.json>'); process.exit(2); }
const V = loadCore(), log = (...a) => console.log(...a), payer = loadSolanaKeypair(o.payer);
const bob = { sk: V.rnd(32) }, dest = V.edKeypair(V.rnd(32)).address, meta = V.metaPQOf(bob.sk);
log('sender', payer.address, '\nBob wallet (fresh)', dest);

const st = await V.stealthSendVault(payer, meta, BigInt(o.amount), 'quantum vault ᛉ');
log('1) vault Initialize (WOTS #0)  ', V.explorerTx(st.initSig));
log('2) deposit VALK → vault ATA    ', V.explorerTx(st.signature));
log('   vault PDA', st.vault, '| gas key', st.address);

const opened = V.stealthOpenNote(st.note, bob.sk);
log('   status', JSON.stringify(await V.vaultStatus(opened, bob.sk), (k, x) => typeof x === 'bigint' ? x.toString() : x));
const part = BigInt(o.amount) * 4n / 10n;
const w1 = await V.vaultClaim(opened, bob.sk, { dest, amount: part });
for (const t of w1.txs) log(`3) ${t.kind.padEnd(8)} (WOTS #1 → root #${t.position || '-'})`, V.explorerTx(t.signature));
log('   after partial withdraw', JSON.stringify(await V.vaultStatus(opened, bob.sk), (k, x) => typeof x === 'bigint' ? x.toString() : x));
const w2 = await V.vaultClaim(opened, bob.sk, { dest });
for (const t of w2.txs) log(`4) ${t.kind.padEnd(8)} (WOTS #2 → root #${t.position})`, V.explorerTx(t.signature));
const b = await V.getBalances(dest);
log('Bob wallet VALK', V.fromBase(b.valk), '(expected', V.fromBase(o.amount) + ')');
if (b.valk !== BigInt(o.amount)) process.exit(1);
log('vault', JSON.stringify(await V.vaultStatus(opened, bob.sk), (k, x) => typeof x === 'bigint' ? x.toString() : x));
