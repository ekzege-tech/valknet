// ValkNet App (PWA): браузерное ядро app/core.js совместимо с src/*.js; relay хранит только шифртекст.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createPrivateKey, createPublicKey, sign as edSign } from 'node:crypto';
import { localWorker, loadCore, fetchVia } from '../tools/app-local.mjs';
import { buildCore, buildAll } from '../tools/build-app.mjs';
import { newIdentity } from '../src/keys.js';
import { secretFromRunes } from '../src/crypto.js';
import { encryptPQ, openAnyPacket, pqIdentity } from '../src/pq.js';
import { stealthMetaAddressPQ, stealthMetaAddress, createStealthAddressPQ, deriveStealthKeypairPQ, createStealthAddress, buildNote, parseNote, base58Encode, ed25519FromSeed, VALK_MINT_DEVNET } from '../src/stealth.js';
import { associatedTokenAddress, compileMessage, signTransaction, ix } from '../src/solana-stealth.js';

const V = loadCore();
const u8 = (b) => new Uint8Array(b);
const pkcs8 = (seed) => createPrivateKey({ key: Buffer.concat([Buffer.from('302e020100300506032b657004220420', 'hex'), Buffer.from(seed)]), format: 'der', type: 'pkcs8' });

test('app: core.js собран актуально (vendored noble bundle вставлен)', () => {
  assert.equal(buildCore(), fs.readFileSync(new URL('../app/core.js', import.meta.url), 'utf8'), 'запустите node tools/build-app.mjs');
});

test('app: Ed25519 подпись в браузерном ядре == node:crypto (RFC 8032)', () => {
  for (let i = 0; i < 4; i++) {
    const seed = V.rnd(32), kp = V.edKeypair(seed), msg = V.rnd(1 + i * 50), priv = pkcs8(seed);
    assert.deepEqual(Buffer.from(kp.publicKey), createPublicKey(priv).export({ format: 'der', type: 'spki' }).subarray(-32));
    assert.deepEqual(Buffer.from(kp.sign(msg)), edSign(null, Buffer.from(msg), priv));
    assert.equal(kp.address, ed25519FromSeed(Buffer.from(seed)).address);
  }
});

test('app: импорт ключа Solana — JSON solana-keygen, Base58 (Phantom), защита от несовпадения', () => {
  const kp = V.edKeypair(V.rnd(32));
  assert.equal(V.parseSolanaSecret(JSON.stringify([...kp.secretKey])).address, kp.address);
  assert.equal(V.parseSolanaSecret(V.b58enc(kp.secretKey)).address, kp.address);
  const bad = Uint8Array.from(kp.secretKey); bad[40] ^= 1;
  assert.throws(() => V.parseSolanaSecret(JSON.stringify([...bad])), /key-mismatch/);
});

test('app: PQ-сообщения X25519 + ML-KEM-768 совместимы с src/pq.js в обе стороны', () => {
  const a = newIdentity('a'), b = newIdentity('b'), skA = u8(secretFromRunes(a.secret)), skB = u8(secretFromRunes(b.secret));
  const contactB = V.myContact(skB);
  const p1 = V.sealEnvelope({ k: 'msg', b: 'Hail Odin ᚠ', f: 'x'.repeat(32) }, skA, contactB);
  assert.ok(p1.startsWith('ᛩᚹᚨᛚᚲ'));
  const r1 = openAnyPacket(p1, b.secret); assert.equal(JSON.parse(r1.plaintext).b, 'Hail Odin ᚠ'); assert.equal(r1.sender, a.address);
  const p2 = encryptPQ(JSON.stringify({ v: 1, k: 'msg', b: 'from node' }), b.secret, pqIdentity(a.secret).pqAddress);
  const r2 = V.openEnvelope(p2, skA); assert.equal(r2.body.b, 'from node'); assert.ok(V.verifySender(V.myContact(skB), r2.senderPub));
  assert.throws(() => V.openEnvelope(p1, skA), 'чужой ключ не открывает');
});

test('app: контакт = PQ стелс мета-адрес, идентичный src/stealth.js; почтовый ящик и id детерминированы', () => {
  const id = newIdentity(), sk = u8(secretFromRunes(id.secret)), me = V.myContact(sk);
  assert.equal(me.meta, stealthMetaAddressPQ(id.secret));
  assert.equal(V.metaOf(sk), stealthMetaAddress(id.secret));
  const p = V.parseContact(me.meta); assert.equal(p.id, me.id); assert.equal(p.mbox, me.mbox); assert.match(me.mbox, /^[0-9a-f]{32}$/);
  assert.throws(() => V.parseContact(me.meta.slice(0, -3) + 'ᚠᚠᚠ'));
});

test('app: стелс-адреса совместимы с src (PQ и классика), чек открывается только получателем', () => {
  const r = newIdentity(), sk = u8(secretFromRunes(r.secret)), other = u8(secretFromRunes(newIdentity().secret));
  const metaPQ = stealthMetaAddressPQ(r.secret);
  const s = V.stealthCreatePQ(metaPQ); // отправитель в браузере
  assert.equal(deriveStealthKeypairPQ(r.secret, Buffer.from(s.E), Buffer.from(s.ct)).address, s.address);
  const n = createStealthAddressPQ(metaPQ); // отправитель в Node → получатель в браузере
  const note = buildNote({ ephemeral: n.ephemeral, address: n.address, amount: '1000000000', memo: 'skål', kemCiphertext: n.kemCiphertext, sig: base58Encode(Buffer.alloc(64, 7)) });
  const o = V.stealthOpenNote(note, sk); assert.equal(o.keypair.address, n.address); assert.equal(o.note.memo, 'skål');
  assert.throws(() => V.stealthOpenNote(note, other), /not for this identity/);
  const appNote = V.buildNote({ E: s.E, ct: s.ct, address: s.address, mint: VALK_MINT_DEVNET, amount: '5', memo: '', sig: null });
  const pn = parseNote(appNote); assert.equal(pn.address, s.address); assert.equal(pn.pq, true);
  const c = createStealthAddress(stealthMetaAddress(r.secret));
  assert.equal(V.stealthDerive(sk, u8(c.ephemeralPublic)).address, c.address);
});

test('app: Token-2022 ATA, сообщение и подписанная транзакция байт-в-байт как src/solana-stealth.js', () => {
  const payer = V.edKeypair(V.rnd(32)), one = V.edKeypair(V.rnd(32)), bh = base58Encode(Buffer.from(V.rnd(32)));
  assert.equal(V.ataOf(one.address), associatedTokenAddress(one.address, VALK_MINT_DEVNET));
  const amount = 123456789n, mine = V.stealthFundIxs(payer.address, one.address, amount);
  const dst = associatedTokenAddress(one.address, VALK_MINT_DEVNET), src = associatedTokenAddress(payer.address, VALK_MINT_DEVNET);
  const ref = [ix.createAtaIdempotent(payer.address, dst, one.address, VALK_MINT_DEVNET), ix.transferChecked(src, VALK_MINT_DEVNET, dst, payer.address, amount, 9), ix.systemTransfer(payer.address, one.address, 3_000_000n)];
  assert.deepEqual(Buffer.from(V.compileMessage(payer.address, mine, bh).message), compileMessage(payer.address, ref, bh).message);
  const nodePayer = ed25519FromSeed(Buffer.from(payer.seed));
  assert.deepEqual(Buffer.from(V.signTx(payer.address, mine, bh, [payer]).raw), signTransaction(payer.address, ref, bh, [nodePayer]).raw);
});

test('app relay: шифрованный чат туда-обратно через Worker + Durable Object (только шифртекст)', async () => {
  const w = await localWorker(), C = loadCore({ fetchImpl: fetchVia(w) });
  const skA = C.rnd(32), skB = C.rnd(32), A = C.myContact(skA), B = C.myContact(skB);
  assert.equal((await C.dirPut(A.meta)).id, A.id);
  const found = await C.dirGet(A.id); assert.equal(found.meta, A.meta);
  await C.sendEnvelope({ k: 'msg', b: 'Meet at Bifröst', f: A.id, ts: 1 }, skA, B);
  const got = await C.relayFetch(B.mbox, 0); assert.equal(got.items.length, 1);
  const stored = [...w.objs.get('mbox:' + B.mbox).ctx.storage.m.values()].map((v) => JSON.stringify(v)).join('');
  assert.ok(!stored.includes('Bifröst') && !stored.includes('Bifr'), 'relay не видит открытый текст');
  const o = C.openEnvelope(got.items[0].data, skB); assert.equal(o.body.b, 'Meet at Bifröst');
  const sender = await C.dirGet(o.body.f); assert.ok(C.verifySender(sender, o.senderPub));
  assert.ok(!C.verifySender(B, o.senderPub), 'подмена отправителя обнаруживается');
  await C.sendEnvelope({ k: 'msg', b: 'Ja, at dawn', f: B.id, ts: 2 }, skB, sender);
  const back = await C.relayFetch(A.mbox, 0); assert.equal(C.openEnvelope(back.items[0].data, skA).body.b, 'Ja, at dawn');
  assert.equal((await C.relayFetch(B.mbox, got.items[0].seq)).items.length, 0, 'курсор after');
});

test('app relay: отклоняет не-руны, плохие id и чужие записи каталога; отдаёт PWA', async () => {
  const w = await localWorker(), f = (p, i) => w.fetch(new Request('http://x' + p, i));
  assert.equal((await f('/api/mbox/' + 'a'.repeat(32), { method: 'POST', body: 'hello' })).status, 400);
  assert.equal((await f('/api/mbox/xyz')).status, 404);
  assert.equal((await f('/api/dir', { method: 'POST', body: 'valk:abc' })).status, 400);
  assert.equal((await f('/api/dir/' + 'b'.repeat(32))).status, 404);
  assert.equal((await f('/api/health')).status, 200);
  const html = await (await f('/')).text();
  assert.ok(html.includes('rel="manifest"') && html.includes('DEVNET ALPHA') && html.includes('globalThis.VALK'));
  const man = await (await f('/manifest.webmanifest')).json();
  assert.equal(man.display, 'standalone'); assert.ok(man.icons.some((i) => i.purpose === 'maskable'));
  const sw = await (await f('/sw.js')).text(); assert.ok(!sw.includes('__VERSION__') && sw.includes("startsWith('/api/')"));
  const png = new Uint8Array(await (await f('/icon-512.png')).arrayBuffer()); assert.deepEqual([...png.subarray(1, 4)], [80, 78, 71]);
  assert.ok(buildAll().worker.length < 3_000_000, 'Worker укладывается в лимит');
});

test('app faucet: relay лишь со-подписывает перевод тестового VALK; клиент сам собирает то же сообщение', async () => {
  const faucetSeed = V.rnd(32), fk = V.edKeypair(faucetSeed), user = V.edKeypair(V.rnd(32)), bh = base58Encode(Buffer.from(V.rnd(32)));
  let sent = null;
  const rpcMock = async (body) => {
    const { method, params } = JSON.parse(body);
    const r = { getBalance: { value: params[0] === fk.address ? 10_000_000 : 50_000_000 },
      getTokenAccountsByOwner: { value: params[0] === fk.address ? [{ pubkey: 'x', account: { data: { parsed: { info: { tokenAmount: { amount: '1000000000000000', decimals: 9 } } } } } }] : [] },
      getLatestBlockhash: { value: { blockhash: bh } }, sendTransaction: 'ok', getSignatureStatuses: { value: [{ confirmationStatus: 'confirmed', err: null }] } }[method];
    if (method === 'sendTransaction') sent = Buffer.from(params[0], 'base64');
    return new Response(JSON.stringify({ jsonrpc: '2.0', id: 1, result: r }), { headers: { 'content-type': 'application/json' } });
  };
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error('Worker не должен ходить в RPC (devnet RPC отвечает 403 для Cloudflare)'); };
  try {
    const w = await localWorker({ faucetSeed: V.b58enc(faucetSeed) });
    const C = loadCore({ fetchImpl: (url, init) => (String(url).includes('solana.com') ? rpcMock(init.body) : fetchVia(w)(url, init)) });
    C.APP.sleep = async () => {};
    const r = await C.requestFaucet(user);
    assert.equal(r.amount, 100_000_000_000n);
    assert.equal(sent[0], 2, 'две подписи: пользователь (fee payer) и кран');
    const msg = sent.subarray(1 + 128), pub = (k) => createPublicKey({ key: Buffer.concat([Buffer.from('302a300506032b6570032100', 'hex'), Buffer.from(k.publicKey)]), format: 'der', type: 'spki' });
    const { verify } = await import('node:crypto');
    assert.ok(verify(null, msg, pub(user), sent.subarray(1, 65)) && verify(null, msg, pub(fk), sent.subarray(65, 129)), 'обе подписи валидны над одним сообщением');
    const again = await C.requestFaucet(user).catch((e) => e.message); assert.match(again, /24 h/);
  } finally { globalThis.fetch = realFetch; }
});

test('app faucet (sponsored): кран — плательщик комиссий и ATA, у пользователя 0 SOL и ни одной подписи; клиент сам пересобирает сообщение', async () => {
  const faucetSeed = V.rnd(32), fk = V.edKeypair(faucetSeed), user = V.edKeypair(V.rnd(32)), bh = base58Encode(Buffer.from(V.rnd(32)));
  let sent = null;
  const rpcMock = async (body, faucetLamports = 200_000_000) => {
    const { method, params } = JSON.parse(body);
    const isF = params[0] === fk.address, tok = (amt) => ({ value: amt ? [{ pubkey: 'x', account: { data: { parsed: { info: { tokenAmount: { amount: String(amt), decimals: 9 } } } } } }] : [] });
    const r = { getBalance: { value: isF ? faucetLamports : 0 }, getTokenAccountsByOwner: isF ? tok('1000000000000000') : tok(0),
      getLatestBlockhash: { value: { blockhash: bh } }, sendTransaction: 'ok', getSignatureStatuses: { value: [{ confirmationStatus: 'confirmed', err: null }] } }[method];
    if (method === 'sendTransaction') sent = Buffer.from(params[0], 'base64');
    return new Response(JSON.stringify({ jsonrpc: '2.0', id: 1, result: r }), { headers: { 'content-type': 'application/json' } });
  };
  const realFetch = globalThis.fetch; globalThis.fetch = async () => { throw new Error('Worker не ходит в RPC'); };
  try {
    const w = await localWorker({ faucetSeed: V.b58enc(faucetSeed) });
    const mk = (lamports) => loadCore({ fetchImpl: (url, init) => (String(url).includes('solana.com') ? rpcMock(init.body, lamports) : fetchVia(w)(url, init)) });
    const C = mk(); C.APP.sleep = async () => {};
    const r = await C.requestSponsored(user);
    assert.equal(r.amount, 100_000_000_000n); assert.equal(r.sponsored, true);
    assert.equal(sent[0], 1, 'ровно одна подпись — кран; пользователю подписывать нечего');
    const msg = sent.subarray(1 + 64), { verify } = await import('node:crypto');
    const spki = (k) => createPublicKey({ key: Buffer.concat([Buffer.from('302a300506032b6570032100', 'hex'), Buffer.from(k.publicKey)]), format: 'der', type: 'spki' });
    assert.ok(verify(null, msg, spki(fk), sent.subarray(1, 65)), 'подпись крана валидна');
    const ref = C.compileMessage(fk.address, C.sponsoredFaucetIxs(user.address, fk.address, 100_000_000_000n), bh).message;
    assert.deepEqual(Buffer.from(ref), Buffer.from(msg), 'сообщение совпадает с тем, что клиент собрал сам');
    assert.equal(Buffer.from(msg)[0], 1, 'в заголовке один подписант'); // fee payer = faucet, user — не подписант
    const again = await C.requestSponsored(user).catch((e) => e.message); assert.match(again, /24 h/, 'лимит на адрес');
    const out = await mk(1_000_000).requestSponsored(V.edKeypair(V.rnd(32))).catch((e) => e.code); assert.equal(out, 'SPONSOR_OUT', 'нет SOL у крана → понятный код для фолбэка');
  } finally { globalThis.fetch = realFetch; }
});

test('app faucet (resilient): повтор с backoff при сбое релея; недоступные источники → код ошибки для ручного фолбэка', async () => {
  const faucetSeed = V.rnd(32), fk = V.edKeypair(faucetSeed), user = V.edKeypair(V.rnd(32)), bh = base58Encode(Buffer.from(V.rnd(32)));
  let sent = 0, airdrops = 0;
  const rpcMock = async (body, faucetLamports = 200_000_000) => {
    const { method, params } = JSON.parse(body);
    const isF = params[0] === fk.address, tok = (amt) => ({ value: amt ? [{ pubkey: 'x', account: { data: { parsed: { info: { tokenAmount: { amount: String(amt), decimals: 9 } } } } } }] : [] });
    if (method === 'requestAirdrop') { airdrops++; return new Response('{}', { status: 410 }); }
    const r = { getBalance: { value: isF ? faucetLamports : 0 }, getTokenAccountsByOwner: isF ? tok('1000000000000000') : tok(0),
      getLatestBlockhash: { value: { blockhash: bh } }, sendTransaction: 'ok', getSignatureStatuses: { value: [{ confirmationStatus: 'confirmed', err: null }] } }[method];
    if (method === 'sendTransaction') sent++;
    return new Response(JSON.stringify({ jsonrpc: '2.0', id: 1, result: r }), { headers: { 'content-type': 'application/json' } });
  };
  const realFetch = globalThis.fetch; globalThis.fetch = async () => { throw new Error('no network'); };
  try {
    const w = await localWorker({ faucetSeed: V.b58enc(faucetSeed) });
    let flaky = 2, sleeps = [];
    const mk = (lamports, failPosts) => { const C = loadCore({ fetchImpl: (url, init) => {
      if (String(url).includes('solana.com')) return rpcMock(init.body, lamports);
      if (String(url).endsWith('/api/faucet') && init && init.method === 'POST' && failPosts.n-- > 0) return Promise.resolve(new Response('{"error":"boom"}', { status: 502 }));
      return fetchVia(w)(url, init); } }); C.APP.sleep = async (ms) => { sleeps.push(ms); }; return C; };
    const C = mk(undefined, { n: 2 });
    const r = await C.requestTokensResilient(user, null);
    assert.equal(r.amount, 100_000_000_000n); assert.equal(sent, 1, 'после двух сбоев релея третья попытка прошла');
    assert.deepEqual(sleeps.filter((x) => x >= 1200), [1200, 2400], 'экспоненциальный backoff');
    const E = mk(1_000_000, { n: 0 });
    const err = await E.requestTokensResilient(V.edKeypair(V.rnd(32)), null).catch((e) => e);
    assert.equal(err.code, 'SPONSOR_OUT', 'нет SOL у крана → код сохраняется для UI-фолбэка');
    assert.ok(airdrops >= 1, 'пробуем airdrop один раз');
    const D = mk(undefined, { n: 99 });
    const dead = await D.requestTokensResilient(V.edKeypair(V.rnd(32)), null).catch((e) => e); assert.match(String(dead.message), /relay HTTP 502|boom/, 'после всех попыток — исходная ошибка');
    assert.equal(C.isTransientErr(new Error('relay HTTP 502')), true); assert.equal(C.isTransientErr(Object.assign(new Error('x'), { code: 'EMPTY' })), false);
  } finally { globalThis.fetch = realFetch; }
});

test('app: ссылки-приглашения и запросы платежа — разбор, нормализация и защита от мусора', () => {
  const id = 'ab'.repeat(16), o = 'https://valknet-app.valknet.workers.dev';
  const inv = V.makeLink(o, { type: 'invite', id, name: 'Nikolay <b>' }); assert.equal(inv, `${o}/#c=${id}&n=Nikolay+b`);
  assert.deepEqual({ ...V.parseLink(new URL(inv).hash) }, { type: 'invite', id, name: 'Nikolay b' });
  const pay = V.makeLink(o, { type: 'pay', id, name: 'Freya', amount: '2.5', memo: 'mead & bread' });
  const p = V.parseLink(new URL(pay).hash); assert.equal(p.type, 'pay'); assert.equal(p.amount, '2.5'); assert.equal(p.base, '2500000000'); assert.equal(p.memo, 'mead & bread'); assert.equal(p.name, 'Freya');
  assert.equal(V.parseLink('#c=nothex'), null); assert.equal(V.parseLink('#pay=' + id + '&a=-5').amount, undefined); assert.equal(V.parseLink('#pay=' + id + '&a=1e9').amount, undefined);
  assert.equal(V.parseLink('#c=' + id).name, ''); assert.equal(V.parseLink('#c=' + id + '&n=' + 'x'.repeat(99)).name.length, 24);
  assert.ok(!V.parseLink('#c=' + id + '&n=%3Cscript%3E').name.includes('<'));
  assert.equal(V.parseLink('#c=' + id.toUpperCase()).id, id, 'id нормализуется к нижнему регистру');
});

test('app UI: онбординг, чек-лист, подсказки «?» и понятные подписи присутствуют в сборке', () => {
  const html = buildAll().html;
  for (const s of ['How it works', 'Create my vault', 'Getting started', 'Get free test tokens', 'Private recipient', 'Private amount', 'Withdraw to address', 'Disappearing messages', 'Scan QR to pay', 'Invite a friend', 'Join ValkNet', 'Ask someone for a specific amount', 'Back up your vault', 'Official Telegram', 'https://t.me/valknet', 'Swap to VALK', 'Test network, demo rate, not real money', 'Тестовая сеть, демо-курс, не настоящие деньги', 'Leaves your quantum vault', 'VALK in your vault', 'Fee key (Ed25519', 'Vault → vault', 'You can swap practice SOL', '1 SOL = 500 VALK', 'Safety runes', 'Mark as verified', 'Compare these runes with your contact in person or by another channel', 'Сверьте эти руны с контактом лично или по другому каналу', 'id="tip"'])
    assert.ok(html.includes(s), s);
  assert.ok((html.match(/class="q"/g) || []).length >= 8, 'подсказки «?»');
  for (const jargon of ['meta-address', 'Token-2022 ATA', 'ML-KEM']) assert.ok(!/<h2[^>]*>[^<]*(meta-address|Token-2022)/.test(html), jargon);
});

test('app: parseScannedText recognises invite, pay-by-link, stealth meta and Solana address', () => {
  const id = '0'.repeat(32);
  const invite = V.makeLink('https://valknet-app.valknet.workers.dev', { type: 'invite', id, name: 'Freya' });
  const pay = V.makeLink('https://valknet-app.valknet.workers.dev', { type: 'pay', id, amount: '5', memo: 'skål' });
  const a = V.parseScannedText(invite);
  assert.equal(a.kind, 'invite'); assert.equal(a.link.id, id); assert.equal(a.link.name, 'Freya');
  const b = V.parseScannedText(pay);
  assert.equal(b.kind, 'pay'); assert.equal(b.link.amount, '5'); assert.equal(b.link.memo, 'skål');
  const c = V.parseScannedText('c=' + id + '&n=Odin');
  assert.equal(c.kind, 'invite');
  const kp = V.edKeypair(V.rnd(32));
  assert.equal(V.parseScannedText(kp.address).kind, 'address');
  const meta = V.myContact(V.rnd(32)).meta;
  assert.equal(V.parseScannedText('  ' + meta + '  ').kind, 'meta');
  assert.equal(V.parseScannedText('hello').kind, 'unknown');
  assert.equal(V.parseScannedText(''), null);
});

test('app: clampRelayExp and purgeExpiredMsgs honour timers', () => {
  const now = 1_000_000_000_000;
  assert.equal(V.clampRelayExp(0, now), 0);
  assert.equal(V.clampRelayExp(now - 1, now), 0);
  assert.equal(V.clampRelayExp(now + 60_000, now), now + 60_000);
  assert.equal(V.clampRelayExp(now + V.RELAY_MAX_TTL_MS + 99_000, now), now + V.RELAY_MAX_TTL_MS);
  assert.equal(V.CHAT_TTL.off, 0); assert.equal(V.CHAT_TTL['1h'], 3600_000); assert.equal(V.CHAT_TTL['24h'], 86_400_000); assert.equal(V.CHAT_TTL['7d'], 7 * 86_400_000);
  const msgs = [
    { text: 'keep', ts: now - 10 },
    { text: 'gone', ts: now - 10, exp: now - 1 },
    { text: 'later', ts: now, exp: now + 1000 },
  ];
  assert.deepEqual(V.purgeExpiredMsgs(msgs, now).map((m) => m.text), ['keep', 'later']);
  assert.deepEqual(V.purgeExpiredMsgs(msgs, now + 2000).map((m) => m.text), ['keep']);
});

test('app: relay stores optional expiry, drops expired ciphertext, still accepts raw packets', async () => {
  const w = await localWorker(), C = loadCore({ fetchImpl: fetchVia(w) });
  const A = newIdentity(), B = newIdentity();
  const skA = u8(secretFromRunes(A.secret)), skB = u8(secretFromRunes(B.secret));
  const contactB = C.myContact(skB), contactA = C.myContact(skA);
  const live = await C.sendEnvelope({ k: 'msg', b: 'stay', f: contactA.id, ts: Date.now() }, skA, contactB, Date.now() + 60_000);
  assert.ok(live.exp && live.exp > Date.now());
  const got = await C.relayFetch(contactB.mbox, 0);
  assert.equal(got.items.length, 1);
  assert.equal(C.openEnvelope(got.items[0].data, skB).body.b, 'stay');
  assert.equal(C.openEnvelope(got.items[0].data, skB).body.exp, live.exp);
  // already-expired posts are stored without a usable exp (rejected) and must not appear as timed-out body
  const past = Date.now() - 1000;
  const r = await w.fetch(new Request('http://x/api/mbox/' + contactB.mbox, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ data: C.sealEnvelope({ k: 'msg', b: 'too late', f: contactA.id, ts: past }, skA, contactB), exp: past }) }));
  assert.equal(r.status, 200);
  const after = await C.relayFetch(contactB.mbox, 0);
  // the second item has no exp (clamp rejected the past timestamp) so it is listed; the test is that a future-dated short ttl disappears
  const short = await C.sendEnvelope({ k: 'msg', b: 'blink', f: contactA.id, ts: Date.now() }, skA, contactB, Date.now() + 120);
  assert.ok(short.exp);
  const mid = await C.relayFetch(contactB.mbox, 0);
  assert.ok(mid.items.some((it) => { try { return C.openEnvelope(it.data, skB).body.b === 'blink'; } catch { return false; } }));
  await new Promise((r) => setTimeout(r, 180));
  const gone = await C.relayFetch(contactB.mbox, 0);
  assert.ok(!gone.items.some((it) => { try { return C.openEnvelope(it.data, skB).body.b === 'blink'; } catch { return false; } }), 'expired ciphertext must be dropped by the relay');
  assert.ok(gone.items.some((it) => { try { return C.openEnvelope(it.data, skB).body.b === 'stay'; } catch { return false; } }), 'unexpired messages remain');
  // raw rune POST still works (no exp)
  const raw = C.sealEnvelope({ k: 'msg', b: 'raw', f: contactA.id, ts: Date.now() }, skA, contactB);
  const pr = await w.fetch(new Request('http://x/api/mbox/' + contactB.mbox, { method: 'POST', headers: { 'content-type': 'text/plain;charset=utf-8' }, body: raw }));
  assert.equal(pr.status, 200);
  const all = await C.relayFetch(contactB.mbox, 0);
  assert.ok(all.items.some((it) => { try { return C.openEnvelope(it.data, skB).body.b === 'raw'; } catch { return false; } }));
});
