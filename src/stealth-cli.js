// CLI: valknet stealth …  (devnet по умолчанию). Секреты (valk-sk, одноразовые ключи) никогда не печатаются без --keypair-out.
import fs from 'node:fs';
import { parseArgs } from 'node:util';
import { loadIdentity } from './keys.js';
import {
  stealthMetaAddress, stealthMetaAddressPQ, createStealthPayment, packNote, parseNote, openStealthPayment, toBaseUnits, fromBaseUnits,
  NATIVE, VALK_MINT_DEVNET, VALK_DECIMALS, isSolanaAddress, MEMO_MAX,
} from './stealth.js';
import {
  getBalances, fundWithSol, fundWithToken, sweep, loadSolanaKeypair, saveSolanaKeypair, fundCommands, sweepCommands, explorerAddress, explorerTx,
} from './solana-stealth.js';

export const STEALTH_HELP = `ValkNet Stealth VALK — анонимные одноразовые адреса Solana (devnet)

  valknet stealth meta --key мой.json [--pq]                мета-адрес valk-stealth:… (его публикуют); --pq → valk-stealth-pq:…
                                                            (постквантовый: X25519 + ML-KEM-768, FIPS 203)
  valknet stealth create --to valk-stealth[-pq]:… --amount 5 [--mint SOL|<mint>] [--memo "…"] [--via valk:…,valk:…]
                         (для PQ мета-адреса ретрансляторы --via задаются PQ-адресами valk-pq:…)
                         [--sig <tx>] [--out чек.json]       одноразовый адрес + рунический луковый чек + команды перевода
  valknet stealth seal --note чек.json --to valk-stealth:… --sig <tx> [--via …]   переупаковать чек с подписью транзакции
  valknet stealth balance <адрес> [--mint <mint>]            живой баланс SOL и VALK в devnet
  valknet stealth fund --payer кошелёк.json <адрес> --amount 5 [--mint SOL|<mint>]   перевести (devnet) с кошелька-плательщика
  valknet stealth open --key мой.json [--keypair-out стелс.json] [--to <кошелёк>] <лук|->   вскрыть чек, вывести одноразовый ключ
  valknet stealth claim --key мой.json --to <кошелёк> [--fee-payer кошелёк.json] [--execute] <лук|->   забрать (sweep) на свой кошелёк
Сеть: Solana devnet (https://api.devnet.solana.com). VALK mint: ${VALK_MINT_DEVNET}`;

async function readStdin() { let s = ''; for await (const c of process.stdin) s += c; return s.trim(); }
const packetArg = async (pos) => {
  if (pos[0] === '-' || pos.length === 0) return readStdin();
  if (pos.length === 1 && fs.existsSync(pos[0])) return fs.readFileSync(pos[0], 'utf8').trim(); // путь к файлу с пакетом
  return pos.join('');
};

export async function stealthMain(argv) {
  const [cmd, ...rest] = argv;
  const { values: v, positionals: pos } = parseArgs({
    args: rest, allowPositionals: true,
    options: { key: { type: 'string' }, to: { type: 'string' }, amount: { type: 'string' }, mint: { type: 'string' }, memo: { type: 'string' },
      via: { type: 'string' }, sig: { type: 'string' }, out: { type: 'string' }, note: { type: 'string' }, payer: { type: 'string' },
      'keypair-out': { type: 'string' }, 'fee-payer': { type: 'string' }, execute: { type: 'boolean' }, network: { type: 'string' }, pq: { type: 'boolean' } },
  });
  const network = v.network || 'devnet';
  const mint = v.mint ?? VALK_MINT_DEVNET;
  const decimals = mint === NATIVE ? 9 : VALK_DECIMALS;
  switch (cmd) {
    case 'meta': {
      if (!v.key) throw new Error('нужен --key');
      const sk = loadIdentity(v.key).secret;
      console.log(v.pq ? stealthMetaAddressPQ(sk) : stealthMetaAddress(sk)); return;
    }
    case 'create': {
      if (!v.to || !v.amount) throw new Error('нужны --to (valk-stealth:…) и --amount');
      if (v.memo && Buffer.byteLength(v.memo) > MEMO_MAX) throw new Error(`мемо длиннее ${MEMO_MAX} байт`);
      const p = createStealthPayment(v.to, { amount: toBaseUnits(v.amount, decimals), mint, memo: v.memo || '', sig: v.sig || null, network, relays: v.via ? v.via.split(',') : [] });
      if (v.out) fs.writeFileSync(v.out, p.note + '\n');
      const note = parseNote(p.note);
      console.log(`стелс-адрес (Solana): ${p.address}\nэфемерный ключ E:    ${p.ephemeral}\nпервый хоп:          ${p.firstHop}\nразмер пакета:       ${p.size} байт\n`);
      console.log('1) переведите средства командой:'); for (const c of fundCommands(note, { network })) console.log('   ' + c);
      console.log(`   (или: valknet stealth fund --payer кошелёк.json ${p.address} --amount ${v.amount} --mint ${mint})`);
      console.log('2) отправьте получателю рунический луковый чек (через сеть ValkNet):\n' + p.onion);
      console.log(`\n${explorerAddress(p.address, network)}`); return;
    }
    case 'seal': {
      if (!v.note || !v.to) throw new Error('нужны --note чек.json и --to valk-stealth:…');
      const text = JSON.parse(fs.readFileSync(v.note, 'utf8'));
      const n = parseNote(JSON.stringify(text));
      const note = JSON.stringify({ ...text, s: v.sig ?? n.sig });
      console.log(packNote(note, v.to, { relays: v.via ? v.via.split(',') : [] }).onion); return;
    }
    case 'balance': {
      const addr = pos[0]; if (!isSolanaAddress(addr)) throw new Error('нужен адрес Solana');
      const b = await getBalances(addr, { mint });
      console.log(`${addr}\n  SOL:  ${b.sol}\n  ${mint === NATIVE ? '' : `токен ${mint}: ${fromBaseUnits(b.tokenAmount, b.decimals)}`}\n  ${explorerAddress(addr, network)}`); return;
    }
    case 'fund': {
      const addr = pos[0]; if (!v.payer || !isSolanaAddress(addr) || !v.amount) throw new Error('нужны --payer, <адрес>, --amount');
      const payer = loadSolanaKeypair(v.payer), base = toBaseUnits(v.amount, decimals);
      const r = mint === NATIVE ? await fundWithSol(payer, addr, BigInt(base)) : await fundWithToken(payer, addr, BigInt(base), { mint });
      console.log(`переведено ${v.amount} ${mint === NATIVE ? 'SOL' : 'VALK'} → ${addr}\n${r.signature}\n${r.url}`); return;
    }
    case 'open': case 'claim': {
      if (!v.key) throw new Error('нужен --key');
      const r = openStealthPayment(await packetArg(pos), loadIdentity(v.key).secret);
      const { note, keypair } = r;
      console.log(`чек получен${r.pq ? ' (постквантовый: X25519 + ML-KEM-768)' : ''}. отправитель: ${r.sender.slice(0, 22)}…\n  адрес: ${note.address}\n  сумма: ${fromBaseUnits(note.amount, note.decimals)} ${note.mint === NATIVE ? 'SOL' : `токена ${note.mint}`}\n  сеть:  ${note.network}\n  мемо:  ${note.memo || '—'}\n  tx:    ${note.sig ? explorerTx(note.sig, note.network) : '—'}\n✔ выведенный адрес совпал с чеком`);
      const kpFile = v['keypair-out'];
      if (kpFile) { saveSolanaKeypair(kpFile, keypair); console.log(`одноразовый ключ записан: ${kpFile} (chmod 600; не публикуйте)`); }
      if (cmd === 'open') {
        if (v.to) { console.log('забрать средства (Solana CLI):'); for (const c of sweepCommands(note, v.to, kpFile || '<стелс-ключ.json>', { network })) console.log('  ' + c); }
        return;
      }
      if (!v.to || !isSolanaAddress(v.to)) throw new Error('нужен --to <кошелёк назначения>');
      if (!v.execute) { console.log('сухой прогон (добавьте --execute). Команды:'); for (const c of sweepCommands(note, v.to, kpFile || '<стелс-ключ.json>', { network })) console.log('  ' + c); return; }
      const res = await sweep(keypair, v.to, { mint: note.mint === NATIVE ? null : note.mint, feePayerKp: v['fee-payer'] ? loadSolanaKeypair(v['fee-payer']) : null });
      for (const t of res.txs) console.log(`${t.kind}: ${t.url}`); return;
    }
    default: console.log(STEALTH_HELP);
  }
}
