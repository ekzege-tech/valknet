// Headless check: home-screen “Note to self” one-tap card → decrypted note + collapsible encrypted (base64) view + relay status.  node tools/app-selfnote-ui-check.mjs [url]
import { openBrowser } from './cdp-lib.mjs';
const url = process.argv[2] || 'http://127.0.0.1:8797/';
const b = await openBrowser({ port: 9396, width: 390, height: 780 });
const { ev, until, sleep, cmd } = b; let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const click = async (sel) => { await ev('document.querySelector(' + JSON.stringify(sel) + ')?.scrollIntoView({ block: "center" })'); await sleep(120); return b.click(sel); };
const go = async (u) => { await cmd('Page.navigate', { url: u }); await sleep(1500); await until('!!document.querySelector("main")', 20000); };
try {
  await go(url); await ev('localStorage.clear(); localStorage.setItem("valk.lang","ru")'); await go(url);
  await click('#bCreate'); await until('VALK_UI.view === "wallet"', 10000);
  ok(await ev('getComputedStyle(document.getElementById("selfNoteCard")).display !== "none" && /себе/i.test(document.getElementById("selfNoteCard").innerText)'), 'RU: home card “Заметка себе” is visible');
  ok(await ev('(() => { const a = document.getElementById("selfNoteCard"), c = document.getElementById("checkCard"); return !!(a.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING); })()'), 'card sits above the getting-started checklist');
  await ev('document.getElementById("snIn").value = "привет себе"');
  await click('#bSnSend');
  ok(await until('document.getElementById("snResult").style.display !== "none" && /Доставлено на релеев|Релей недоступен/.test(document.getElementById("snStatus").textContent)', 40000, 250) !== null, 'result shown with relay status: ' + await ev('document.getElementById("snStatus").textContent'));
  ok(await ev('document.getElementById("snPlain").textContent') === 'привет себе', 'decrypted note equals what was sent');
  ok(await ev('!document.getElementById("snEnc").open'), 'encrypted view is collapsed by default');
  await click('#snEnc summary');
  const cip = await ev('document.getElementById("snCipher").textContent');
  ok(/^[A-Za-z0-9+/=]{100,121}…$/.test(cip), 'encrypted view: truncated base64 (' + cip.length + ' chars)');
  ok(await ev('/Как это выглядит зашифрованным/.test(document.querySelector("#snEnc summary").textContent)'), 'RU summary “Как это выглядит зашифрованным”');
  // one tap with empty input → default note
  await ev('document.getElementById("snIn").value = ""'); await click('#bSnSend');
  ok(await until('/Привет от меня/.test(document.getElementById("snPlain").textContent)', 40000, 250) !== null, 'empty input → one tap sends the default note');
  ok(await ev('Object.values(VALK_UI.state.msgs).flat().filter(m => m.k === "msg").length') >= 1, 'notes stored in the self chat');
  await click('#bSnOpen'); ok(await until('VALK_UI.view === "chat" && document.getElementById("chatRoom").style.display === ""', 5000) !== null, '“Open the chat with myself” opens the self chat');
  await ev('document.getElementById("msgIn").value = "из чата"'); await click('#bMsg');
  ok(await until('/Доставлено на релеев|Релей недоступен/.test(document.getElementById("roomState").textContent)', 40000, 250) !== null, 'chat-room send still shows relay status');
  ok(b.errors.length === 0, 'no JS exceptions' + (b.errors.length ? ': ' + b.errors.slice(0, 3).join(' | ') : ''));
} catch (e) { console.log('ERROR', e.stack || e); fails++; }
b.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
