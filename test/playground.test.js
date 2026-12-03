// Playground — один автономный HTML: встроенный ML-KEM-768 обязан совпадать с src/mlkem768.js (без расхождений).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { randomBytes } from 'node:crypto';
import { build, inlineBlock, BEGIN, END } from '../tools/build-playground.mjs';
import * as M from '../src/mlkem768.js';

const html = fs.readFileSync(new URL('../playground/index.html', import.meta.url), 'utf8');

test('playground: встроенный ML-KEM-768 == src/mlkem768.js (node tools/build-playground.mjs --check)', () => {
  assert.equal(build(html), html, 'запустите node tools/build-playground.mjs');
  assert.ok(html.includes('X25519 + ML-KEM-768') && html.includes('FIPS 203'), 'PQ-бейдж/переключатель в UI');
  assert.ok(html.includes('id="pqOn"') && html.includes('id="stPq"'));
});

test('playground: браузерный блок ML-KEM-768 исполняется изолированно и совместим с модулем Node', () => {
  const block = inlineBlock();
  assert.ok(html.includes(block.split('\n')[0]) && block.startsWith(BEGIN) && block.endsWith(END));
  const ctx = vm.createContext({ globalThis: { crypto: globalThis.crypto } });
  vm.runInContext(`'use strict';\n${block}\nglobalThis.MLKEM = MLKEM;`, ctx);
  const B = ctx.globalThis.MLKEM;
  const U8 = vm.runInContext('Uint8Array', ctx); // типизированные массивы «браузерного» realm
  const raw = randomBytes(64);
  const kb = B.keygenFromSeed(U8.from(raw)), kn = M.keygenFromSeed(new Uint8Array(raw));
  assert.deepEqual([...kb.publicKey], [...kn.publicKey]);
  const e = B.encapsulate(kb.publicKey);
  assert.deepEqual([...M.decapsulate(kn.secretKey, Uint8Array.from(e.cipherText))], [...e.sharedSecret]);
});
