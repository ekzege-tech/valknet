// Solana devnet для ValkNet Stealth: баланс, перевод на стелс-адрес и «sweep» — на чистом fetch + node:crypto.
// Никаких @solana/web3.js: транзакции (legacy message) собираются и подписываются вручную.
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { base58Encode, base58Decode, ed25519FromSeed, fromBaseUnits, NATIVE, VALK_MINT_DEVNET, VALK_DECIMALS, StealthError } from './stealth.js';

export const DEVNET_RPC = 'https://api.devnet.solana.com';
export const SYSTEM_PROGRAM = '11111111111111111111111111111111';
export const TOKEN_2022 = 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb';
export const TOKEN_LEGACY = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
export const ATA_PROGRAM = 'ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL';
export const LAMPORTS_PER_SIGNATURE = 5000;
export const DEFAULT_GAS_LAMPORTS = 3_000_000n; // 0,003 SOL: комиссия + рента ATA получателя при sweep

export const explorerTx = (sig, cluster = 'devnet') => `https://explorer.solana.com/tx/${sig}?cluster=${cluster}`;
export const explorerAddress = (a, cluster = 'devnet') => `https://explorer.solana.com/address/${a}?cluster=${cluster}`;

// ───────────── RPC ─────────────
export async function rpc(method, params = [], { url = DEVNET_RPC, fetchImpl = globalThis.fetch } = {}) {
  const res = await fetchImpl(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) });
  if (!res.ok) throw new StealthError(`RPC ${method}: HTTP ${res.status}`);
  const j = await res.json();
  if (j.error) throw new StealthError(`RPC ${method}: ${j.error.message}`);
  return j.result;
}

/** Живые балансы адреса: SOL и токен mint (Token-2022/legacy). */
export async function getBalances(address, { mint = VALK_MINT_DEVNET, ...o } = {}) {
  const [bal, toks] = await Promise.all([
    rpc('getBalance', [address, { commitment: 'confirmed' }], o),
    mint && mint !== NATIVE ? rpc('getTokenAccountsByOwner', [address, { mint }, { encoding: 'jsonParsed', commitment: 'confirmed' }], o) : { value: [] },
  ]);
  let amount = 0n, decimals = VALK_DECIMALS; const accounts = [];
  for (const a of toks.value) {
    const ta = a.account.data.parsed.info.tokenAmount;
    amount += BigInt(ta.amount); decimals = ta.decimals; accounts.push(a.pubkey);
  }
  return { address, lamports: BigInt(bal.value), sol: Number(bal.value) / 1e9, mint, tokenAmount: amount, decimals, tokenAccounts: accounts,
    token: Number(amount) / 10 ** decimals };
}

// ───────────── PDA / ATA ─────────────
const P = (1n << 255n) - 19n, D = 37095705934669439343138083508754565189542113879843219016388785533085940283555n;
const pw = (b, e) => { let r = 1n; b %= P; while (e > 0n) { if (e & 1n) r = r * b % P; b = b * b % P; e >>= 1n; } return r; };
/** Лежит ли 32-байтная точка на кривой Ed25519 (PDA обязан быть вне кривой). */
export function isOnCurve(bytes) {
  const b = Buffer.from(bytes); b[31] &= 0x7f;
  let y = 0n; for (let i = 31; i >= 0; i--) y = (y << 8n) | BigInt(b[i]);
  if (y >= P) return false;
  const y2 = y * y % P, u = (y2 - 1n + P) % P, v = (D * y2 + 1n) % P;
  const x2 = u * pw(v, P - 2n) % P;
  if (x2 === 0n) return true;
  return pw(x2, (P - 1n) / 2n) === 1n; // x2 — квадратичный вычет ⇒ корень существует
}
export function findProgramAddress(seeds, programId) {
  const pid = base58Decode(programId);
  for (let bump = 255; bump >= 0; bump--) {
    const h = createHash('sha256').update(Buffer.concat([...seeds, Buffer.from([bump]), pid, Buffer.from('ProgramDerivedAddress')])).digest();
    if (!isOnCurve(h)) return { address: base58Encode(h), bump };
  }
  throw new StealthError('PDA не найден');
}
export const associatedTokenAddress = (owner, mint, tokenProgram = TOKEN_2022) =>
  findProgramAddress([base58Decode(owner), base58Decode(tokenProgram), base58Decode(mint)], ATA_PROGRAM).address;

// ───────────── транзакции (legacy message) ─────────────
const cu16 = (n) => { const o = []; do { let b = n & 0x7f; n >>= 7; if (n) b |= 0x80; o.push(b); } while (n); return Buffer.from(o); };
const u64le = (n) => { const b = Buffer.alloc(8); b.writeBigUInt64LE(BigInt(n)); return b; };
const meta = (pubkey, isSigner, isWritable) => ({ pubkey, isSigner, isWritable });

export const ix = {
  systemTransfer: (from, to, lamports) => ({ programId: SYSTEM_PROGRAM,
    keys: [meta(from, true, true), meta(to, false, true)], data: Buffer.concat([Buffer.from([2, 0, 0, 0]), u64le(lamports)]) }),
  createAtaIdempotent: (payer, ata, owner, mint, tokenProgram = TOKEN_2022) => ({ programId: ATA_PROGRAM,
    keys: [meta(payer, true, true), meta(ata, false, true), meta(owner, false, false), meta(mint, false, false), meta(SYSTEM_PROGRAM, false, false), meta(tokenProgram, false, false)],
    data: Buffer.from([1]) }),
  transferChecked: (src, mint, dst, authority, amount, decimals, tokenProgram = TOKEN_2022) => ({ programId: tokenProgram,
    keys: [meta(src, false, true), meta(mint, false, false), meta(dst, false, true), meta(authority, true, false)],
    data: Buffer.concat([Buffer.from([12]), u64le(amount), Buffer.from([decimals])]) }),
  closeAccount: (account, dest, owner, tokenProgram = TOKEN_2022) => ({ programId: tokenProgram,
    keys: [meta(account, false, true), meta(dest, false, true), meta(owner, true, false)], data: Buffer.from([9]) }),
};

/** Собрать message: порядок аккаунтов — подписанты(w), подписанты(r), прочие(w), прочие(r); fee payer первый. */
export function compileMessage(feePayer, instructions, blockhash) {
  const acc = new Map();
  const add = (k, s, w) => { const e = acc.get(k); if (e) { e.s ||= s; e.w ||= w; } else acc.set(k, { k, s, w }); };
  add(feePayer, true, true);
  for (const i of instructions) { for (const m of i.keys) add(m.pubkey, m.isSigner, m.isWritable); add(i.programId, false, false); }
  const all = [...acc.values()];
  const rank = (a) => (a.k === feePayer ? 0 : a.s && a.w ? 1 : a.s ? 2 : a.w ? 3 : 4);
  all.sort((a, b) => rank(a) - rank(b)); // стабильная сортировка сохраняет порядок появления внутри групп
  const keys = all.map((a) => a.k), idx = new Map(keys.map((k, i) => [k, i]));
  const nSig = all.filter((a) => a.s).length;
  const header = Buffer.from([nSig, all.filter((a) => a.s && !a.w).length, all.filter((a) => !a.s && !a.w).length]);
  const compiled = instructions.map((i) => Buffer.concat([Buffer.from([idx.get(i.programId)]), cu16(i.keys.length),
    Buffer.from(i.keys.map((m) => idx.get(m.pubkey))), cu16(i.data.length), i.data]));
  const message = Buffer.concat([header, cu16(keys.length), ...keys.map(base58Decode), base58Decode(blockhash), cu16(compiled.length), ...compiled]);
  return { message, signerKeys: keys.slice(0, nSig) };
}
/** signers — пары Ed25519 ({address, sign}); возвращает { raw (Buffer), signature (Base58) }. */
export function signTransaction(feePayer, instructions, blockhash, signers) {
  const { message, signerKeys } = compileMessage(feePayer, instructions, blockhash);
  const sigs = signerKeys.map((k) => { const s = signers.find((x) => x.address === k); if (!s) throw new StealthError(`нет подписи для ${k}`); return s.sign(message); });
  return { raw: Buffer.concat([cu16(sigs.length), ...sigs, message]), signature: base58Encode(sigs[0]) };
}
export async function sendAndConfirm(raw, signature, o = {}, { timeoutMs = 60000 } = {}) {
  await rpc('sendTransaction', [raw.toString('base64'), { encoding: 'base64', preflightCommitment: 'confirmed' }], o);
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    const { value: [st] } = await rpc('getSignatureStatuses', [[signature], { searchTransactionHistory: true }], o);
    if (st?.err) throw new StealthError(`транзакция отклонена: ${JSON.stringify(st.err)}`);
    if (st && (st.confirmationStatus === 'confirmed' || st.confirmationStatus === 'finalized')) return signature;
    await new Promise((r) => setTimeout(r, 1200));
  }
  throw new StealthError('таймаут подтверждения ' + signature);
}
export async function sendInstructions(feePayerKp, instructions, extraSigners = [], o = {}) {
  const { value } = await rpc('getLatestBlockhash', [{ commitment: 'confirmed' }], o);
  const { raw, signature } = signTransaction(feePayerKp.address, instructions, value.blockhash, [feePayerKp, ...extraSigners]);
  await sendAndConfirm(raw, signature, o);
  return { signature, url: explorerTx(signature) };
}

// ───────────── ключи ─────────────
/** Загрузить кошелёк Solana CLI (JSON из 64 чисел). Содержимое не логируется. */
export function loadSolanaKeypair(file) {
  const a = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!Array.isArray(a) || a.length !== 64) throw new StealthError('ожидался JSON-массив из 64 байт (Solana keypair)');
  const kp = ed25519FromSeed(Buffer.from(a.slice(0, 32)));
  if (!kp.publicKey.equals(Buffer.from(a.slice(32)))) throw new StealthError('публичная часть ключа не совпадает с seed');
  return kp;
}
export function saveSolanaKeypair(file, kp) { fs.writeFileSync(file, JSON.stringify([...kp.secretKey]), { mode: 0o600 }); }

// ───────────── высокоуровневые операции ─────────────
const toDecimals = async (mint, o) => (await rpc('getAccountInfo', [mint, { encoding: 'jsonParsed' }], o)).value?.data?.parsed?.info?.decimals;
async function mintProgram(mint, o) {
  const v = (await rpc('getAccountInfo', [mint, { encoding: 'base64' }], o)).value;
  if (!v) throw new StealthError('mint не найден в этой сети');
  return v.owner;
}

/** Перевод SOL (lamports) на стелс-адрес. */
export async function fundWithSol(payerKp, stealthAddress, lamports, o = {}) {
  return sendInstructions(payerKp, [ix.systemTransfer(payerKp.address, stealthAddress, lamports)], [], o);
}
/**
 * Перевод токена (по умолчанию VALK Token-2022) на стелс-адрес; ATA создаётся за счёт payer.
 * gasLamports — немного SOL «на газ» в той же транзакции, чтобы получатель мог забрать токен без внешнего плательщика комиссии
 * (иначе придётся указать feePayer при sweep, что связывает кошелёк плательщика с клеймом).
 */
export async function fundWithToken(payerKp, stealthAddress, amountBase, { mint = VALK_MINT_DEVNET, gasLamports = DEFAULT_GAS_LAMPORTS, ...o } = {}) {
  const prog = await mintProgram(mint, o), decimals = await toDecimals(mint, o) ?? VALK_DECIMALS;
  const src = associatedTokenAddress(payerKp.address, mint, prog), dst = associatedTokenAddress(stealthAddress, mint, prog);
  return sendInstructions(payerKp, [
    ix.createAtaIdempotent(payerKp.address, dst, stealthAddress, mint, prog),
    ix.transferChecked(src, mint, dst, payerKp.address, amountBase, decimals, prog),
    ...(gasLamports > 0n ? [ix.systemTransfer(payerKp.address, stealthAddress, gasLamports)] : []),
  ], [], o);
}
/**
 * Забрать всё со стелс-адреса на dest: токен (если mint задан и есть остаток; счёт закрывается, рента уходит dest), затем SOL.
 * feePayerKp (необязательно) платит комиссии сам — тогда на стелс-адресе не обязан быть SOL.
 * @returns {{ txs: [{kind, signature, url}] }}
 */
export async function sweep(stealthKp, dest, { mint = null, feePayerKp = null, ...o } = {}) {
  const txs = [], payer = feePayerKp || stealthKp, extra = feePayerKp ? [stealthKp] : [];
  if (!feePayerKp && BigInt((await rpc('getBalance', [stealthKp.address], o)).value) < BigInt(LAMPORTS_PER_SIGNATURE))
    throw new StealthError('на стелс-адресе нет SOL на комиссию — передайте feePayerKp (или отправитель должен был положить немного SOL «на газ»)');
  if (mint && mint !== NATIVE) {
    const b = await getBalances(stealthKp.address, { mint, ...o });
    if (b.tokenAmount > 0n) {
      const prog = await mintProgram(mint, o);
      const src = associatedTokenAddress(stealthKp.address, mint, prog), dst = associatedTokenAddress(dest, mint, prog);
      const r = await sendInstructions(payer, [
        ix.createAtaIdempotent(payer.address, dst, dest, mint, prog),
        ix.transferChecked(src, mint, dst, stealthKp.address, b.tokenAmount, b.decimals, prog),
        ix.closeAccount(src, dest, stealthKp.address, prog),
      ], extra, o);
      txs.push({ kind: 'token', ...r });
    }
  }
  const lamports = BigInt((await rpc('getBalance', [stealthKp.address, { commitment: 'confirmed' }], o)).value);
  const fee = BigInt(LAMPORTS_PER_SIGNATURE * (feePayerKp ? 2 : 1));
  const out = feePayerKp ? lamports : lamports - fee;
  if (out > 0n) { const r = await sendInstructions(payer, [ix.systemTransfer(stealthKp.address, dest, out)], extra, o); txs.push({ kind: 'sol', ...r }); }
  if (!txs.length) throw new StealthError('на стелс-адресе нечего забирать');
  return { txs };
}

// ───────────── готовые команды Solana CLI / spl-token ─────────────
export function fundCommands(note, { network = 'devnet' } = {}) {
  const amt = fromBaseUnits(note.amount, note.decimals);
  if (note.mint === NATIVE) return [`solana transfer ${note.address} ${amt} --url ${network} --allow-unfunded-recipient`];
  return [`spl-token transfer --program-id ${TOKEN_2022} ${note.mint} ${amt} ${note.address} --fund-recipient --allow-unfunded-recipient --url ${network}`,
    `solana transfer ${note.address} 0.003 --allow-unfunded-recipient --url ${network}   # SOL «на газ» для клейма`];
}
export function sweepCommands(note, dest, keypairFile, { network = 'devnet' } = {}) {
  const cmds = [];
  if (note.mint !== NATIVE) cmds.push(`spl-token transfer --program-id ${TOKEN_2022} ${note.mint} ALL ${dest} --owner ${keypairFile} --fee-payer ${keypairFile} --fund-recipient --allow-unfunded-recipient --url ${network}`);
  cmds.push(`solana transfer --keypair ${keypairFile} ${dest} ALL --allow-unfunded-recipient --url ${network}`);
  return cmds;
}
