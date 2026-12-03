// Гибридный постквантовый режим ValkNet v2-PQ: X25519 + ML-KEM-768 → HKDF-SHA256 → ChaCha20-Poly1305.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, createHmac, randomBytes } from 'node:crypto';
import { generateKeyPair, addressFromPublic, secretToRunes, encrypt, openPacket, PAD_BUCKET, _dh as dh } from '../src/crypto.js';
import {
  pqIdentity, pqAddressFromSecret, toPQPub, classicAddressOf, hybridEncapsulate, hybridDecapsulate, combineSharedSecrets,
  encryptPQ, encryptPQEx, openPacketPQ, decryptPQ, openAnyPacket, encryptAuto, tamperPacketPQ, isValidPQPacket, pqPacketToFrame,
  setMlkemBackend, getMlkemBackend, NATIVE_MLKEM, PQ_PACKET_MAGIC, PQ_COMBINER_LABEL, PQ_VERSION,
} from '../src/pq.js';
import { onionEncrypt, onionEncryptPQ, peelOnionLayer, tamperOnion, isValidOnion, onionToFrame, isPQOnion, PQ_ONION_MAGIC, PQ_STEP, MAX_LAYERS } from '../src/onion.js';
import { ValkLedger, buyVouchers } from '../src/token.js';
import { ALPHABET } from '../src/runes.js';
import * as M from '../src/mlkem768.js';

const [odin, heimdall, loki, freya, eve] = Array.from({ length: 5 }, () => generateKeyPair().privateKey);
const pq = (sk) => pqAddressFromSecret(sk);
const runes = (s) => [...s].length;
const backends = NATIVE_MLKEM ? ['native', 'js'] : ['js'];

test('PQ-личность: из valk-sk выводятся X25519 + ML-KEM-768 (детерминированно), адрес valk-pq:…', () => {
  const a = pqIdentity(odin), b = pqIdentity(secretToRunes(odin));
  assert.equal(a.pqAddress, b.pqAddress);
  assert.ok(a.pqAddress.startsWith('valk-pq:'));
  assert.equal(a.ek.length, 1184); assert.equal(a.mlkemSeed.length, 64);
  const p = toPQPub(a.pqAddress);
  assert.equal(p.x25519.length, 32); assert.equal(p.ek.length, 1184);
  assert.equal(classicAddressOf(a.pqAddress), a.address, 'классический адрес valk:… сохраняется');
  assert.equal(runes(a.pqAddress), 1962);
  // PQ-адрес с повреждённой руной ловит контрольная сумма
  const arr = [...a.pqAddress]; arr[100] = arr[100] === ALPHABET[0] ? ALPHABET[1] : ALPHABET[0];
  assert.throws(() => toPQPub(arr.join('')));
});

test('PQ-личность: нативный OpenSSL и чистый JS выводят ОДИН И ТОТ ЖЕ ML-KEM ключ', { skip: !NATIVE_MLKEM && 'нет нативного ml-kem-768' }, () => {
  const sk = randomBytes(32);
  setMlkemBackend('native'); const n = pqIdentity(sk).pqAddress;
  setMlkemBackend('js'); const j = pqIdentity(sk).pqAddress;
  setMlkemBackend('native');
  assert.equal(n, j);
});

test('гибридный KEM: формула комбинатора HKDF(ss_x ‖ ss_m, X_R ‖ SHA3-256(ek), label ‖ ct ‖ E)', () => {
  const id = pqIdentity(freya);
  const kem = hybridEncapsulate(id.pqAddress);
  assert.equal(kem.ephemeral.length, 32); assert.equal(kem.ciphertext.length, 1088); assert.equal(kem.sharedSecret.length, 32);
  assert.deepEqual(hybridDecapsulate(freya, kem.ephemeral, kem.ciphertext), kem.sharedSecret);
  // пересчёт вручную по спецификации POST_QUANTUM.md
  const ssX = dh(freya, kem.ephemeral);
  const ssM = Buffer.from(M.decapsulate(M.keygenFromSeed(new Uint8Array(id.mlkemSeed)).secretKey, new Uint8Array(kem.ciphertext)));
  const salt = Buffer.concat([id.x25519Public, createHash('sha3-256').update(id.ek).digest()]);
  const prk = createHmac('sha256', salt).update(Buffer.concat([ssX, ssM])).digest();
  const ss = createHmac('sha256', prk).update(Buffer.concat([Buffer.from(PQ_COMBINER_LABEL), kem.ciphertext, kem.ephemeral, Buffer.from([1])])).digest();
  assert.deepEqual(ss, kem.sharedSecret);
  assert.deepEqual(combineSharedSecrets(ssX, ssM, kem.ciphertext, kem.ephemeral, id.x25519Public, id.ek), ss);
  // обе половины важны: подмена ct (ML-KEM) или E (X25519) → другой секрет
  const badCt = Buffer.from(kem.ciphertext); badCt[10] ^= 1;
  assert.notDeepEqual(hybridDecapsulate(freya, kem.ephemeral, badCt), kem.sharedSecret);
  assert.notDeepEqual(hybridDecapsulate(freya, generateKeyPair().publicKey, kem.ciphertext), kem.sharedSecret);
  assert.notDeepEqual(hybridDecapsulate(eve, kem.ephemeral, kem.ciphertext), kem.sharedSecret);
});

for (const b of backends) {
  test(`PQ-пакет [${b}]: encryptPQ/decryptPQ round-trip, отправитель, размеры`, () => {
    setMlkemBackend(b);
    try {
      const text = 'Квантово-стойкий привет Фрейе ᚠᚱᛖᛃᚨ 🛡';
      const packet = encryptPQ(text, odin, pq(freya));
      assert.ok(packet.startsWith(PQ_PACKET_MAGIC));
      const frame = pqPacketToFrame(packet);
      assert.equal(frame[0], PQ_VERSION);
      assert.equal(frame.length, 1 + 32 + 1088 + 16 + 32 + 16 + PAD_BUCKET, 'кадр 1697 байт для сообщения до 492 байт');
      assert.equal(runes(packet), 2729);
      const r = openPacketPQ(packet, freya);
      assert.equal(r.plaintext, text); assert.equal(r.suite, 'pq');
      assert.equal(r.sender, addressFromPublic(pqIdentity(odin).x25519Public));
      assert.equal(decryptPQ(packet, freya, pq(odin)), text);
      assert.equal(decryptPQ(packet, secretToRunes(freya), pqIdentity(odin).address), text);
      assert.throws(() => decryptPQ(packet, freya, pq(eve)), /не совпал/);
      assert.throws(() => openPacketPQ(packet, eve), /аутентификация/);
    } finally { setMlkemBackend(NATIVE_MLKEM ? 'native' : 'js'); }
  });
}

test('PQ-пакет: кросс-бэкенд — зашифровано через OpenSSL, открыто чистым JS (и наоборот)', { skip: !NATIVE_MLKEM && 'нет нативного ml-kem-768' }, () => {
  setMlkemBackend('native'); const p1 = encryptPQ('native → js', odin, pq(freya));
  setMlkemBackend('js'); assert.equal(openPacketPQ(p1, freya).plaintext, 'native → js');
  const p2 = encryptPQ('js → native', odin, pq(freya));
  setMlkemBackend('native'); assert.equal(openPacketPQ(p2, freya).plaintext, 'js → native');
  assert.equal(getMlkemBackend(), 'native');
});

test('PQ-пакет: подмена любого байта (заголовок, E, шифртекст ML-KEM, AEAD) отвергается', () => {
  const packet = encryptPQ('целостность', odin, pq(freya));
  for (const i of [0, 5, 40, 600, 1100, 1120, 1121, 1200, 1690]) {
    const bad = tamperPacketPQ(packet, i);
    assert.ok(isValidPQPacket(bad) || i === 0, 'чексумма пересчитана');
    assert.throws(() => openPacketPQ(bad, freya), undefined, `байт ${i}`);
  }
  const arr = [...packet]; arr[60] = arr[60] === ALPHABET[0] ? ALPHABET[1] : ALPHABET[0];
  assert.throws(() => openPacketPQ(arr.join(''), freya), /контрольн/i);
});

test('PQ-пакет: padding скрывает длину; совместимость v1 сохранена; openAnyPacket различает режимы', () => {
  assert.equal(runes(encryptPQ('да', odin, pq(freya))), runes(encryptPQ('Ж'.repeat(200), odin, pq(freya))));
  assert.equal(pqPacketToFrame(encryptPQEx('x', odin, pq(freya), { buckets: 4 }).packet).length, 1121 + 32 + 32 + 4 * PAD_BUCKET);
  const v1 = encrypt('классика', odin, addressFromPublic(pqIdentity(freya).x25519Public));
  assert.equal(openPacket(v1, freya).plaintext, 'классика');
  assert.equal(openAnyPacket(v1, freya).suite, 'classic');
  const v2 = encryptAuto('по умолчанию PQ', odin, pq(freya));
  assert.equal(openAnyPacket(v2, freya).suite, 'pq');
  assert.equal(openAnyPacket(v2, freya).plaintext, 'по умолчанию PQ');
  assert.equal(openAnyPacket(encryptAuto('классика', odin, pq(freya), { mode: 'classic' }), freya).suite, 'classic');
  // v1-декодер не принимает PQ-пакет за свой
  assert.throws(() => openPacket(v2, freya));
});

test('PQ-лук: Odin → Heimdall → Loki → Freya, X25519 + ML-KEM-768 на каждом слое, размер постоянен', () => {
  const text = 'Постквантовое послание Фрейе';
  const { onion, firstHop, size, suite } = onionEncrypt(text, odin, pq(freya), [pq(heimdall), pq(loki)]);
  assert.equal(suite, 'pq'); assert.ok(isPQOnion(onion)); assert.ok(onion.startsWith(PQ_ONION_MAGIC));
  assert.equal(firstHop, pqIdentity(heimdall).address);
  assert.equal(PQ_STEP, 32 + 1088 + 16 + 1 + 32 + 2 + 320);
  assert.equal(size, MAX_LAYERS * PQ_STEP + 1697); assert.equal(size, 7661);
  const h = peelOnionLayer(onion, heimdall);
  assert.equal(h.type, 'forward'); assert.equal(h.suite, 'pq'); assert.equal(h.next, pqIdentity(loki).address);
  const l = peelOnionLayer(h.onion, loki);
  assert.equal(l.next, pqIdentity(freya).address);
  const f = peelOnionLayer(l.onion, freya);
  assert.equal(f.type, 'deliver');
  assert.equal(openAnyPacket(f.frame, freya).plaintext, text);
  assert.equal(runes(onion), runes(h.onion)); assert.equal(runes(h.onion), runes(l.onion));
  // размеры при 0/1/2/3 ретрансляторах и разной длине текста одинаковы
  const sizes = new Set();
  for (const t of ['abc', 'Ж'.repeat(200)])
    for (const rel of [[], [pq(loki)], [pq(heimdall), pq(loki)], [pq(eve), pq(heimdall), pq(loki)]])
      sizes.add(runes(onionEncryptPQ(t, odin, pq(freya), rel).onion));
  assert.equal(sizes.size, 1);
  // слепота: чужой узел не снимает слой; ретранслятор не видит текст
  assert.throws(() => peelOnionLayer(onion, loki), /не открылся/);
  assert.throws(() => peelOnionLayer(onion, freya), /не открылся/);
  assert.ok(!Buffer.concat([onionToFrame(onion), h.inner]).includes(Buffer.from(text)));
  assert.throws(() => onionEncryptPQ('x', odin, pq(freya), [heimdall]), /PQ-адресом/);
});

test('PQ-лук: подмена в пути (включая шифртекст ML-KEM) → отказ → слэшинг ретранслятора в VALK', () => {
  const L = new ValkLedger({ bits: 1024 });
  const A = (sk) => pqIdentity(sk).address;
  L.open(A(odin), { name: 'Odin', balance: 5 });
  L.open(A(heimdall), { name: 'Heimdall', stake: 50 });
  L.open(A(loki), { name: 'Loki', stake: 50 });
  const receipt = randomBytes(16);
  const vouchers = buyVouchers(L, A(odin), 2, receipt);
  const { onion } = onionEncryptPQ('оплачено VALK', odin, pq(freya), [pq(heimdall), pq(loki)], { vouchers, receipt });
  const h = peelOnionLayer(onion, heimdall); assert.ok(L.claim(h.voucher, A(heimdall)));
  const l = peelOnionLayer(h.onion, loki); assert.ok(L.claim(l.voucher, A(loki)));
  // злой Loki портит байт: E, шифртекст ML-KEM, AEAD — пересчитав контрольную сумму
  // слой Фрейи = 4679 байт; дальше — случайный хвост (не аутентифицируется)
  for (const idx of [3, 40, 700, 1119, 1500, 4600]) {
    const bad = tamperOnion(l.onion, idx);
    assert.ok(isValidOnion(bad) && isPQOnion(bad));
    assert.throws(() => peelOnionLayer(bad, freya), /не открылся/, `байт ${idx}`);
  }
  assert.equal(L.reportTamper(A(freya), A(loki), 'PQ AEAD'), 10);
  assert.equal(L.acct(A(loki)).stake, 40); assert.equal(L.acct(A(loki)).slashed, 10);
  assert.equal(L.acct(A(heimdall)).stake, 50);
  // честная доставка той же цепочки — ретрансляторам платят
  const f = peelOnionLayer(l.onion, freya);
  const r = openAnyPacket(f.frame, freya);
  assert.equal(r.plaintext, 'оплачено VALK');
  assert.deepEqual(L.confirmDelivery(r.receipt).sort(), ['Heimdall', 'Loki']);
});
