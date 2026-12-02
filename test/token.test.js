import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { ValkLedger, buyVouchers, decodeVoucher, encodeVoucher } from '../src/token.js';

const setup = () => {
  const L = new ValkLedger({ bits: 1024 });
  L.open('odin', { name: 'Odin', balance: 5 });
  L.open('heim', { name: 'Heimdall', stake: 50 });
  L.open('loki', { name: 'Loki', stake: 50 });
  return L;
};

test('VALK: честная доставка → каждый ретранслятор получает 1 VALK', () => {
  const L = setup(); const receipt = randomBytes(16);
  const [v1, v2] = buyVouchers(L, 'odin', 2, receipt);
  assert.equal(L.acct('odin').balance, 3);
  assert.ok(L.claim(v1, 'heim')); assert.ok(L.claim(v2, 'loki'));
  assert.equal(L.acct('loki').balance, 0, 'до подтверждения доставки — в ожидании');
  assert.deepEqual(L.confirmDelivery(receipt).sort(), ['Heimdall', 'Loki']);
  assert.equal(L.acct('heim').balance, 1); assert.equal(L.acct('loki').balance, 1);
});

test('VALK: двойная трата, поддельная подпись, чужой receipt, нехватка баланса', () => {
  const L = setup(); const receipt = randomBytes(16);
  const [v] = buyVouchers(L, 'odin', 1, receipt);
  assert.ok(L.claim(v, 'heim'));
  assert.equal(L.claim(v, 'loki'), false, 'повтор ваучера');
  const forged = decodeVoucher(Buffer.from(v), 128); forged.x = randomBytes(32);
  assert.equal(L.claim(encodeVoucher(forged), 'loki'), false, 'подделка');
  assert.deepEqual(L.confirmDelivery(randomBytes(16)), [], 'неверный receipt ничего не платит');
  assert.throws(() => buyVouchers(L, 'odin', 10, receipt), /недостаточно/);
});

test('VALK: слепая подпись — леджер не видит серийник ваучера при выдаче', () => {
  const L = setup(); const seen = [];
  const orig = L.blindSign.bind(L); L.blindSign = (a, m) => { seen.push(Buffer.from(m)); return orig(a, m); };
  const [v] = buyVouchers(L, 'odin', 1, randomBytes(16));
  const { x } = decodeVoucher(v, 128);
  assert.ok(!seen[0].includes(x), 'ослеплённое значение не содержит серийник');
  assert.ok(L.verifyVoucher(decodeVoucher(v, 128)));
});

test('VALK: слэшинг за подмену и сгорание невостребованных комиссий', () => {
  const L = setup(); const receipt = randomBytes(16);
  const [v1, v2] = buyVouchers(L, 'odin', 2, receipt);
  L.claim(v1, 'heim'); L.claim(v2, 'loki');
  assert.equal(L.reportTamper('freya', 'loki', 'AEAD'), 10);
  assert.equal(L.acct('loki').stake, 40); assert.equal(L.acct('loki').slashed, 10);
  assert.equal(L.totals.treasury, 10);
  L.expire(Date.now() + 60_000);
  assert.equal(L.totals.burned, 2); assert.equal(L.pending.length, 0);
  assert.equal(L.acct('loki').balance, 0);
});
