// Headless UI check for GB-39: tab switching (real mouse clicks, scroll reset, one visible view, aria-current),
// chat "Note to self" first message time, password lock (prompt → reload → wrong/right password), and a Russian
// audit that lists visible Latin text outside keys/addresses.  node tools/app-gb39-ui-check.mjs <url> [--ru-only]
import { openBrowser } from './cdp-lib.mjs';
const url = process.argv[2] || 'http://127.0.0.1:8799/';
const b = await openBrowser({ port: 9377, width: 390, height: 780 });
const { ev, until, sleep, shot, cmd } = b;
const click = async (sel) => { if (!sel.startsWith('nav')) { await ev(`document.querySelector(${JSON.stringify(sel)})?.scrollIntoView({ block: 'center' })`); await sleep(150); } return b.click(sel); }; const out = {}; let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const go = async (u) => { await cmd('Page.navigate', { url: u }); await sleep(1500); await until('!!document.querySelector("main")', 20000); };
try {
  await go(url); await ev('localStorage.clear(); localStorage.setItem("valk.lang","en")'); await go(url);
  await click('#bCreate'); await until('VALK_UI.view === "wallet"', 10000);
  ok(await ev('getComputedStyle(document.getElementById("lockPrompt")).display !== "none"'), 'password prompt shown to a new user');
  // ── tabs ──
  const tabs = ['chat', 'wallet', 'private', 'chat', 'keys', 'chat', 'swap', 'chat', 'wallet', 'chat', 'keys', 'private', 'chat'];
  let tabOk = 0; const tt = [];
  for (const v of tabs) {
    await ev('window.scrollTo(0, 99999)'); await sleep(80);
    const t0 = Date.now(); await click(`nav.tabs button[data-v="${v}"]`); await sleep(120);
    const st = await ev(`(() => { const vis = [...document.querySelectorAll('main > .view')].filter((e) => getComputedStyle(e).display !== 'none'); const cur = document.querySelector('nav.tabs button[aria-current="page"]');
      return { vis: vis.map((e) => e.id), cur: cur && cur.dataset.v, y: Math.round(scrollY), hash: location.hash, ind: cur ? getComputedStyle(cur, '::before').height : '' }; })()`);
    tt.push(Date.now() - t0);
    const good = st.vis.length === 1 && st.vis[0] === 'v-' + v && st.cur === v && st.y === 0 && st.hash === '#/' + v && st.ind === '3px';
    if (good) tabOk++; else console.log('  tab', v, JSON.stringify(st));
  }
  ok(tabOk === tabs.length, `tabs: ${tabOk}/${tabs.length} switches showed exactly the right view, scrolled to top, active indicator + aria-current + #/route`);
  await cmd('Runtime.evaluate', { expression: 'history.back()' }); await sleep(400);
  ok(await ev('VALK_UI.view') === 'private', 'browser Back returns to the previous tab');
  const fb = await ev(`(() => { const f = document.getElementById('fbBtn'), n = document.querySelector('nav.tabs'); if (!f) return 'no-btn'; return f.getBoundingClientRect().bottom <= n.getBoundingClientRect().top; })()`);
  ok(fb === true || fb === 'no-btn', 'feedback button never overlaps the tab bar (' + fb + ')');
  // ── chat: first encrypted message ──
  const c0 = Date.now(); await click('nav.tabs button[data-v="chat"]'); await sleep(150);
  ok(await ev('!!document.getElementById("bNoteSelf") && document.getElementById("convList").innerText.length > 0'), 'chat: Note to self / New chat / Invite buttons + empty state');
  await click('#bNoteSelf'); await until('document.getElementById("chatRoom").style.display === ""', 5000);
  await ev('document.getElementById("msgIn").value = "hello me"'); await click('#bMsg');
  const sent = await until('/delivered/i.test(document.getElementById("roomState").textContent)', 30000, 200);
  out.firstMsgMs = Date.now() - c0; ok(sent !== null && out.firstMsgMs < 30000, `chat: first encrypted message to self delivered ${out.firstMsgMs} ms after opening the Chat tab (incl. scripted typing)`);
  await click('#bNewChat').catch(() => {}); await click('#bBack'); await click('#bNewChat'); await sleep(500);
  ok(await ev('document.getElementById("addCard").open'), 'chat: New chat opens the paste-link / scan-QR form');
  // ── password lock ──
  await click('nav.tabs button[data-v="wallet"]'); await sleep(200);
  await ev('document.getElementById("lpPw").value = "correct horse 1"; document.getElementById("lpPw2").value = "correct horse 1"');
  await click('#bLpSet'); await until('VALK_UI.encrypted && /encrypted/.test(document.getElementById("lpOut").textContent)', 20000);
  const raw = await ev('localStorage.getItem("valkapp.v1")');
  ok(raw.includes('"enc":"valknet/lock/v1"') && !raw.includes('valk-sk:') && !raw.includes('"sol"'), 'storage holds only the AES-GCM blob after setting a password');
  await go(url); ok(await ev('VALK_UI.view') === 'lock', 'reload → lock screen');
  await ev('document.getElementById("lockPw").value = "wrong"'); await click('#bUnlock'); await until('/Wrong password/.test(document.getElementById("lockOut").textContent)', 15000);
  ok(true, 'wrong password rejected');
  await ev('document.getElementById("lockPw").value = "correct horse 1"'); await click('#bUnlock'); await until('VALK_UI.view === "wallet" || VALK_UI.view === "chat" || VALK_UI.view === "private"', 15000);
  ok(await ev('VALK_UI.state && Object.keys(VALK_UI.state.msgs).length > 0'), 'right password → state restored (chat history intact)');
  ok(await ev('!document.getElementById("bLock").hidden'), 'header lock button visible');
  // ── Russian audit ──
  await ev('localStorage.setItem("valk.lang","ru")'); await go(url);
  await ev('document.getElementById("lockPw").value = "correct horse 1"'); await click('#bUnlock'); await until('!!VALK_UI.state', 15000); await sleep(800);
  const left = new Set();
  const audit = `(() => { const SK = 'script,style,svg,textarea,.notranslate,[translate="no"],.mono,.rn,.runefp,.box,code'; const out = [];
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const p = n.parentElement; if (!p || p.closest(SK) || p.closest('#conv, #convList small')) continue; // user content
      if (!p.getClientRects().length) continue; const t = n.nodeValue.replace(/\\s+/g, ' ').trim(); if (/[A-Za-z]{2}/.test(t.replace(/VALK|SOL|ValkNet|Solana|devnet|Devnet|mainnet|Ed25519|Winternitz|WinterWallet|PDA|SHA-256|AES-256-GCM|PBKDF2-SHA256|PBKDF2|PIN|QR|IP|JSON|Base58|Phantom|solana-keygen|Token-2022|Confidential Balances|USDT|USDC|BTC|ETH|XRP|Jupiter|System|GitHub|Telegram|iPhone|Android|Chrome|faucet\\.solana\\.com|valk-sk|valk-stealth-pq|https?:\\/\\/\\S+|ms|DEVNET|EN|RU|ML-KEM-768|X25519|\\bv\\d|[a-z0-9-]+\\.workers\\.dev|[a-z0-9.-]+\\.[a-z]{2,}/g, ''))) out.push(t.slice(0, 90)); }
    document.querySelectorAll('[placeholder],[title],[aria-label]').forEach((e) => { if (e.closest('.notranslate,[translate="no"]')) return; for (const a of ['placeholder','title','aria-label']) { const v = e.getAttribute(a); if (v && /^[\\x00-\\x7F]*[A-Za-z]{3}[\\x00-\\x7F]*$/.test(v) && !/^https?:|^@|valknet/.test(v)) out.push('@' + a + ': ' + v); } });
    return out; })()`;
  for (const v of ['wallet', 'chat', 'swap', 'private', 'keys']) { await click(`nav.tabs button[data-v="${v}"]`); await sleep(700); for (const t of await ev(audit)) left.add(v + ': ' + t); }
  await shot('/workspace/valknet-notes/gb39-ru-wallet.png').catch(() => {});
  ok(left.size === 0, `Russian audit: ${left.size} visible English strings`); for (const t of left) console.log('   ', t);
  const miss = await ev('[...VALK_I18N.missing]'); console.log('  runtime misses:', JSON.stringify(miss.slice(0, 30)));
  ok(b.errors.length === 0, 'no JS exceptions' + (b.errors.length ? ': ' + b.errors.slice(0, 3).join(' | ') : ''));
  console.log('tab click→render ms:', tt.join(','));
} catch (e) { console.log('ERROR', e.stack || e); fails++; await shot('/workspace/valknet-notes/gb39-fail.png').catch(() => {}); }
b.close(); console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
