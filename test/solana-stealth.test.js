import test from 'node:test';
import assert from 'node:assert/strict';
import { verify, createPublicKey, randomBytes } from 'node:crypto';
import { base58Decode, base58Encode, ed25519FromSeed, VALK_MINT_DEVNET, NATIVE, StealthError } from '../src/stealth.js';
import {
  rpc, getBalances, isOnCurve, findProgramAddress, associatedTokenAddress, compileMessage, signTransaction, ix, sendInstructions, sweep, fundWithToken,
  fundCommands, sweepCommands, explorerTx, explorerAddress, TOKEN_2022, ATA_PROGRAM, SYSTEM_PROGRAM, LAMPORTS_PER_SIGNATURE, DEFAULT_GAS_LAMPORTS,
} from '../src/solana-stealth.js';

const kp = () => ed25519FromSeed(randomBytes(32));
const PHANTOM = 'Cb6Fj9CXnnLoXbkSwb35s7iweHM33n5KfXq1JxiD7dW8';

/** Мини-эмулятор devnet RPC: запоминает вызовы, отвечает по таблице. */
function mockRpc(handlers) {
  const calls = [];
  const fetchImpl = async (url, init) => {
    const { method, params } = JSON.parse(init.body); calls.push({ url, method, params });
    const h = handlers[method]; if (!h) return { ok: true, json: async () => ({ error: { message: `нет обработчика ${method}` } }) };
    const result = typeof h === 'function' ? h(params) : h;
    return { ok: true, json: async () => (result instanceof Error ? { error: { message: result.message } } : { result }) };
  };
  return { fetchImpl, calls };
}

test('PDA/ATA: адрес токен-аккаунта Phantom для VALK совпадает с ончейн-значением; PDA вне кривой, кошельки — на кривой', () => {
  assert.equal(associatedTokenAddress(PHANTOM, VALK_MINT_DEVNET), '6U1uixfdA5J3PK5WCokAroUekupfWyHwdvgPfSYNxEQA');
  assert.ok(!isOnCurve(base58Decode('6U1uixfdA5J3PK5WCokAroUekupfWyHwdvgPfSYNxEQA')));
  for (let i = 0; i < 20; i++) assert.ok(isOnCurve(kp().publicKey));
  const { address, bump } = findProgramAddress([Buffer.from('valk')], ATA_PROGRAM); assert.ok(bump <= 255 && !isOnCurve(base58Decode(address)));
});

test('compileMessage: порядок аккаунтов, заголовок, дедупликация, fee payer первый', () => {
  const a = kp(), b = kp();
  const { message, signerKeys } = compileMessage(a.address, [ix.systemTransfer(a.address, b.address, 1000)], base58Encode(Buffer.alloc(32, 1)));
  assert.deepEqual(signerKeys, [a.address]);
  assert.deepEqual([...message.subarray(0, 4)], [1, 0, 1, 3]); // 1 подпись, 0 readonly-signed, 1 readonly-unsigned (System), 3 ключа
  assert.deepEqual(message.subarray(4, 36), a.publicKey); assert.deepEqual(message.subarray(36, 68), b.publicKey);
  assert.deepEqual(message.subarray(68, 100), Buffer.alloc(32)); // System Program
  assert.deepEqual(message.subarray(100, 132), Buffer.alloc(32, 1));
  // инструкция: programIdIndex=2, 2 аккаунта [0,1], данные: 02000000 + u64
  assert.deepEqual([...message.subarray(132)], [1, 2, 2, 0, 1, 12, 2, 0, 0, 0, 0xe8, 3, 0, 0, 0, 0, 0, 0]);
  // два подписанта: fee payer + владелец (стелс)
  const s = kp();
  const c = compileMessage(a.address, [ix.transferChecked(kp().address, VALK_MINT_DEVNET, kp().address, s.address, 5n, 9)], base58Encode(Buffer.alloc(32)));
  assert.deepEqual(c.signerKeys, [a.address, s.address]);
});

test('signTransaction: подпись проверяется открытым ключом, signature = первая подпись, нет подписанта — ошибка', () => {
  const a = kp(), b = kp(), bh = base58Encode(randomBytes(32));
  const { raw, signature } = signTransaction(a.address, [ix.systemTransfer(a.address, b.address, 5)], bh, [a]);
  assert.equal(raw[0], 1); const sig = raw.subarray(1, 65), msg = raw.subarray(65);
  assert.equal(base58Encode(sig), signature);
  assert.ok(verify(null, msg, createPublicKey({ key: Buffer.concat([Buffer.from('302a300506032b6570032100', 'hex'), a.publicKey]), format: 'der', type: 'spki' }), sig));
  assert.throws(() => signTransaction(a.address, [ix.systemTransfer(a.address, b.address, 5)], bh, []), /нет подписи/);
});

test('rpc/getBalances: чистый fetch к devnet, суммирует токен-аккаунты, ошибки RPC', async () => {
  const addr = kp().address;
  const { fetchImpl, calls } = mockRpc({
    getBalance: { value: 5_000_000 },
    getTokenAccountsByOwner: { value: [
      { pubkey: 'A', account: { data: { parsed: { info: { tokenAmount: { amount: '12500000000', decimals: 9 } } } } } },
      { pubkey: 'B', account: { data: { parsed: { info: { tokenAmount: { amount: '500000000', decimals: 9 } } } } } },
    ] },
  });
  const b = await getBalances(addr, { fetchImpl });
  assert.equal(b.sol, 0.005); assert.equal(b.tokenAmount, 13_000_000_000n); assert.equal(b.token, 13); assert.deepEqual(b.tokenAccounts, ['A', 'B']);
  assert.ok(calls.every((c) => c.url === 'https://api.devnet.solana.com'));
  assert.deepEqual(calls.find((c) => c.method === 'getTokenAccountsByOwner').params.slice(0, 2), [addr, { mint: VALK_MINT_DEVNET }]);
  const onlySol = await getBalances(addr, { mint: NATIVE, fetchImpl }); assert.equal(onlySol.tokenAmount, 0n);
  await assert.rejects(() => rpc('boom', [], { fetchImpl }), /нет обработчика/);
  await assert.rejects(() => rpc('x', [], { fetchImpl: async () => ({ ok: false, status: 429 }) }), /HTTP 429/);
});

const chain = (extra = {}) => mockRpc({
  getLatestBlockhash: { value: { blockhash: base58Encode(randomBytes(32)) } },
  sendTransaction: (p) => 'sig',
  getSignatureStatuses: { value: [{ confirmationStatus: 'confirmed', err: null }] },
  getAccountInfo: ([addr, o]) => ({ value: o.encoding === 'jsonParsed' ? { data: { parsed: { info: { decimals: 9 } } } } : { owner: TOKEN_2022 } }),
  ...extra,
});

test('sendInstructions: блокхеш → подпись → sendTransaction (base64) → подтверждение; отклонённая транзакция — ошибка', async () => {
  const a = kp(), { fetchImpl, calls } = chain();
  const r = await sendInstructions(a, [ix.systemTransfer(a.address, kp().address, 1)], [], { fetchImpl });
  assert.ok(r.url.startsWith('https://explorer.solana.com/tx/') && r.url.endsWith('?cluster=devnet'));
  const sent = calls.find((c) => c.method === 'sendTransaction'); assert.equal(sent.params[1].encoding, 'base64');
  assert.equal(Buffer.from(sent.params[0], 'base64')[0], 1);
  const bad = chain({ getSignatureStatuses: { value: [{ err: { InstructionError: [0, 'Custom'] } }] } });
  await assert.rejects(() => sendInstructions(a, [ix.systemTransfer(a.address, kp().address, 1)], [], { fetchImpl: bad.fetchImpl }), /отклонена/);
});

test('sweep: токен (перевод + закрытие счёта) и SOL; комиссия вычитается; без SOL и feePayer — понятная ошибка', async () => {
  const stealth = kp(), dest = kp().address;
  const txs = [];
  const { fetchImpl } = chain({
    getBalance: () => ({ value: 3_000_000 }),
    getTokenAccountsByOwner: { value: [{ pubkey: 'T', account: { data: { parsed: { info: { tokenAmount: { amount: '777', decimals: 9 } } } } } }] },
    sendTransaction: (p) => { txs.push(Buffer.from(p[0], 'base64')); return 'sig'; },
  });
  const r = await sweep(stealth, dest, { mint: VALK_MINT_DEVNET, fetchImpl });
  assert.deepEqual(r.txs.map((t) => t.kind), ['token', 'sol']);
  // токен-tx: 3 инструкции (create ATA idempotent, transferChecked 777, closeAccount); SOL-tx: перевод 3_000_000 − 5000
  const tokenMsg = txs[0].subarray(65);
  assert.ok(tokenMsg.includes(Buffer.from([12, 0x09, 0x03, 0, 0, 0, 0, 0, 0, 9]))); // transferChecked(777 = 0x0309, decimals 9)
  assert.ok(tokenMsg.includes(Buffer.from([9]))); // closeAccount
  assert.ok(txs[1].subarray(65).includes(Buffer.concat([Buffer.from([2, 0, 0, 0]), (() => { const b = Buffer.alloc(8); b.writeBigUInt64LE(BigInt(3_000_000 - LAMPORTS_PER_SIGNATURE)); return b; })()])));
  // нет SOL и нет feePayer
  const poor = chain({ getBalance: { value: 0 }, getTokenAccountsByOwner: { value: [{ pubkey: 'T', account: { data: { parsed: { info: { tokenAmount: { amount: '5', decimals: 9 } } } } } }] } });
  await assert.rejects(() => sweep(stealth, dest, { mint: VALK_MINT_DEVNET, fetchImpl: poor.fetchImpl }), /нет SOL на комиссию/);
  // с внешним плательщиком комиссий (две подписи) — работает без SOL на стелс-адресе
  const feePayer = kp();
  const rp = await sweep(stealth, dest, { mint: VALK_MINT_DEVNET, feePayerKp: feePayer, fetchImpl: poor.fetchImpl });
  assert.deepEqual(rp.txs.map((t) => t.kind), ['token']);
});

test('fundWithToken: создаёт ATA получателя, переводит токены и кладёт SOL «на газ»', async () => {
  const payer = kp(), stealth = kp().address, sent = [];
  const { fetchImpl } = chain({ sendTransaction: (p) => { sent.push(Buffer.from(p[0], 'base64')); return 'sig'; } });
  await fundWithToken(payer, stealth, 5_000_000_000n, { fetchImpl });
  const msg = sent[0].subarray(65);
  assert.ok(msg.includes(base58Decode(associatedTokenAddress(stealth, VALK_MINT_DEVNET))), 'ATA стелс-адреса в транзакции');
  assert.ok(msg.includes(base58Decode(stealth)));
  assert.ok(msg.includes(Buffer.concat([Buffer.from([2, 0, 0, 0]), (() => { const b = Buffer.alloc(8); b.writeBigUInt64LE(DEFAULT_GAS_LAMPORTS); return b; })()])), 'газ');
  const none = []; const c2 = chain({ sendTransaction: (p) => { none.push(Buffer.from(p[0], 'base64')); return 'sig'; } });
  await fundWithToken(payer, stealth, 1n, { fetchImpl: c2.fetchImpl, gasLamports: 0n });
  assert.ok(!none[0].includes(Buffer.concat([Buffer.from([2, 0, 0, 0]), (() => { const b = Buffer.alloc(8); b.writeBigUInt64LE(DEFAULT_GAS_LAMPORTS); return b; })()])));
});

test('готовые команды spl-token / solana и ссылки Solana Explorer (devnet)', () => {
  const note = { address: kp().address, mint: VALK_MINT_DEVNET, amount: '12500000000', decimals: 9, network: 'devnet' };
  const [f, gas] = fundCommands(note);
  assert.match(f, new RegExp(`^spl-token transfer --program-id ${TOKEN_2022} ${VALK_MINT_DEVNET} 12.5 ${note.address} --fund-recipient`)); assert.match(f, /--url devnet/);
  assert.match(gas, /^solana transfer .* 0\.003/);
  assert.deepEqual(fundCommands({ ...note, mint: NATIVE, amount: '5000000' }), [`solana transfer ${note.address} 0.005 --url devnet --allow-unfunded-recipient`]);
  const sw = sweepCommands(note, PHANTOM, 'k.json'); assert.equal(sw.length, 2);
  assert.match(sw[0], new RegExp(`${VALK_MINT_DEVNET} ALL ${PHANTOM} --owner k.json --fee-payer k.json`)); assert.match(sw[1], /^solana transfer --keypair k.json .* ALL/);
  assert.equal(sweepCommands({ ...note, mint: NATIVE }, PHANTOM, 'k.json').length, 1);
  assert.equal(explorerTx('S'), 'https://explorer.solana.com/tx/S?cluster=devnet'); assert.equal(explorerAddress('A'), 'https://explorer.solana.com/address/A?cluster=devnet');
  assert.equal(SYSTEM_PROGRAM.length, 32);
});
