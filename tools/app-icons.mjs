// Рендер PNG-иконок PWA из app/icons/*.svg через headless Chrome (CDP, без зависимостей): node tools/app-icons.mjs
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const dir = new URL('../app/icons/', import.meta.url);
const jobs = [['icon.svg', 'icon-192.png', 192], ['icon.svg', 'icon-512.png', 512], ['maskable.svg', 'icon-maskable-512.png', 512], ['icon.svg', 'apple-touch-icon.png', 180]];
const port = 9334, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--user-data-dir=/tmp/vk-icons-cdp', `--remote-debugging-port=${port}`, 'about:blank'], { stdio: 'ignore' });
try {
  let targets; for (let i = 0; i < 50; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); break; } catch { await sleep(200); } }
  const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
  let id = 0; const pending = new Map(); ws.onmessage = (m) => { const d = JSON.parse(m.data); pending.get(d.id)?.(d); };
  const cmd = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  for (const [src, out, size] of jobs) {
    const svg = fs.readFileSync(new URL(src, dir), 'utf8');
    await cmd('Emulation.setDeviceMetricsOverride', { width: size, height: size, deviceScaleFactor: 1, mobile: false });
    await cmd('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
    await cmd('Page.navigate', { url: 'data:text/html,' + encodeURIComponent(`<html><body style="margin:0;background:transparent"><img style="width:${size}px;height:${size}px;display:block" src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}"></body></html>`) });
    await sleep(500);
    const r = await cmd('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: size, height: size, scale: 1 } });
    fs.writeFileSync(new URL(out, dir), Buffer.from(r.result.data, 'base64')); console.log('icon', out);
  }
  ws.close();
} finally { chrome.kill(); }
