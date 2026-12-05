// Живой end-to-end ValkNet App на Solana devnet + боевом relay (тот же app/core.js, что в браузере):
//   node tools/app-devnet-e2e.mjs --payer <devnet-keypair.json> [--relay https://valknet-app.valknet.workers.dev]
// Alice (новый кошелёк) → стелс-перевод VALK Bob’у → шифрованный чек и чат через relay → Bob выводит одноразовый ключ и забирает.
import { parseArgs } from 'node:util';
import { loadCore } from './app-local.mjs';
import { loadSolanaKeypair, fundWithSol, fundWithToken } from '../src/solana-stealth.js';

const { values: v } = parseArgs({ options: { payer: { type: 'string' }, relay: { type: 'string', default: 'https://valknet-app.valknet.workers.dev' }, mint: { type: 'string' } } });
const V = loadCore(); V.APP.relay = v.relay; if (v.mint) V.APP.mint = v.mint; // по умолчанию VALK; --mint — тестовый Token-2022, если у payer нет VALK
console.log('mint', V.APP.mint, V.APP.mint === V.VALK_MINT ? '(VALK)' : '(test Token-2022)');
const log = (...a) => console.log(...a), payer = loadSolanaKeypair(v.payer);
const alice = { kp: V.edKeypair(V.rnd(32)), sk: V.rnd(32) }, bob = { kp: V.edKeypair(V.rnd(32)), sk: V.rnd(32) };
alice.c = V.myContact(alice.sk); bob.c = V.myContact(bob.sk);
log('Alice wallet', alice.kp.address, '\nBob wallet  ', bob.kp.address);
try { const s = await V.airdrop(alice.kp.address, 200000000n); log('app airdrop 0.2 SOL ✔', s); }
catch (e) { log('app airdrop unavailable (' + e.message.slice(0, 60) + ') → funding from devnet payer'); log('fund SOL', (await fundWithSol(payer, alice.kp.address, 60_000_000n)).signature); }
log('fund VALK (public, from project payer)', (await fundWithToken(payer, alice.kp.address, 10_000_000_000n, { gasLamports: 0n, mint: V.APP.mint })).signature);
log('Alice balances', JSON.stringify(await V.getBalances(alice.kp.address), (k, x) => typeof x === 'bigint' ? x.toString() : x));

// directory (contact links)
log('dir Alice', (await V.dirPut(alice.c.meta)).id === alice.c.id, 'dir Bob', (await V.dirPut(bob.c.meta)).id === bob.c.id);
const bobFromLink = await V.dirGet(bob.c.id);

// 1) stealth payment, signed in the app core
const st = await V.stealthSend(alice.kp, bobFromLink.meta, 2_000_000_000n, 'skål from Alice');
log('STEALTH funding tx', st.signature, '→ one-time', st.address, 'pq', st.pq);
await V.sendEnvelope({ k: 'cheque', note: st.note, f: alice.c.id, ts: Date.now() }, alice.sk, bobFromLink);
// 2) chat
await V.sendEnvelope({ k: 'msg', b: 'Hail, Bob! ᚠ Check your private inbox.', f: alice.c.id, ts: Date.now() }, alice.sk, bobFromLink);

// Bob scans his mailbox
const inbox = await V.relayFetch(bob.c.mbox, 0); log('Bob mailbox items', inbox.items.length, 'sizes', inbox.items.map((i) => [...i.data].length).join(','));
let one = null;
for (const it of inbox.items) {
  const o = V.openEnvelope(it.data, bob.sk), sender = await V.dirGet(o.body.f);
  log(' ·', o.body.k, 'sender verified:', V.verifySender(sender, o.senderPub), o.body.k === 'msg' ? JSON.stringify(o.body.b) : '');
  if (o.body.k === 'cheque') one = V.stealthOpenNote(o.body.note, bob.sk);
}
log('Bob derived one-time key for', one.keypair.address, 'memo', JSON.stringify(one.note.memo), 'matches', one.keypair.address === st.address);
const ob = await V.getBalances(one.keypair.address); log('one-time balance', String(ob.valk), 'VALK base,', String(ob.lamports), 'lamports gas');
const claim = await V.stealthClaim(one.keypair, bob.kp.address); for (const t of claim) log('CLAIM', t.kind, t.signature);
await V.sendEnvelope({ k: 'msg', b: 'Got it, thanks! ᛟ', f: bob.c.id, ts: Date.now() }, bob.sk, await V.dirGet(alice.c.id));
const back = await V.relayFetch(alice.c.mbox, 0); const rep = V.openEnvelope(back.items[back.items.length - 1].data, alice.sk);
log('Alice got reply', JSON.stringify(rep.body.b), 'verified', V.verifySender(await V.dirGet(rep.body.f), rep.senderPub));
// 3) public transfer
log('PUBLIC VALK tx', await V.sendValkPublic(alice.kp, bob.kp.address, 1_000_000_000n));
const bb = await V.getBalances(bob.kp.address); log('Bob final', String(bb.valk), 'VALK base,', String(bb.lamports), 'lamports');
if (bb.valk !== 3_000_000_000n) throw new Error('unexpected Bob VALK balance');
log('✔ devnet e2e OK');
