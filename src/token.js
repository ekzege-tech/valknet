// VALK — внутрисетевая экономика ретрансляторов.
//
// Леджер «Вальгалла» (в демо — один процесс; дальше — смарт-контракт / программа Solana):
//  • балансы и стейки узлов в VALK;
//  • анонимные ваучеры оплаты (слепые подписи Чаума, RSA-2048 FDH):
//      отправитель «покупает» ваучеры — леджер списывает 1 VALK и подписывает ВСЛЕПУЮ,
//      поэтому, получив ваучер от ретранслятора, леджер не может связать его с отправителем;
//  • ретранслятор предъявляет ваучер вместе с receiptHash = SHA-256(receipt) → заявка «в ожидании»;
//  • получатель, успешно расшифровав сообщение, раскрывает receipt → все заявки с этим хэшем оплачиваются;
//  • если узел получил испорченный пакет — он сообщает о предыдущем хопе → слэшинг из стейка;
//  • заявки без доставки сгорают по таймауту (fee burn).
import { EventEmitter } from 'node:events';
import { generateKeyPairSync, createHash, randomBytes, privateEncrypt, constants } from 'node:crypto';

export const FEE_PER_HOP = 1;
export const SLASH_AMOUNT = 10;
export const CLAIM_TTL_MS = 15000;

const b2n = (b) => BigInt('0x' + (Buffer.from(b).toString('hex') || '0'));
const n2b = (n, len) => Buffer.from(n.toString(16).padStart(len * 2, '0'), 'hex');
const b64n = (s) => b2n(Buffer.from(s, 'base64url'));
function modPow(b, e, m) { let r = 1n; b %= m; while (e > 0n) { if (e & 1n) r = (r * b) % m; b = (b * b) % m; e >>= 1n; } return r; }
function modInv(a, m) { let [o, r] = [a % m, m], [x, y] = [1n, 0n]; while (r) { const q = o / r; [o, r] = [r, o - q * r]; [x, y] = [y, x - q * y]; } if (o !== 1n) throw new Error('нет обратного'); return ((x % m) + m) % m; }
const sha256 = (...p) => { const h = createHash('sha256'); for (const x of p) h.update(x); return h.digest(); };
export const receiptHash = (receipt) => sha256(Buffer.from('valk-receipt'), receipt);

/** Full-domain hash серийного номера в Z_n. */
function fdh(x, n, len) {
  const parts = []; for (let i = 0; parts.length * 32 < len; i++) parts.push(sha256(Buffer.from('valk-fdh'), x, Buffer.from([i])));
  return b2n(Buffer.concat(parts).subarray(0, len)) % n;
}

// Ваучер: receiptHash(32) ‖ serial(32) ‖ подпись(256) = 320 байт — ровно слот в луковом слое.
export const encodeVoucher = (v) => Buffer.concat([v.h, v.x, v.s]);
export const decodeVoucher = (b, k = 256) => ({ h: b.subarray(0, 32), x: b.subarray(32, 64), s: b.subarray(64, 64 + k) });

export class ValkLedger extends EventEmitter {
  constructor({ bits = 2048, feePerHop = FEE_PER_HOP, slash = SLASH_AMOUNT, claimTtl = CLAIM_TTL_MS } = {}) {
    super();
    const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: bits, publicExponent: 65537 });
    const jwk = publicKey.export({ format: 'jwk' });
    this.mintKey = privateKey;
    this.n = b64n(jwk.n); this.e = b64n(jwk.e); this.k = bits / 8;
    Object.assign(this, { feePerHop, slash, claimTtl });
    this.accounts = new Map();   // адрес -> {name, balance, stake, earned, slashed}
    this.spent = new Set();      // использованные серийники
    this.pending = [];           // {h, relay, t}
    this.totals = { burned: 0, treasury: 0, rewarded: 0, issuedVouchers: 0 };
  }
  get mintPublic() { return { n: this.n, e: this.e, k: this.k }; }

  open(address, { name = '', balance = 0, stake = 0 } = {}) {
    if (!this.accounts.has(address)) this.accounts.set(address, { name, balance, stake, earned: 0, slashed: 0 });
    return this.accounts.get(address);
  }
  acct(address) { const a = this.accounts.get(address); if (!a) throw new Error('нет счёта VALK'); return a; }
  #emit(type, data) { this.emit('ledger', { type, t: Date.now(), ...data }); }

  /** Слепая подпись: списывает feePerHop VALK со счёта и подписывает ослеплённое значение (леджер не видит серийник). */
  blindSign(address, blinded) {
    const a = this.acct(address);
    if (a.balance < this.feePerHop) throw new Error('недостаточно VALK для ваучера');
    const m = b2n(blinded); if (m <= 0n || m >= this.n) throw new Error('неверное ослеплённое значение');
    a.balance -= this.feePerHop; this.totals.issuedVouchers++;
    const sig = privateEncrypt({ key: this.mintKey, padding: constants.RSA_NO_PADDING }, n2b(m, this.k));
    this.#emit('buy', { name: a.name, address, amount: this.feePerHop });
    return sig;
  }

  verifyVoucher({ x, s }) { return modPow(b2n(s), this.e, this.n) === fdh(x, this.n, this.k); }

  /** Ретранслятор предъявляет ваучер. Деньги придут после подтверждения доставки. */
  claim(voucherBuf, relayAddress) {
    const v = decodeVoucher(voucherBuf, this.k);
    const key = v.x.toString('hex');
    if (!this.verifyVoucher(v)) { this.#emit('claim-bad', { relay: relayAddress, reason: 'подпись ваучера неверна' }); return false; }
    if (this.spent.has(key)) { this.#emit('claim-bad', { relay: relayAddress, reason: 'ваучер уже использован' }); return false; }
    this.spent.add(key);
    this.pending.push({ h: v.h.toString('hex'), relay: relayAddress, t: Date.now() });
    this.#emit('claim', { relay: relayAddress, name: this.accounts.get(relayAddress)?.name });
    return true;
  }

  /** Получатель раскрывает receipt — оплачиваются все честные хопы. */
  confirmDelivery(receipt, by) {
    this.expire();
    const h = receiptHash(receipt).toString('hex');
    const paid = [];
    this.pending = this.pending.filter((p) => {
      if (p.h !== h) return true;
      const a = this.accounts.get(p.relay);
      if (a) { a.balance += this.feePerHop; a.earned += this.feePerHop; this.totals.rewarded += this.feePerHop; paid.push(a.name || p.relay); }
      return false;
    });
    for (const name of paid) this.#emit('reward', { name, amount: this.feePerHop, by: this.accounts.get(by)?.name });
    return paid;
  }

  /** Узел получил испорченный пакет от соседа → слэшинг стейка соседа (уходит в казну). */
  reportTamper(accuser, accused, reason = '') {
    const a = this.accounts.get(accused); if (!a) return 0;
    const amt = Math.min(this.slash, a.stake);
    a.stake -= amt; a.slashed += amt; this.totals.treasury += amt;
    this.#emit('slash', { name: a.name, address: accused, amount: amt, by: this.accounts.get(accuser)?.name, reason });
    return amt;
  }

  expire(now = Date.now()) {
    const keep = [];
    for (const p of this.pending) {
      if (now - p.t > this.claimTtl) { this.totals.burned += this.feePerHop; this.#emit('burn', { name: this.accounts.get(p.relay)?.name, amount: this.feePerHop }); }
      else keep.push(p);
    }
    this.pending = keep;
  }

  snapshot() {
    return { accounts: [...this.accounts.entries()].map(([address, a]) => ({ address, ...a })), pending: this.pending.length, totals: { ...this.totals } };
  }
}

/** Клиентская часть: купить n анонимных ваучеров (ослепление/разослепление на стороне отправителя). */
export function buyVouchers(ledger, address, n, receipt) {
  const { n: N, e, k } = ledger.mintPublic;
  const h = receiptHash(receipt);
  const out = [];
  for (let i = 0; i < n; i++) {
    const x = randomBytes(32);
    let r; do { r = b2n(randomBytes(k)) % N; } while (r < 2n);
    const blinded = (fdh(x, N, k) * modPow(r, e, N)) % N;
    const sBlind = b2n(ledger.blindSign(address, n2b(blinded, k)));
    const s = (sBlind * modInv(r, N)) % N;
    out.push(encodeVoucher({ h, x, s: n2b(s, k) }));
  }
  return out;
}
