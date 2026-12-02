// Тест плейграунда в headless Chrome (CDP): ошибки консоли, кросс-совместимость с Node-реализацией, скриншот.
// node tools/playground-test.mjs [out.png]
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { generateKeyPair, addressFromPublic, secretToRunes, encrypt, openPacket } from '../src/crypto.js';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = process.argv[2] || path.join(root, 'playground-preview.png');
const url = pathToFileURL(path.join(root, 'playground/index.html')).href;
const port = 9444, W = 1440, H = 1500, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--no-proxy-server',
  '--user-data-dir=/tmp/vk-pg-chrome', `--remote-debugging-port=${port}`, `--window-size=${W},${H}`, 'about:blank'], { stdio: 'ignore' });
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
try {
  let targets; for (let i = 0; i < 50; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); break; } catch { await sleep(200); } }
  const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
  let id = 0; const pending = new Map(); const errors = [];
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) pending.get(d.id)?.(d);
    else if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
    else if (d.method === 'Runtime.consoleAPICalled' && ['error', 'assert'].includes(d.params.type)) errors.push('console.' + d.params.type + ': ' + d.params.args.map((a) => a.value ?? a.description).join(' '));
    else if (d.method === 'Log.entryAdded' && d.params.entry.level === 'error') errors.push('log: ' + d.params.entry.text + ' ' + (d.params.entry.url || '')); };
  const cmd = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (expr) => { const r = await cmd('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails)); return r.result.result.value; };
  await cmd('Runtime.enable'); await cmd('Log.enable'); await cmd('Page.enable');
  await cmd('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await cmd('Page.navigate', { url }); await sleep(1500);

  const addr = await ev("document.getElementById('addr').textContent");
  ok(/^valk:[ᚠ-ᛤ]+᛫[ᚠ-ᛤ]+$/u.test(addr), 'адрес valk:… сгенерирован в браузере');
  const sk = await ev("document.getElementById('sk').textContent");

  // 1) браузер шифрует для себя, расшифровывает в браузере
  await ev("document.getElementById('msg').value='Привет, Асгард! ᚹᚨᛚᚲ — secret #1'; document.getElementById('doEnc').click()");
  const packet = await ev("document.getElementById('packet').textContent");
  ok(packet.startsWith('ᚹᚨᛚᚲ') && packet.includes('᛫'), 'пакет начинается с ᚹᚨᛚᚲ и содержит контрольную сумму ᛫');
  await ev("document.getElementById('doDec').click()");
  ok((await ev("document.getElementById('plain').textContent")) === 'Привет, Асгард! ᚹᚨᛚᚲ — secret #1', 'расшифровка в браузере (round-trip)');
  // 2) Node (CLI-реализация) расшифровывает пакет из браузера
  const nodeOpen = openPacket(packet, sk);
  ok(nodeOpen.plaintext === 'Привет, Асгард! ᚹᚨᛚᚲ — secret #1' && nodeOpen.sender === addr, 'Node src/crypto.js расшифровал пакет из браузера');
  // 3) Node шифрует → браузер расшифровывает (через ссылку #valk=)
  const alice = generateKeyPair();
  const pk = encrypt('from node → browser 🛡', alice.privateKey, addr);
  await cmd('Page.navigate', { url: url + '#valk=' + encodeURIComponent(pk) }); await sleep(900);
  await cmd('Page.reload'); await sleep(1200);
  ok((await ev("document.getElementById('plain').textContent")) === 'from node → browser 🛡', 'пакет из Node открыт в браузере по ссылке #valk=');
  ok((await ev("document.getElementById('decInfo').textContent")).includes(addressFromPublic(alice.publicKey).slice(0, 22)), 'отправитель определён корректно');
  // 4) подмена руны
  await ev("document.getElementById('tamper').click()");
  ok((await ev("document.getElementById('plain').className")).includes('err'), 'подмена 1 руны отвергается');
  // 5) чужой ключ
  const bob = generateKeyPair(); const forOther = encrypt('x', alice.privateKey, addressFromPublic(bob.publicKey));
  await ev(`document.getElementById('packIn').value=${JSON.stringify(forOther)}; document.getElementById('doDec').click()`);
  ok((await ev("document.getElementById('plain').className")).includes('err'), 'пакет для чужого ключа не открывается');
  // 6) шифрование для Bob из браузера → Node Bob
  await ev(`document.getElementById('to').value=${JSON.stringify(addressFromPublic(bob.publicKey))}; document.getElementById('to').oninput(); document.getElementById('msg').value='для Боба'; document.getElementById('doEnc').click()`);
  const forBob = await ev("document.getElementById('packet').textContent");
  const r = openPacket(forBob, bob.privateKey);
  ok(r.plaintext === 'для Боба' && r.sender === addr, 'браузер → адрес Боба → Node расшифровал, отправитель = адрес из браузера');
  // 7) длина: padding
  await ev("document.getElementById('msg').value='да'; document.getElementById('doEnc').click()");
  const p1 = await ev("document.getElementById('packet').textContent");
  await ev("document.getElementById('msg').value='x'.repeat(400); document.getElementById('doEnc').click()");
  const p2 = await ev("document.getElementById('packet').textContent");
  ok([...p1].length === [...p2].length, `padding: «да» и 400 символов — одинаковая длина (${[...p1].length} рун)`);
  // EN toggle + демо маршрута
  await ev("document.getElementById('len').click()");
  ok((await ev("document.getElementById('doEnc').textContent")).includes('Encrypt'), 'переключатель EN работает');
  await ev("document.getElementById('lru').click()");
  await ev("document.getElementById('play').click()"); await sleep(2800);
  // красивое состояние для скриншота
  await cmd('Page.navigate', { url }); await sleep(1200);
  await ev("document.getElementById('msg').value='Привет, Асгард! Это сообщение видят только руны.'; document.getElementById('doEnc').click(); document.getElementById('doDec').click(); document.getElementById('play').click()");
  await sleep(1200);
  const shot = await cmd('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  fs.writeFileSync(out, Buffer.from(shot.result.data, 'base64')); console.log('скриншот:', out);
  ok(errors.length === 0, 'нет ошибок JS в консоли' + (errors.length ? ': ' + errors.join(' | ') : ''));
  ws.close();
} finally { chrome.kill(); }
process.exit(fails ? 1 : 0);
