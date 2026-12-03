import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const bin = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../bin/valknet.js');
const run = (cwd, ...args) => execFileSync('node', [bin, ...args], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });

test('CLI stealth: keygen → meta → create (через 2 ретранслятора) → open → ключ Solana в формате CLI', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'valk-stealth-'));
  for (const n of ['freya', 'heimdall', 'loki']) run(d, 'keygen', '--name', n, '--out', `${n}.json`);
  const addr = (n) => JSON.parse(fs.readFileSync(path.join(d, `${n}.json`))).address;
  const meta = run(d, 'stealth', 'meta', '--key', 'freya.json').trim();
  assert.match(meta, /^valk-stealth:/);
  const out = run(d, 'stealth', 'create', '--to', meta, '--amount', '0.005', '--mint', 'SOL', '--memo', 'cli', '--via', `${addr('heimdall')},${addr('loki')}`, '--out', 'note.json');
  const address = /стелс-адрес \(Solana\): (\w+)/.exec(out)[1];
  assert.match(out, new RegExp(`solana transfer ${address} 0\\.005 --url devnet`));
  const onion = out.split('\n').find((l) => l.startsWith('ᛚᚢᚲ'));
  assert.ok(onion && JSON.parse(fs.readFileSync(path.join(d, 'note.json'))).a === address);
  // получатель сразу, без ретрансляторов, этот лук открыть не может (слои Heimdall/Loki ещё не сняты)
  fs.writeFileSync(path.join(d, 'wire.txt'), onion);
  assert.throws(() => run(d, 'stealth', 'open', '--key', 'freya.json', 'wire.txt'));
  // без --via — прямой чек; перепаковка с подписью транзакции
  const direct = run(d, 'stealth', 'create', '--to', meta, '--amount', '0.005', '--mint', 'SOL', '--out', 'n2.json').split('\n').find((l) => l.startsWith('ᛚᚢᚲ'));
  assert.ok(direct);
  const sealed = run(d, 'stealth', 'seal', '--note', 'n2.json', '--to', meta, '--sig', '1'.repeat(64)).trim();
  const opened = run(d, 'stealth', 'open', '--key', 'freya.json', '--keypair-out', 'one-time.json', '--to', addr('heimdall'), sealed);
  assert.match(opened, /выведенный адрес совпал с чеком/); assert.match(opened, /solana transfer --keypair one-time\.json/);
  const kp = JSON.parse(fs.readFileSync(path.join(d, 'one-time.json')));
  assert.equal(kp.length, 64);
  assert.equal(fs.statSync(path.join(d, 'one-time.json')).mode & 0o077, 0, 'файл ключа доступен только владельцу');
  assert.ok(!opened.includes(JSON.stringify(kp)), 'секретный ключ не печатается');
  assert.match(run(d, 'stealth', 'help'), /ValkNet Stealth VALK/);
});

test('CLI v2-PQ: pq-address → encrypt (ᛩᚹᚨᛚᚲ) → decrypt; stealth meta --pq → create через PQ-ретрансляторы → open', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'valk-pq-cli-'));
  for (const n of ['odin', 'freya', 'loki']) run(d, 'keygen', '--name', n, '--out', `${n}.json`);
  const pqa = (n) => run(d, 'pq-address', '--key', `${n}.json`).trim();
  const fr = pqa('freya');
  assert.match(fr, /^valk-pq:/);
  const packet = run(d, 'encrypt', '--key', 'odin.json', '--to', fr, 'квантово-стойко').trim();
  assert.ok(packet.startsWith('ᛩᚹᚨᛚᚲ'));
  assert.equal(run(d, 'decrypt', '--key', 'freya.json', packet).trim(), 'квантово-стойко');
  assert.equal(run(d, 'decrypt', '--key', 'freya.json', '--from', pqa('odin'), packet).trim(), 'квантово-стойко');
  const meta = run(d, 'stealth', 'meta', '--key', 'freya.json', '--pq').trim();
  assert.match(meta, /^valk-stealth-pq:/);
  const out = run(d, 'stealth', 'create', '--to', meta, '--amount', '3', '--memo', 'pq', '--via', pqa('loki'));
  const address = /стелс-адрес \(Solana\): (\w+)/.exec(out)[1];
  const onion = out.split('\n').find((l) => l.startsWith('ᛩᛚᚢᚲ'));
  assert.ok(onion, 'PQ-лук в выводе');
  return import('../src/stealth.js').then(({ relayThrough }) => {
    const loki = JSON.parse(fs.readFileSync(path.join(d, 'loki.json'))).secret;
    fs.writeFileSync(path.join(d, 'cheque.txt'), relayThrough(onion, [loki]));
    const opened = run(d, 'stealth', 'open', '--key', 'freya.json', 'cheque.txt');
    assert.match(opened, /постквантовый/);
    assert.match(opened, new RegExp(`адрес: ${address}`));
    assert.match(opened, /совпал/);
  });
});
