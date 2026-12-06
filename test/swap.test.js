// Swap to VALK (devnet demo: test tokens + treasury) and paying network fees in VALK (relay = fee payer).
import test from 'node:test';
import assert from 'node:assert/strict';
import { verify, createPublicKey } from 'node:crypto';
import { localWorker, loadCore, fetchVia } from '../tools/app-local.mjs';
import { base58Encode } from '../src/stealth.js';

const V = loadCore();
const spki = (k) => createPublicKey({ key: Buffer.concat([Buffer.from('302a300506032b6570032100', 'hex'), Buffer.from(k.publicKey)]), format: 'der', type: 'spki' });
const BH = base58Encode(Buffer.from(V.rnd(32)));
const F = V.SWAP_CONFIG.fee, MINT = V.VALK_MINT, T = V.SWAP_CONFIG.networks.devnet.tokens;
const fk = V.edKeypair(V.rnd(32)), user = () => V.edKeypair(V.rnd(32));
const other = () => V.edKeypair(V.rnd(32)).address;

test('swap: demo rates in one config, integer math rounds down, dust and oversize refused', () => {
  assert.equal(V.swapQuote('tUSDT', '1000000').out, 10_000_000_000n, '1 tUSDT = 10 VALK (demo)');
  assert.equal(V.swapQuote('tBTC', '1000000').out, 20_000_000_000n, '0.01 tBTC = 20 VALK (demo)');
  assert.equal(V.swapQuote('tXRP', '1').out, 5000n);
  assert.equal(V.swapQuote('SOL', '1000000000').out, 500_000_000_000n, '1 SOL = 500 VALK (demo)');
  assert.equal(V.swapQuote('SOL', '10000000').out, 5_000_000_000n, '0.01 SOL = 5 VALK (demo)');
  assert.throws(() => V.swapQuote('tUSDT', '0'));
  assert.throws(() => V.swapQuote('tUSDT', '-1'));
  assert.throws(() => V.swapQuote('tUSDT', '200000000'), /too large/, '200 tUSDT = 2000 VALK > per-swap cap');
  assert.throws(() => V.swapQuote('SOL', '3000000000'), /too large/, '3 SOL = 1500 VALK > per-swap cap');
  assert.throws(() => V.swapQuote('BTC', '1'), /unknown token/);
  assert.throws(() => V.swapQuote('constructor', '1'), /unknown token/);
  assert.match(V.SWAP_CONFIG.label, /Тестовая сеть, демо-курс, не настоящие деньги/);
  assert.equal(T.tXRP.name, 'Test XRP'); assert.equal(T.SOL.native, true); assert.equal(T.SOL.rate, 500n); assert.equal(T.SOL.claim, undefined);
  assert.ok(!('XRP' in V.SWAP_CONFIG.networks.mainnet.tokens), 'XRP not offered on mainnet');
  assert.equal(V.SWAP_CONFIG.networks.mainnet.tokens.SOL.mint, 'So11111111111111111111111111111111111111112');
  assert.equal(V.SWAP_CONFIG.networks.mainnet.tokens.SOL.native, true);
  for (const [s, tok] of Object.entries(T)) if (!tok.native) assert.ok(V.isSolAddr(tok.mint), s);
});

test('swap: request parsing is strict', () => {
  const ok = { action: 'swap', address: user().address, symbol: 'tETH', blockhash: BH, amount: '100000000' };
  assert.equal(V.parseSwapRequest(ok).out, 200_000_000_000n);
  for (const bad of [{ ...ok, action: 'x' }, { ...ok, address: 'abc' }, { ...ok, blockhash: '1' }, { ...ok, symbol: 'ETH' }, { ...ok, amount: '1e9' }, { ...ok, amount: '0' }, { ...ok, amount: '99999999999999999999' }, null])
    assert.throws(() => V.parseSwapRequest(bad));
  assert.equal(V.parseSwapRequest({ ...ok, action: 'claim' }).amountIn, undefined);
  const sol = { action: 'swap', address: user().address, symbol: 'SOL', blockhash: BH, amount: '10000000' };
  assert.equal(V.parseSwapRequest(sol).out, 5_000_000_000n);
  assert.throws(() => V.parseSwapRequest({ ...sol, action: 'claim' }), /not claimable/);
  assert.throws(() => V.claimBase('SOL'), /not claimable/);
  assert.throws(() => V.claimIxs(user().address, fk.address, 'SOL'), /not claimable/);
});

test('swap: mainnet provider is config-only and stays off until a VALK mint is set', async () => {
  const C = loadCore(); C.SWAP_CONFIG.active = 'mainnet';
  assert.equal(C.swapNet().provider, 'jupiter');
  await assert.rejects(() => C.swapToValk(user(), 'USDC', '1000000'), /not enabled yet/);
  await assert.rejects(() => C.swapToValk(user(), 'SOL', '1000000000'), /not enabled yet/);
  assert.throws(() => C.swapQuote('USDC', '1'), /devnet-only/);
  assert.ok('SOL' in C.swapNet().tokens);
});

test('swap: SOL is a native System transfer to the treasury in the same co-signed message', () => {
  const u = user().address, ixs = V.swapIxs(u, fk.address, 'SOL', 10_000_000n);
  assert.equal(ixs.length, 3);
  assert.equal(ixs[1].programId, '11111111111111111111111111111111', 'native SOL, no wrap');
  assert.equal(ixs[1].keys[0].pubkey, u);
  assert.equal(ixs[1].keys[1].pubkey, fk.address);
  assert.equal(ixs[2].programId, V.TOKEN22);
  const { signerKeys, message } = V.compileMessage(fk.address, ixs, BH);
  assert.deepEqual([...signerKeys], [fk.address, u]);
  // a SPL transfer of tUSDT still uses Token-2022, not System
  assert.notEqual(V.swapIxs(u, fk.address, 'tUSDT', 1_000_000n)[1].programId, '11111111111111111111111111111111');
  void message;
});

test('swap: signSerializedTx puts our signature in our slot (legacy and v0) and refuses foreign transactions', () => {
  const me = user(), payer = user(), ixs = [V.IX.createAtaIdempotent(payer.address, V.ataOf(me.address, MINT), me.address, MINT), V.IX.transferChecked(V.ataOf(me.address, MINT), MINT, V.ataOf(payer.address, MINT), me.address, 5n, 9)];
  const { message } = V.compileMessage(payer.address, ixs, BH), mk = (msg) => Buffer.concat([Buffer.from([2]), Buffer.alloc(128), msg]).toString('base64');
  const out = V.signSerializedTx(mk(message), me), sig = Buffer.from(out.subarray(1 + 64, 1 + 128));
  assert.ok(verify(null, message, spki(me), sig), 'legacy: slot 1');
  assert.deepEqual(Buffer.from(out.subarray(1, 65)), Buffer.alloc(64), 'payer slot untouched');
  const v0 = Buffer.concat([Buffer.from([0x80]), message.subarray(0, 3 + 1 + 32 * 5 + 32 + 1).length ? message.subarray(0, message.length) : message, Buffer.from([0])]); // v0 = 0x80 prefix + same layout + empty lookup table list
  const out0 = V.signSerializedTx(mk(v0), me); assert.ok(verify(null, v0, spki(me), Buffer.from(out0.subarray(65, 129))), 'v0: slot 1');
  assert.throws(() => V.signSerializedTx(mk(message), user()), /does not need our signature/);
});

// ── fee payer gate ──
const msgOf = (ixs, payer = fk.address, bh = BH) => V.compileMessage(payer, ixs, bh).message;
const pay = (u, to, amt, exists, feeOverride) => {
  const ixs = V.feePayerPayIxs(u.address, fk.address, to, amt, exists);
  if (feeOverride !== undefined) ixs[ixs.length - 1] = V.IX.transferChecked(V.ataOf(u.address, MINT), MINT, V.faucetValkAta(fk.address), u.address, feeOverride, 9);
  return ixs;
};
test('fee payer: a regular VALK transfer + VALK fee to treasury is accepted (existing and new recipient account)', () => {
  const u = user(), to = other();
  let v = V.verifyFeePayerMessage(msgOf(pay(u, to, 1_000_000_000n, true)), fk.address);
  assert.equal(v.user, u.address); assert.equal(v.fee, F.valk); assert.equal(v.creates, 0);
  v = V.verifyFeePayerMessage(msgOf(pay(u, to, 1_000_000_000n, false)), fk.address);
  assert.equal(v.creates, 1); assert.equal(v.fee, F.valkWithNewAccount);
  assert.throws(() => V.verifyFeePayerMessage(msgOf(pay(u, to, 1n, false, F.valk)), fk.address), /fee too low/, 'new account must pay the higher fee');
  assert.throws(() => V.verifyFeePayerMessage(msgOf(pay(u, to, 1n, true, F.valk - 1n)), fk.address), /fee too low/);
});

test('fee payer: every way to drain or abuse the relay is rejected', () => {
  const u = user(), to = other(), good = () => pay(u, to, 5n, true), ua = V.ataOf(u.address, MINT), fa = V.faucetValkAta(fk.address), rej = (ixs, re, payer) => assert.throws(() => V.verifyFeePayerMessage(msgOf(ixs, payer), fk.address), re);
  // faucet funds as source / authority
  rej([V.IX.transferChecked(fa, MINT, V.ataOf(to, MINT), fk.address, 5n, 9), ...good().slice(-1)], /only VALK transfers from your own account/);
  rej([V.IX.transferChecked(ua, MINT, V.ataOf(to, MINT), fk.address, 5n, 9), good()[1]], /only VALK transfers/);
  // other mint (a test token or anything else)
  rej([V.IX.transferChecked(V.ataOf(u.address, T.tUSDT.mint), T.tUSDT.mint, V.ataOf(to, T.tUSDT.mint), u.address, 5n, 6), good()[1]], /only VALK transfers/);
  // somebody else's account as source, wrong decimals
  rej([V.IX.transferChecked(V.ataOf(to, MINT), MINT, ua, u.address, 5n, 9), good()[1]], /only VALK transfers/);
  rej([V.IX.transferChecked(ua, MINT, V.ataOf(to, MINT), u.address, 5n, 6), good()[1]], /only VALK transfers/);
  // SOL out of the fee payer, token approve/close/set-authority, memo, compute budget
  rej([V.IX.systemTransfer(fk.address, u.address, 1_000_000n), ...good()], /instruction not allowed/);
  // a SOL System transfer to the treasury is valid only in a swap message, never on the fee-in-VALK path
  rej([V.IX.systemTransfer(u.address, fk.address, 10_000_000n), ...good()], /instruction not allowed/);
  rej([good()[0], V.IX.systemTransfer(u.address, fk.address, 10_000_000n), good()[1]], /instruction not allowed/);
  rej([V.IX.closeAccount(fa, u.address, fk.address), ...good()], /instruction not allowed/);
  rej([{ programId: V.TOKEN22, keys: [{ pubkey: ua, isSigner: false, isWritable: true }, { pubkey: other(), isSigner: false, isWritable: false }, { pubkey: u.address, isSigner: true, isWritable: false }], data: Uint8Array.of(4, 1, 0, 0, 0, 0, 0, 0, 0) }, ...good()], /instruction not allowed/);
  // create-ATA abuse: other payer, wrong mint, faucet as owner, two creates
  rej([V.IX.createAtaIdempotent(u.address, V.ataOf(to, MINT), to, MINT), ...good()], /token-account creation/);
  rej([V.IX.createAtaIdempotent(fk.address, V.ataOf(to, T.tBTC.mint), to, T.tBTC.mint), ...pay(u, to, 5n, false)], /token-account creation/);
  rej([V.IX.createAtaIdempotent(fk.address, fa, fk.address, MINT), ...pay(u, to, 5n, false)], /token-account creation/);
  rej([V.IX.createAtaIdempotent(fk.address, V.ataOf(to, MINT), to, MINT), V.IX.createAtaIdempotent(fk.address, V.ataOf(other(), MINT), other(), MINT), ...pay(u, to, 5n, false).slice(1)], /token-account creation|only|unexpected/);
  // no fee, no payment, too many transfers
  rej([good()[0]], /unexpected instruction set/);
  rej([good()[1]], /unexpected instruction set/);
  rej([good()[0], good()[0], good()[0], good()[1]], /unexpected instruction set/);
  rej([V.IX.transferChecked(ua, MINT, fa, u.address, F.valk, 9), V.IX.transferChecked(ua, MINT, fa, u.address, F.valk, 9)], /no payment instruction|unexpected/);
  // wrong fee payer / signer layout
  rej(good(), /fee payer must be the relay/, u.address);
  rej(good(), /fee payer must be the relay/, other());
  // transfer to self, zero amount
  rej([V.IX.transferChecked(ua, MINT, ua, u.address, 5n, 9), good()[1]], /transfer to self/);
  rej([V.IX.transferChecked(ua, MINT, V.ataOf(to, MINT), u.address, 0n, 9), good()[1]], /zero transfer/);
  // second signer that is not the transfer authority → the relay must not co-sign a message with an extra signer
  const extra = other(); rej([...good(), { programId: V.TOKEN22, keys: [{ pubkey: ua, isSigner: false, isWritable: true }, { pubkey: V.ataOf(extra, MINT), isSigner: false, isWritable: true }, { pubkey: extra, isSigner: true, isWritable: false }], data: Uint8Array.of(3, 1, 0, 0, 0, 0, 0, 0, 0) }], /instruction not allowed|exactly one user signer/);
  // garbage / versioned / truncated
  assert.throws(() => V.verifyFeePayerMessage(Uint8Array.of(0x80, 1, 0, 0), fk.address), /versioned/);
  assert.throws(() => V.verifyFeePayerMessage(msgOf(good()).subarray(0, 50), fk.address), /truncated|bad/);
  assert.throws(() => V.verifyFeePayerMessage(new Uint8Array(3000), fk.address), /too large/);
  const m = msgOf(good()); assert.throws(() => V.verifyFeePayerMessage(Buffer.concat([m, Buffer.from([1])]), fk.address), /trailing/);
});

// ── worker end-to-end (mock devnet RPC; the Worker never calls an RPC) ──
function rig() {
  const state = { sent: [], pool: 1_000_000_000_000_000n, userTok: new Map(), lamports: 200_000_000, exists: false, bh: BH, userLamports: 0 };
  const rpcMock = async (body) => {
    const { method, params } = JSON.parse(body);
    const isF = params[0] === fk.address, mint = params[1] && params[1].mint;
    const tok = (amt) => ({ value: amt > 0n ? [{ pubkey: 'x', account: { data: { parsed: { info: { tokenAmount: { amount: String(amt), decimals: 9 } } } } } }] : [] });
    const r = { getBalance: { value: isF ? state.lamports : state.userLamports }, getTokenAccountsByOwner: tok(isF ? state.pool : (state.userTok.get(mint) ?? 0n)),
      getAccountInfo: { value: state.exists ? { lamports: 1 } : null }, getLatestBlockhash: { value: { blockhash: state.bh } }, sendTransaction: 'ok',
      getSignatureStatuses: { value: [{ confirmationStatus: 'confirmed', err: null }] } }[method];
    if (method === 'sendTransaction') state.sent.push(Buffer.from(params[0], 'base64'));
    return new Response(JSON.stringify({ jsonrpc: '2.0', id: 1, result: r }), { headers: { 'content-type': 'application/json' } });
  };
  return { state, mk: async () => { const w = await localWorker({ faucetSeed: V.b58enc(fk.secretKey.subarray(0, 32)) }); const C = loadCore({ fetchImpl: (url, init) => (String(url).includes('solana.com') ? rpcMock(init.body) : fetchVia(w)(url, init)) }); C.APP.sleep = async () => {}; return { w, C }; } };
}
const post = (w, path, body) => w.fetch(new Request('http://valk.local' + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }));

test('swap worker: GET info, claim → atomic swap (two signatures, exact rebuilt message), limits and idempotency', async () => {
  const { state, mk } = rig(), { w, C } = await mk(), u = user(), realFetch = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error('Worker не ходит в RPC'); };
  try {
    const info = await (await w.fetch(new Request('http://valk.local/api/swap'))).json();
    assert.equal(info.address, fk.address); assert.equal(info.tokens.tUSDT.rate, '10'); assert.equal(info.provider, 'treasury'); assert.match(info.label, /не настоящие деньги/);
    // claim
    const c = await C.requestTestToken(u, 'tUSDT'); assert.equal(c.amount, 100_000_000n);
    let tx = state.sent.at(-1); assert.equal(tx[0], 1, 'claim: one signature (relay pays everything)');
    assert.ok(verify(null, tx.subarray(65), spki(fk), tx.subarray(1, 65)));
    assert.deepEqual(Buffer.from(tx.subarray(65)), Buffer.from(C.compileMessage(fk.address, C.claimIxs(u.address, fk.address, 'tUSDT'), BH).message));
    state.bh = base58Encode(Buffer.from(V.rnd(32)));
    assert.match(await C.requestTestToken(u, 'tUSDT').catch((e) => e.message), /already claimed/, 'one claim per address per day');
    await C.requestTestToken(u, 'tBTC');
    // swap 50 tUSDT -> 500 VALK
    state.userTok.set(T.tUSDT.mint, 100_000_000n);
    const s = await C.swapToValk(u, 'tUSDT', '50000000'); assert.equal(s.amount, 500_000_000_000n);
    tx = state.sent.at(-1); assert.equal(tx[0], 2, 'swap: relay + user sign');
    const msg = tx.subarray(129), ref = C.compileMessage(fk.address, C.swapIxs(u.address, fk.address, 'tUSDT', 50_000_000n), state.bh);
    assert.deepEqual(Buffer.from(msg), Buffer.from(ref.message)); assert.deepEqual([...ref.signerKeys], [fk.address, u.address]);
    assert.ok(verify(null, msg, spki(fk), tx.subarray(1, 65)) && verify(null, msg, spki(u), tx.subarray(65, 129)));
    // the same request again is idempotent (does not use budget); a different one counts
    const body = { action: 'swap', address: u.address, symbol: 'tUSDT', blockhash: state.bh, amount: '50000000' };
    assert.equal((await post(w, '/api/swap', body)).status, 200); assert.equal((await post(w, '/api/swap', body)).status, 200);
    // per-address daily VALK cap: 500 (used once; repeats didn't count) + 3×500 = 2000 ok, then over
    for (let i = 1; i <= 3; i++) assert.equal((await post(w, '/api/swap', { ...body, amount: String(50_000_000 - i) })).status, 200, 'swap ' + i);
    const over = await post(w, '/api/swap', { ...body, amount: '50000000'.replace('0', '1') }); assert.equal(over.status, 429);
    // oversize / junk rejected before signing
    assert.equal((await post(w, '/api/swap', { ...body, amount: '999999999999' })).status, 400);
    assert.equal((await post(w, '/api/swap', { ...body, symbol: 'tDOGE' })).status, 400);
    // pool empty / out of SOL are explicit errors on the client
    state.pool = 0n; assert.equal(await C.swapToValk(user(), 'tUSDT', '1000000').catch((e) => e.code), 'EMPTY');
    state.pool = 10n ** 15n; state.lamports = 1_000_000; assert.equal(await C.requestTestToken(user(), 'tETH').catch((e) => e.code), 'SPONSOR_OUT');
  } finally { globalThis.fetch = realFetch; }
});

test('swap worker: native SOL → VALK is co-signed atomically, claim is rejected, caps still apply', async () => {
  const { state, mk } = rig(), { w, C } = await mk(), u = user(), realFetch = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error('Worker не ходит в RPC'); };
  try {
    const info = await (await w.fetch(new Request('http://valk.local/api/swap'))).json();
    assert.equal(info.tokens.SOL.rate, '500'); assert.equal(info.tokens.SOL.decimals, 9);
    assert.equal((await post(w, '/api/swap', { action: 'claim', address: u.address, symbol: 'SOL', blockhash: BH })).status, 400);
    state.userLamports = 20_000_000;
    const s = await C.swapToValk(u, 'SOL', '10000000'); assert.equal(s.amount, 5_000_000_000n, '0.01 SOL → 5 VALK');
    const tx = state.sent.at(-1), msg = tx.subarray(129), ref = C.compileMessage(fk.address, C.swapIxs(u.address, fk.address, 'SOL', 10_000_000n), state.bh);
    assert.equal(tx[0], 2); assert.deepEqual(Buffer.from(msg), Buffer.from(ref.message));
    assert.ok(verify(null, msg, spki(fk), tx.subarray(1, 65)) && verify(null, msg, spki(u), tx.subarray(65, 129)));
    assert.equal(C.swapIxs(u.address, fk.address, 'SOL', 10_000_000n)[1].programId, '11111111111111111111111111111111');
    // not enough SOL
    assert.match(await C.swapToValk(u, 'SOL', '20000001').catch((e) => e.message), /enough SOL/);
    // same message is idempotent
    const body = { action: 'swap', address: u.address, symbol: 'SOL', blockhash: state.bh, amount: '10000000' };
    assert.equal((await post(w, '/api/swap', body)).status, 200);
    assert.equal((await post(w, '/api/swap', body)).status, 200);
  } finally { globalThis.fetch = realFetch; }
});

test('swap worker: global daily budgets and per-IP cap are enforced', async () => {
  const { mk } = rig(), { w } = await mk(), L = V.SWAP_CONFIG.limits;
  let last; for (let i = 0; i < L.ipOpsDay + 1; i++) last = await post(w, '/api/swap', { action: 'claim', address: user().address, symbol: 'tXRP', blockhash: BH });
  assert.equal(last.status, 429); assert.match((await last.json()).error, /your network/);
});

test('fee payer worker: co-signs only verified messages, VALK fee in the same tx, rate-limited and idempotent', async () => {
  const { state, mk } = rig(), { w, C } = await mk(), u = user(), to = other(), realFetch = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error('Worker не ходит в RPC'); };
  try {
    const info = await (await w.fetch(new Request('http://valk.local/api/feepay'))).json();
    assert.equal(info.address, fk.address); assert.equal(info.treasury, V.faucetValkAta(fk.address)); assert.equal(info.fee, String(F.valk));
    state.userTok.set(MINT, 50_000_000_000n); state.exists = true;
    const r = await C.sendValkFeeInValk(u, to, 1_000_000_000n); assert.equal(r.fee, F.valk);
    const tx = state.sent.at(-1), msg = tx.subarray(129);
    assert.equal(V.b58enc(tx.subarray(1, 65)), r.signature, 'returned id = first signature (fee payer)'); assert.equal(tx[0], 2); assert.ok(verify(null, msg, spki(fk), tx.subarray(1, 65)) && verify(null, msg, spki(u), tx.subarray(65, 129)));
    assert.equal(V.verifyFeePayerMessage(msg, fk.address).fee, F.valk, 'fee to the treasury is inside the signed transaction');
    state.exists = false; const r2 = await C.sendValkFeeInValk(u, other(), 1_000_000_000n); assert.equal(r2.fee, F.valkWithNewAccount);
    assert.match(await C.sendValkFeeInValk(u, to, 999_000_000_000n).catch((e) => e.message), /Not enough VALK/, 'client refuses when amount + fee exceeds the balance');
    // forged request straight to the API: drain attempt is rejected with 400 and nothing is signed
    const evil = msgOf([V.IX.transferChecked(V.faucetValkAta(fk.address), MINT, V.ataOf(u.address, MINT), fk.address, 10n ** 12n, 9)]);
    const bad = await post(w, '/api/feepay', { message: Buffer.from(evil).toString('base64') }); assert.equal(bad.status, 400); assert.match((await bad.json()).error, /rejected/);
    assert.equal((await post(w, '/api/feepay', { message: 5 })).status, 400);
    // same message twice = same signature, counted once; per-address cap
    const m = Buffer.from(msgOf(pay(u, to, 7n, true))).toString('base64'), a = await (await post(w, '/api/feepay', { message: m })).json(), b = await (await post(w, '/api/feepay', { message: m })).json();
    assert.equal(a.signature, b.signature);
    let status = 200; for (let i = 0; i < F.perAddressDay + 2 && status === 200; i++) status = (await post(w, '/api/feepay', { message: Buffer.from(msgOf(pay(u, to, BigInt(100 + i), true))).toString('base64') })).status;
    assert.equal(status, 429);
  } finally { globalThis.fetch = realFetch; }
});

test('vault routing: worker co-signs SOL → VALK with VALK delivered to the vault PDA token account; sponsored faucet → vault', async () => {
  const { state, mk } = rig(), { w, C } = await mk(), u = user(), realFetch = globalThis.fetch, vault = C.mainVaultOf(V.rnd(32)).address;
  globalThis.fetch = async () => { throw new Error('Worker не ходит в RPC'); };
  try {
    state.userLamports = 20_000_000;
    const s = await C.swapToValk(u, 'SOL', '10000000', vault); assert.equal(s.amount, 5_000_000_000n);
    const tx = state.sent.at(-1), msg = tx.subarray(129), ref = C.compileMessage(fk.address, C.swapIxs(u.address, fk.address, 'SOL', 10_000_000n, vault), state.bh);
    assert.deepEqual(Buffer.from(msg), Buffer.from(ref.message), 'worker signed exactly the vault-destination message');
    assert.ok(verify(null, msg, spki(fk), tx.subarray(1, 65)));
    assert.ok(msg.includes(Buffer.from(C.b58dec(C.ataOf(vault, MINT)))) && !msg.includes(Buffer.from(C.b58dec(C.ataOf(u.address, MINT)))));
    assert.equal((await post(w, '/api/swap', { action: 'swap', address: u.address, symbol: 'SOL', blockhash: state.bh, amount: '1000', dest: 'x' })).status, 400);
    const f = await post(w, '/api/faucet', { address: u.address, blockhash: state.bh, mode: 'sponsored', vault }); assert.equal(f.status, 200);
    const fj = await f.json(), fm = C.compileMessage(fk.address, C.sponsoredFaucetIxs(u.address, fk.address, BigInt(fj.amount), C.FAUCET_DRIP, vault), state.bh).message;
    assert.ok(verify(null, fm, spki(fk), Buffer.from(C.b58dec(fj.signature))), 'faucet signed the vault-destination message');
    assert.equal((await post(w, '/api/faucet', { address: u.address, blockhash: state.bh, mode: 'sponsored', vault: 'nope' })).status, 400);
  } finally { globalThis.fetch = realFetch; }
});
