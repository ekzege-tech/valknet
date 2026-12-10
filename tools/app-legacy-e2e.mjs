// Two headless Chrome profiles: A names B as heir in Quantum Legacy, saves (signed, ciphertext-only), B receives the package as an Inbox card, A cancels.
//   node tools/app-legacy-e2e.mjs   (local server on :8797)
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const A_URL = process.argv[2] || 'http://127.0.0.1:8797/', B_URL = process.argv[3] || 'http://localhost:8797/';
const kids = [];
let server = null;
if (!process.argv[2]) { server = spawn('node', ['tools/app-local.mjs', '8797'], { stdio: 'ignore' }); kids.push(server); await sleep(2500); }
async function browser(port, url) {
  const ch = spawn('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--no-proxy-server', '--user-data-dir=/tmp/vk-lg-' + port + '-' + Date.now(), '--remote-debugging-port=' + port, 'about:blank'], { stdio: 'ignore' }); kids.push(ch);
  let t; for (let i = 0; i < 50; i++) { try { t = await (await fetch('http://127.0.0.1:' + port + '/json')).json(); break; } catch { await sleep(200); } }
  const ws = new WebSocket(t.find((x) => x.type === 'page').webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
  let id = 0; const pending = new Map(), errors = [];
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errors.push(d.params.args.map((a) => a.value || a.description).join(' ')); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } };
  const cmd = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (expr) => (await cmd('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
  await cmd('Runtime.enable'); await cmd('Page.enable'); await cmd('Emulation.setDeviceMetricsOverride', { width: 420, height: 1100, deviceScaleFactor: 1, mobile: false });
  await cmd('Page.navigate', { url }); await sleep(2500);
  await ev("document.getElementById('bCreate').click()"); await sleep(4000);
  await ev("window.confirm = () => true; document.querySelector('nav.tabs button[data-v=chat]').click()"); await sleep(800);
  const shot = async (f) => { const r = await cmd('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(f, Buffer.from(r.result.data, 'base64')); };
  return { ev, shot, errors, ws };
}
const until = async (fn, ms = 40000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await fn(); if (v) return v; await sleep(700); } return null; };
let ok = true; const check = (name, cond, extra = '') => { console.log((cond ? 'ok   ' : 'FAIL ') + name + (extra ? ' ' + extra : '')); if (!cond) ok = false; };
try {
  const A = await browser(9341, A_URL), B = await browser(9342, B_URL);
  const bLink = await B.ev("document.getElementById('myLink').textContent"), bId = await B.ev('VALK_UI.state && Object.keys(VALK_UI.state).length && VALK.parseLink(document.getElementById(\'myLink\').textContent.slice(document.getElementById(\'myLink\').textContent.indexOf(\'#\'))).id');
  const aId = await A.ev("VALK.parseLink(document.getElementById('myLink').textContent.slice(document.getElementById('myLink').textContent.indexOf('#'))).id");
  check('two vaults', !!bLink && aId && bId && aId !== bId);
  await A.ev('document.getElementById("addIn").value = ' + JSON.stringify(bLink) + '; document.getElementById("addName").value = "Bob"; document.getElementById("bAdd").click()');
  check('A added B', !!(await until(() => A.ev("!!VALK_UI.state.contacts['" + bId + "']"))));
  await A.ev("document.getElementById('bLegacy').click()"); await sleep(600);
  check('legacy screen open', !!(await A.ev("document.getElementById('v-legacy').classList.contains('on') && !!document.querySelector('.lgH[value=\"" + bId + "\"]')")));
  await A.ev("document.querySelector('.lgH[value=\"" + bId + "\"]').checked = true; document.getElementById('lgDays').value = '30'; document.getElementById('lgMsg').value = 'e2e farewell'; document.getElementById('lgVault').checked = true; document.getElementById('bLgSave').click()");
  const act = await until(() => A.ev("!!(VALK_UI.state.legacy && VALK_UI.state.legacy.active && VALK_UI.state.legacy.deadline > Date.now() + 29 * 864e5)"), 40000);
  check('A saved legacy (relay accepted the signed package)', !!act, await A.ev("document.getElementById('lgOut').textContent"));
  await A.shot('/tmp/legacy-A.png');
  // simulate the release: post A's sealed heir package straight into B's mailbox (what the relay alarm does at the deadline)
  const sent = await A.ev("(async () => { const c = VALK.parseContact(VALK_UI.state.contacts['" + bId + "'].meta), sk = VALK.secretFrom(VALK_UI.state.sk); const r = VALK.legacyBuild(sk, [c], { days: 30, message: 'e2e farewell', vault: { sk: VALK_UI.state.sk, pos: 1 }, from: '" + aId + "', name: 'Alice' }); await VALK.relayPostMulti(c.mbox, r.p.heirs[0].data); return true; })()");
  check('package posted to heir mailbox', !!sent);
  check('B received the legacy package', !!(await until(() => B.ev("!!(VALK_UI.state.inherit && VALK_UI.state.inherit.length && VALK_UI.state.inherit[0].msg === 'e2e farewell' && VALK_UI.state.inherit[0].vault)"), 40000)));
  await B.ev("document.querySelector('nav.tabs button[data-v=private]').click()"); await sleep(800);
  check('heir card shown in Inbox', !!(await B.ev("document.getElementById('lgInCard').style.display !== 'none' && document.getElementById('lgIn').textContent.includes('e2e farewell') && !!document.querySelector('[data-lgw]')")));
  await B.shot('/tmp/legacy-B.png');
  await A.ev("document.getElementById('bLgCancel').click()");
  check('A cancelled legacy', !!(await until(() => A.ev("VALK_UI.state.legacy && VALK_UI.state.legacy.active === false"), 30000)));
  check('no JS errors', !A.errors.length && !B.errors.length, JSON.stringify([...A.errors, ...B.errors]).slice(0, 500));
  A.ws.close(); B.ws.close();
} finally { for (const k of kids) k.kill(); }
process.exit(ok ? 0 : 1);
