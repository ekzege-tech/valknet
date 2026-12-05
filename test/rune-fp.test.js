// Contact safety runes: pairwise Elder Futhark fingerprint (display only; encryption unchanged).
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadCore } from '../tools/app-local.mjs';

const V = loadCore();
const party = () => { const i = V.pqIdOf(V.rnd(32)); return { x: i.x, ek: i.ek }; };
const flip = (b, i = 0) => { const o = b.slice(); o[i] ^= 1; return o; };
const runesOf = (s) => [...V.parseRuneFp(s)];

test('rune fingerprint: 24 Elder Futhark only, 20 runes, four groups of five, ~91.7 bits', () => {
  assert.equal(V.FUTHARK24.length, 24);
  assert.equal(V.FUTHARK24.join(''), 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ');
  assert.equal(V.ALPHABET.slice(0, 24).join(''), V.FUTHARK24.join(''), 'Futhark is the first 24 of the packet alphabet');
  assert.ok(!V.FUTHARK24.includes('ᚪ') && !V.FUTHARK24.includes('ᛤ'), 'no Anglo-Saxon extras');
  assert.equal(V.RUNE_FP_LEN, 20);
  const bits = 20 * Math.log2(24); assert.ok(bits >= 80 && bits < 92, '20 × log2(24) ≈ ' + bits + ' bits');
  const s = V.runeFingerprint(party(), party());
  assert.match(s, /^(.+ ){3}.+$/);
  const groups = s.split(' ');
  assert.equal(groups.length, 4);
  groups.forEach((g) => assert.equal([...g].length, 5));
  const raw = V.parseRuneFp(s);
  assert.equal(raw.length, 20); // 20 JS chars, each a rune
  assert.equal([...raw].length, 20);
  for (const r of [...raw]) assert.ok(V.FUTHARK24.includes(r), r);
  assert.equal(V.formatRuneFp(raw), s);
  assert.equal(V.parseRuneFp('  ' + groups.join('\u00a0') + ' '), raw);
  assert.throws(() => V.parseRuneFp('hello'));
  assert.throws(() => V.parseRuneFp(raw.slice(0, 19)));
  assert.throws(() => V.parseRuneFp(raw + 'ᚪ'), 'Anglo-Saxon rune rejected');
});

test('rune fingerprint: deterministic, symmetric in the two parties, domain-separated', () => {
  const a = party(), b = party();
  const ab = V.runeFingerprint(a, b), ba = V.runeFingerprint(b, a);
  assert.equal(ab, ba);
  assert.equal(ab, V.runeFingerprint(a, b));
  assert.equal(V.RUNE_FP_TAG, 'valknet-rune-fp-v1');
  assert.notEqual(ab, V.selfRuneFingerprint(a));
  assert.notEqual(V.selfRuneFingerprint(a), V.selfRuneFingerprint(b));
  assert.equal(V.selfRuneFingerprint(a), V.selfRuneFingerprint({ x: a.x.slice(), ek: a.ek.slice() }));
});

test('rune fingerprint: changes when either X25519 or ML-KEM-768 key changes', () => {
  const a = party(), b = party(), base = V.runeFingerprint(a, b);
  assert.notEqual(V.runeFingerprint({ x: flip(a.x), ek: a.ek }, b), base);
  assert.notEqual(V.runeFingerprint({ x: a.x, ek: flip(a.ek, 100) }, b), base);
  assert.notEqual(V.runeFingerprint(a, { x: flip(b.x, 31), ek: b.ek }), base);
  assert.notEqual(V.runeFingerprint(a, { x: b.x, ek: flip(b.ek, 1183) }), base);
  assert.equal(V.runeFingerprint({ x: a.x.slice(), ek: a.ek.slice() }, { x: b.x.slice(), ek: b.ek.slice() }), base);
});

test('rune fingerprint: encodeFuthark24 is unbiased (rejects bytes ≥ 240) and always fills 20 runes', () => {
  const allReject = new Uint8Array(32).fill(255); // every byte rejected → must expand
  const s = V.encodeFuthark24(allReject);
  assert.equal([...s].length, 20);
  for (const r of [...s]) assert.ok(V.FUTHARK24.includes(r));
  // A seed of bytes 0,1,2,… should map 0..23 to the first runes and skip 240+
  const seq = Uint8Array.from({ length: 32 }, (_, i) => i); // 0..31, none ≥ 240, 0..23 then 24..31 ≡ 0..7
  assert.equal(V.encodeFuthark24(seq, 24), V.FUTHARK24.join(''));
  const withReject = Uint8Array.from([240, 241, 255, 0, 23, 24]);
  assert.equal(V.encodeFuthark24(withReject, 3), 'ᚠᛟᚠ', '240+ skipped, 0→ᚠ, 23→ᛟ, 24→ᚠ');
  assert.throws(() => V.partyKeyBlob({ x: new Uint8Array(32), ek: new Uint8Array(10) }));
  assert.throws(() => V.runeFingerprint({ x: new Uint8Array(32), ek: new Uint8Array(1184) }, party()), /party keys|encapsulation/i);
});

test('rune fingerprint: two ValkNet contacts (via meta) get the same pair code from each side', () => {
  const skA = V.rnd(32), skB = V.rnd(32);
  const A = V.parseContact(V.metaPQOf(skA)), B = V.parseContact(V.metaPQOf(skB));
  assert.equal(V.runeFingerprint(A.route, B.route), V.runeFingerprint(B.route, A.route));
  assert.equal(V.selfRuneFingerprint(A.route), V.selfRuneFingerprint(V.parseContact(V.metaPQOf(skA)).route));
});
