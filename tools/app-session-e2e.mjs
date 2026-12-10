// Two headless Chrome profiles talk through the local app: start an ephemeral session, compare runes, send, burn.
//   node tools/app-session-e2e.mjs [baseUrlA] [baseUrlB]   (defaults: local server on :8797, two origins = two separate vaults)
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const A_URL = process.argv[2] || 'http://127.0.0.1:8797/', B_URL = process.argv[3] || 'http://localhost:8797/';
const kids = [];
let server = null;
if (!process.argv[2]) { server = spawn('node', ['tools/app-local.mjs', '8797'], { stdio: 'ignore' }); kids.push(server); await sleep(2500); }
async function browser(port, url) {
  const ch = spawn('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--no-proxy-server', '--user-data-dir=/tmp/vk-ses-' + port + '-' + Date.now(), '--remote-debugging-port=' + port, 'about:blank'], { stdio: 'ignore' }); kids.push(ch);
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
  check('A opened chat with B', !!(await until(() => A.ev("document.getElementById('chatRoom').style.display !== 'none' && document.getElementById('sesBox').style.display !== 'none'"))));
  await A.ev("document.getElementById('bSesStart').click()");
  const ra = await until(() => A.ev("(() => { const s = VALK_UI.state.ses && VALK_UI.state.ses['" + bId + "']; return s && s.cur ? VALK.sesRunes(s) : null; })()"), 60000);
  const rb = await B.ev("(() => { const s = VALK_UI.state.ses && VALK_UI.state.ses['" + aId + "']; return s && s.cur ? VALK.sesRunes(s) : null; })()");
  check('session established, runes match on both sides', !!ra && ra === rb, ra + ' / ' + rb);
  check('runes shown in the room', (await A.ev("document.getElementById('sesRunes').textContent.replace(/ /g, '')")) === ra);
  await A.ev("document.getElementById('msgIn').value = 'ephemeral hello'; document.getElementById('bMsg').click()");
  const got = await until(() => B.ev("(VALK_UI.state.msgs['" + aId + "'] || []).some((m) => m.text === 'ephemeral hello' && m.ses)"), 40000);
  check('B decrypted the session message', !!got);
  await A.ev("document.getElementById('bSesRotate').click()");
  const ra2 = await until(async () => { const x = await A.ev("(() => { const s = VALK_UI.state.ses['" + bId + "']; return s && s.cur && s.cur.ep === 1 ? VALK.sesRunes(s) : null; })()"); return x; }, 60000);
  const rb2 = await B.ev("(() => { const s = VALK_UI.state.ses['" + aId + "']; return s && s.cur ? VALK.sesRunes(s) : null; })()");
  check('rotation changed runes on both sides', !!ra2 && ra2 === rb2 && ra2 !== ra, ra2 + ' / ' + rb2);
  await A.ev("document.getElementById('sesAuto').value = '3600000'; document.getElementById('sesAuto').dispatchEvent(new Event('change'))");
  check('auto-burn armed', !!(await A.ev("VALK_UI.state.ses['" + bId + "'].burnAt > Date.now()")));
  await A.shot('/tmp/ses-A-live.png'); await B.shot('/tmp/ses-B-live.png');
  await A.ev("document.getElementById('bSesBurn').click()"); await sleep(500);
  check('A wiped session + session messages', !!(await A.ev("!VALK_UI.state.ses['" + bId + "'] && !(VALK_UI.state.msgs['" + bId + "'] || []).some((m) => m.ses)")));
  const bBurn = await until(() => B.ev("!VALK_UI.state.ses['" + aId + "'] && !(VALK_UI.state.msgs['" + aId + "'] || []).some((m) => m.ses)"), 40000);
  check('B wiped after peer burn', !!bBurn);
  await A.shot('/tmp/ses-A-burned.png');
  check('no JS errors', !A.errors.length && !B.errors.length, JSON.stringify([...A.errors, ...B.errors]).slice(0, 500));
  A.ws.close(); B.ws.close();
} finally { for (const k of kids) k.kill(); }
process.exit(ok ? 0 : 1);
