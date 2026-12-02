// Живое end-to-end доказательство ValkNet Stealth в Solana devnet.
//   node tools/stealth-devnet-proof.mjs --payer <solana-keypair.json> [--sol 0.005] [--mint <Token-2022 mint> --tokens 1] [--dest <адрес>]
// Odin (отправитель) → Heimdall → Loki → Freya (получатель): чек идёт только рунами; Freya выводит одноразовый ключ и забирает средства.
// Секретные ключи не печатаются; одноразовые ключи пишутся только в --keep (по умолчанию не пишутся).
import { parseArgs } from 'node:util';
import { newIdentity } from '../src/keys.js';
import { stealthMetaAddress, createStealthPayment, packNote, relayThrough, openStealthPayment, toBaseUnits, fromBaseUnits, VALK_MINT_DEVNET, NATIVE } from '../src/stealth.js';
import { loadSolanaKeypair, fundWithSol, fundWithToken, getBalances, sweep, explorerAddress } from '../src/solana-stealth.js';

const { values: v } = parseArgs({ options: { payer: { type: 'string' }, sol: { type: 'string', default: '0.005' }, mint: { type: 'string' }, tokens: { type: 'string', default: '1' }, dest: { type: 'string' } } });
if (!v.payer) { console.error('нужен --payer <solana-keypair.json>'); process.exit(1); }
const payer = loadSolanaKeypair(v.payer), dest = v.dest || payer.address;
const [odin, heimdall, loki, freya] = ['Odin', 'Heimdall', 'Loki', 'Freya'].map((n) => newIdentity(n));
const meta = stealthMetaAddress(freya.secret);
console.log(`Freya (получатель) мета-адрес: ${meta.slice(0, 40)}…`);

async function run(label, mint, uiAmount, fund) {
  console.log(`\n=== ${label} ===`);
  const amount = toBaseUnits(uiAmount, 9);
  const p = createStealthPayment(meta, { amount, mint, memo: `ValkNet stealth proof · ${label}`, relays: [heimdall.address, loki.address], senderSecret: odin.secret });
  console.log(`стелс-адрес: ${p.address}\nэфемерный E: ${p.ephemeral}`);
  const f = await fund(p.address, BigInt(amount));
  console.log(`funding tx: ${f.url}`);
  // подпись транзакции кладём в чек и пересобираем луковый пакет
  const note = JSON.stringify({ ...JSON.parse(p.note), s: f.signature });
  const packed = packNote(note, meta, { relays: [heimdall.address, loki.address], senderSecret: odin.secret });
  console.log(`луковый пакет: ${packed.size} байт на проводе (${[...packed.onion].length} рун), первый хоп ${packed.firstHop.slice(0, 18)}…`);
  const atFreya = relayThrough(packed.onion, [heimdall.secret, loki.secret]); // Odin → Heimdall → Loki → Freya
  const r = openStealthPayment(atFreya, freya.secret);
  if (r.keypair.address !== p.address) throw new Error('адрес не совпал!');
  console.log(`✔ Freya вывела одноразовый ключ из рун, адрес совпал: ${r.keypair.address}`);
  const before = await getBalances(r.keypair.address, { mint });
  console.log(`баланс на стелс-адресе: ${before.sol} SOL${mint !== NATIVE ? `, токена: ${fromBaseUnits(before.tokenAmount, before.decimals)}` : ''}`);
  const s = await sweep(r.keypair, dest, { mint: mint === NATIVE ? null : mint });
  for (const t of s.txs) console.log(`claim/sweep (${t.kind}) tx: ${t.url}`);
  const after = await getBalances(r.keypair.address, { mint });
  console.log(`после sweep: ${after.sol} SOL${mint !== NATIVE ? `, токена: ${fromBaseUnits(after.tokenAmount, after.decimals)}` : ''}\n${explorerAddress(r.keypair.address)}`);
}

if (Number(v.sol) > 0) await run('SOL', NATIVE, v.sol, (addr, amt) => fundWithSol(payer, addr, amt));
if (v.mint) await run('Token-2022', v.mint, v.tokens, (addr, amt) => fundWithToken(payer, addr, amt, { mint: v.mint }));
