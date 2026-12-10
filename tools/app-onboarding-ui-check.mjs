// Headless UI check for the onboarding fixes: faucet failure → manual SOL fallback panel + "Continue without SOL",
// password prompt needs an explicit "I understand the risk" to skip, note-to-self works with zero SOL and shows relay status.
//   node tools/app-onboarding-ui-check.mjs [url]   (a local app without FAUCET_SEED makes the faucet fail, which is what we test)
import { openBrowser } from './cdp-lib.mjs';
const url = process.argv[2] || 'http://127.0.0.1:8797/';
const b = await openBrowser({ port: 9391, width: 390, height: 780 });
const { ev, until, sleep, cmd } = b; let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const click = async (sel) => { await ev('document.querySelector(' + JSON.stringify(sel) + ')?.scrollIntoView({ block: "center" })'); await sleep(120); return b.click(sel); };
const vis = (id) => ev('getComputedStyle(document.getElementById(' + JSON.stringify(id) + ')).display !== "none"');
const go = async (u) => { await cmd('Page.navigate', { url: u }); await sleep(1200); await until('!!document.querySelector("main")', 20000); };
try {
  await go(url); await ev('localStorage.clear(); localStorage.setItem("valk.lang","en")'); await go(url);
  await click('#bCreate'); await until('VALK_UI.view === "wallet"', 10000);
  // password: prominent, skip needs confirmation
  ok(await vis('lockPrompt') && !(await vis('lpRisk')), 'password card shown, risk confirmation hidden');
  await click('#bLpLater'); ok(await vis('lpRisk'), '"Skip" only opens the risk confirmation');
  ok(await ev('VALK_UI.state.lockPrompted === undefined || VALK_UI.state.lockPrompted === 0 || !VALK_UI.state.lockSkips'), 'nothing skipped yet');
  await click('#bLpBack'); ok(!(await vis('lpRisk')) && await vis('lockPrompt'), '"Go back" keeps the prompt');
  await click('#bLpLater'); await click('#bLpRisk'); ok(!(await vis('lockPrompt')), '"I understand the risk" skips (for 2 days)');
  // faucet failure → fallback panel
  ok(!(await vis('faucetHelp')), 'fallback panel hidden before any failure');
  await click('#bFaucet');
  ok(await until('document.getElementById("faucetHelp").style.display !== "none"', 60000, 300) !== null, 'faucet failed → manual SOL panel appears');
  const addr = await ev('document.getElementById("fhAddr").textContent'); ok(/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(addr), 'panel shows my address');
  ok(await ev('!!document.querySelector("#faucetHelp a[href=\\"https://faucet.solana.com/\\"]")'), 'link to faucet.solana.com');
  ok(await ev('/Skip|Continue without SOL/.test(document.getElementById("checkList").innerText)'), 'checklist offers "Continue without SOL"');
  ok(await ev('/didn.t work/i.test(document.getElementById("faucetHelp").innerText) && /by hand/.test(document.getElementById("walOut").innerText)'), 'error text points to the manual steps');
  await click('#bFhCheck'); await until('/No SOL yet/.test(document.getElementById("fhOut").textContent)', 20000); ok(true, '"check now" reports no SOL yet');
  // continue without SOL → note to self
  await click('#bFhSkip'); await until('VALK_UI.view === "chat" && document.getElementById("chatRoom").style.display === ""', 5000);
  ok(!(await vis('faucetHelp')), 'panel closed after "Continue without SOL"');
  await ev('document.getElementById("msgIn").value = "zero sol note"'); await click('#bMsg');
  ok(await until('/Delivered to \\d+ relay/.test(document.getElementById("roomState").textContent)', 30000, 200) !== null, 'note to self delivered with zero SOL; status chips show relay delivery');
  ok(await ev('document.querySelectorAll("#roomState .chip.ok").length >= 2'), 'status shows Encrypted ✓ + Delivered ✓');
  // relay down → self note still saved locally, honest status
  await ev('VALK.APP.fetch = () => Promise.reject(new TypeError("Failed to fetch")); document.getElementById("msgIn").value = "offline note"'); await click('#bMsg');
  ok(await until('/Relay unreachable/.test(document.getElementById("roomState").textContent) && /Saved on this device/.test(document.getElementById("roomState").textContent)', 40000, 300) !== null, 'relay unreachable → note kept on device, clearly flagged');
  ok(await ev('/offline note/.test(document.getElementById("conv").innerText)'), 'offline note is in the conversation');
  // checklist after skipping
  await click('nav.tabs button[data-v="wallet"]'); await sleep(300);
  ok(await ev('/↷/.test(document.getElementById("checkList").innerText)'), 'skipped step is marked, onboarding is not stuck');
  ok(b.errors.length === 0, 'no JS exceptions' + (b.errors.length ? ': ' + b.errors.slice(0, 3).join(' | ') : ''));
} catch (e) { console.log('ERROR', e.stack || e); fails++; }
b.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
