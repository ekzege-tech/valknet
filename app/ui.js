'use strict';
// ValkNet App UI — uses globals from app/core.js. All keys stay in localStorage on this device.
(function () {
const V = globalThis.VALK, $ = (id) => document.getElementById(id);
const KEY = 'valkapp.v1';
let S = null, ID = null, KP = null, ME = null, room = null, pollT = null, busy = false, pending = null; // pending = link opened before/after login
const esc = (x) => String(x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
let toastT; const toast = (m) => { const e = $('toast'); e.textContent = m; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2600); };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Storage is full or blocked'); } };
const copy = async (s) => { try { await navigator.clipboard.writeText(s); } catch (_) { const x = document.createElement('textarea'); x.value = s; document.body.appendChild(x); x.select(); document.execCommand('copy'); x.remove(); } toast('Copied'); };
const share = async (text, url) => { if (navigator.share) { try { await navigator.share({ title: 'ValkNet', text, url }); return; } catch (_) { return; } } copy(url || text); };
const fmt = (b, d = 9) => { const s = V.fromBase(String(b), d); const [i, f = ''] = s.split('.'); return i + (f ? '.' + f.slice(0, 4) : ''); };
const origin = () => location.origin;
const myName = () => (S && S.name) || '';
const inviteLink = () => V.makeLink(origin(), { type: 'invite', id: ME.id, name: myName() });
const set = (el, html, cls) => { el.innerHTML = html; el.className = 'out' + (cls ? ' ' + cls : ''); };
const spin = (t) => `<span class="spin"></span>${esc(t)}`;
const txLink = (sig) => `<a href="${V.explorerTx(sig)}" target="_blank" rel="noopener" class="mono">${sig.slice(0, 18)}…</a>`;
const Q = (t) => `<span class="q" role="button" tabindex="0" aria-label="What is this?">?<i>${esc(t)}</i></span>`;
const errMsg = (e) => { const m = String(e && e.message || e);
  if (/faucet is closed|410/i.test(m)) return 'The public SOL tap is closed. Your address was copied — paste it at faucet.solana.com.';
  if (/Not enough|24 h|limit reached|empty right now|used up|already claimed|budget|daily|too large|too small|rejected|Mainnet|don’t have enough/i.test(m)) return m;
  if (/429/.test(m)) return 'The network is busy right now. Please try again in a minute.';
  if (/insufficient|lamports|custom program error: 0x1\b|InvalidAccountForFee|AccountNotFound/i.test(m)) return 'Not enough balance for this transfer plus the small network fee. Tap “Get free test tokens” first.';
  if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return 'No connection. Check your internet and try again.';
  if (/relay HTTP|relay offline/i.test(m)) return 'The message server isn’t answering. Please try again shortly.';
  if (/blockhash/i.test(m)) return 'The network was slow — please try again.';
  return m; };
function qrSvg(text) { try { const q = qrcode(0, 'M'); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); } catch (_) { return '<span class="mut">QR too large</span>'; } }

// ── tooltips: "?" bubbles (text lives in the DOM so auto-translate covers it) ──
(() => {
  const tip = $('tip'); let cur = null;
  const hide = () => { tip.style.display = 'none'; cur = null; };
  const showFor = (q) => {
    if (cur === q) return hide(); cur = q; tip.innerHTML = q.querySelector('i').innerHTML; tip.style.display = 'block';
    const r = q.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
    tip.style.top = (r.bottom + h + 14 < innerHeight ? r.bottom + 8 : Math.max(8, r.top - h - 8)) + 'px';
  };
  document.addEventListener('click', (e) => { const q = e.target.closest && e.target.closest('.q'); if (q) { e.preventDefault(); e.stopPropagation(); showFor(q); } else hide(); }, true);
  document.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('q')) { e.preventDefault(); showFor(e.target); } if (e.key === 'Escape') hide(); });
  addEventListener('scroll', hide, { passive: true });
})();

// ── state ──
let MV = null; // the user's main WinterWallet vault (all funds live here); KP is only the Ed25519 fee payer
const saveVault = () => save();
function load() { try { S = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (_) { S = null; } if (S && S.sk) unlock(); }
function fresh(skStr, solSecret) {
  const sk = skStr ? V.secretFrom(skStr) : V.rnd(32), kp = solSecret ? V.parseSolanaSecret(solSecret) : V.edKeypair(V.rnd(32));
  S = { v: 1, sk: V.secretOf(sk), sol: V.b58enc(kp.secretKey), contacts: {}, msgs: {}, cheques: [], ttl: {}, cursor: 0, created: Date.now(), name: '', prog: {} };
  save(); unlock();
}
function unlock() {
  const sk = V.secretFrom(S.sk); KP = V.parseSolanaSecret(S.sol); ID = { sk, pk: V.pubFromPriv(sk) };
  ME = V.myContact(sk); MV = V.mainVaultOf(sk); S.vault ||= { pos: 1, pending: null }; S.contacts ||= {}; S.msgs ||= {}; S.cheques ||= []; S.ttl ||= {}; S.cursor ||= 0; S.prog ||= {}; S.name ||= '';
  S.relays ||= []; S.fanout ||= 3; S.seen ||= {}; if (S.receipts === undefined) S.receipts = true;
  V.APP.homeUrl = location.origin; V.APP.custom = S.relays.slice(); V.APP.fanout = S.fanout; V.APP.receipts = !!S.receipts;
  S.cursors ||= { [V.APP.homeUrl]: S.cursor || 0 };
  V.dirPut(ME.meta).then(() => { S.dirOk = true; save(); }).catch(() => {});
  V.loadRegistry().catch(() => null).then(() => { V.dirPutAll(ME.meta).catch(() => {}); checkRelays(); });
}
// ── relays (open relay network) ──
async function checkRelays() { await Promise.all(V.relayPool().map((u) => V.relayCheck(u))); renderRelays(); }
function renderRelays() {
  if (!$('relayList') || !V.APP.homeUrl) return;
  const pool = V.relayPool(), reg = new Map(V.APP.registry.map((r) => { try { return [V.normRelayUrl(r.url), r]; } catch (_) { return ['', r]; } }));
  const picks = new Set(V.pickRelays(ME ? ME.mbox : '', pool, V.APP.fanout).filter((r) => r.primary).map((r) => V.relayKey(r.url)));
  let up = 0;
  $('relayList').innerHTML = pool.map((u) => {
    const k = V.relayKey(u), h = V.APP.health[k] || {}, r = reg.get(k) || {}, custom = S.relays.includes(k);
    if (h.ok) up++;
    const name = u === '' ? 'Home relay (this app)' : (h.name || r.name || new URL(k).host);
    const st = h.ok === undefined ? 'checking' : h.ok ? `${h.ms} ms${h.version ? ' · ' + (h.version === 'legacy' ? 'legacy' : 'v' + esc(h.version)) : ''}` : 'unreachable';
    return `<div class="rl"><span class="${h.ok === undefined ? 'dotwait' : h.ok ? 'dotok' : 'dotbad'}"></span><div><b>${esc(name)}</b>${picks.has(k) ? ' <span class="pill">sending</span>' : ''}${custom ? ' <span class="pill">yours</span>' : ''}<br><span class="mono" style="font-size:11px;color:var(--mut)">${esc(new URL(k).host)}</span></div><small>${st}</small>${custom ? `<button class="sm" data-rm="${esc(k)}" aria-label="Remove relay">✕</button>` : ''}</div>`;
  }).join('');
  $('relaySum').textContent = `${up} of ${pool.length} online`;
  for (const b of $('relayList').querySelectorAll('[data-rm]')) b.onclick = () => { S.relays = S.relays.filter((x) => x !== b.dataset.rm); V.APP.custom = S.relays.slice(); save(); renderRelays(); toast('Relay removed'); };
  $('fanoutSel').value = String(S.fanout); $('receiptChk').checked = !!S.receipts;
}
$('bRelayAdd').onclick = async () => {
  let url; try { url = V.normRelayUrl($('relayUrl').value); } catch (e) { return set($('relayOut'), 'That doesn’t look like a relay address (it should start with https://).', 'err'); }
  if (V.relayPool().some((u) => V.relayKey(u) === url)) return set($('relayOut'), 'That relay is already in your list.', 'mut');
  set($('relayOut'), spin('Checking the relay…'), 'mut');
  const h = await V.relayCheck(url);
  if (!h.ok) return set($('relayOut'), 'Couldn’t reach a ValkNet relay there: ' + esc(h.err || 'no answer'), 'err');
  S.relays.push(url); V.APP.custom = S.relays.slice(); save(); $('relayUrl').value = ''; renderRelays();
  set($('relayOut'), `Added ${esc(new URL(url).host)} (${h.ms} ms). New messages also go through it.`, 'ok');
};
$('bRelayCheck').onclick = async () => { set($('relayOut'), spin('Checking relays…'), 'mut'); await V.loadRegistry().catch(() => null); await checkRelays(); set($('relayOut'), $('relaySum').textContent, 'mut'); };
$('fanoutSel').onchange = () => { S.fanout = Number($('fanoutSel').value) || 3; V.APP.fanout = S.fanout; save(); renderRelays(); };
$('receiptChk').onchange = () => { S.receipts = $('receiptChk').checked; V.APP.receipts = S.receipts; save(); };
const mark = (k) => { if (S && !S.prog[k]) { S.prog[k] = Date.now(); save(); } };

// ── navigation ──
function show(v) {
  if (!S && v !== 'invite') v = 'start';
  document.querySelectorAll('.view').forEach((e) => e.classList.toggle('on', e.id === 'v-' + v));
  document.querySelectorAll('nav.tabs button').forEach((b) => b.classList.toggle('on', b.dataset.v === v));
  if (v === 'chat') $('dotChat').style.display = 'none';
  document.querySelector('nav.tabs').style.display = S ? '' : 'none';
  if (v === 'wallet') renderWallet(); if (v === 'swap') renderSwap(); if (v === 'chat') renderChat(); if (v === 'private') renderCheques(); if (v === 'keys') renderKeys();
  window.scrollTo(0, 0);
}
document.querySelectorAll('nav.tabs button').forEach((b) => b.onclick = () => { if (b.dataset.v !== 'chat') room = null; show(b.dataset.v); });

// ── onboarding ──
$('bCreate').onclick = () => { fresh(); toast('Your vault is ready'); afterLogin(); };
$('impFile').onchange = async (e) => { const f = e.target.files[0]; if (f) $('impId').value = await f.text(); };
$('bImport').onclick = () => {
  try {
    const t = $('impId').value.trim(), sol = $('impSol').value.trim();
    if (t.startsWith('{')) { const b = JSON.parse(t); if (b.app !== 'valknet' || !b.sk || !b.sol) throw new Error('That doesn’t look like a ValkNet backup file'); fresh(b.sk, b.sol); Object.assign(S, { contacts: b.contacts || {}, msgs: b.msgs || {}, cheques: b.cheques || [], ttl: b.ttl || {}, name: b.name || '', prog: b.prog || {}, vault: b.vault || { pos: 1, pending: null } }); save(); }
    else if (t.startsWith('valk-sk:')) fresh(t, sol || null);
    else if (!t && sol) fresh(null, sol);
    else throw new Error('Paste a backup file’s contents or a key that starts with valk-sk:');
    afterLogin();
  } catch (e) { set($('impOut'), esc(e.message), 'bad'); }
};
$('bToRestore').onclick = () => { show('start'); const d = document.querySelector('#v-start details'); if (d) { d.open = true; d.scrollIntoView(); } };
function afterLogin() { show('wallet'); startPoll(); if (!consumeLink()) { const p = S.prog; if (!p.welcomed) { p.welcomed = Date.now(); save(); } } }
// An invited visitor (opened a friend's link without a vault): one tap creates the vault, grabs free tokens and opens the chat.
$('bJoin').onclick = async (e) => {
  e.target.disabled = true; const out = $('joinOut'); set(out, spin('Creating your vault…'), 'mut');
  try {
    fresh(); startPoll(); show('wallet');
    getTokens(null, null, true).catch(() => {});
    consumeLink();
  } catch (er) { set(out, esc(errMsg(er)), 'bad'); e.target.disabled = false; }
};

// ── getting-started checklist ──
function steps() {
  const hasValk = S.lastBal && BigInt(S.lastBal.valk) > 0n;
  return [
    { k: 'vault', done: true, t: 'Create your wallet', d: 'Done — it lives only on this device.' },
    { k: 'tokens', done: !!S.prog.tokens || hasValk, t: 'Get free test tokens', d: 'Practice VALK + a little SOL for fees. One tap.', btn: 'Get tokens', act: () => getTokens($('bFaucet'), $('walOut')) },
    { k: 'pay', done: !!S.prog.pay || S.cheques.some((c) => c.status === 'claimed'), t: 'Send a private payment', d: 'Pay a friend — or try it on yourself first.', btn: 'Try it', act: () => paySelf() },
    { k: 'chat', done: !!S.prog.chat, t: 'Start an encrypted chat', d: 'Invite a friend, or message yourself to see how it works.', btn: 'Open chat', act: () => { room = null; show('chat'); } },
  ];
}
function renderChecklist() {
  const st = steps(), n = st.filter((x) => x.done).length, nextIdx = st.findIndex((x) => !x.done);
  $('checkCount').textContent = `${n} / ${st.length}`; $('checkBar').style.width = (n / st.length * 100) + '%';
  $('checkList').innerHTML = st.map((x, i) => `<li class="${x.done ? 'done' : ''}${i === nextIdx ? ' next' : ''}"><span class="ck">${x.done ? '✓' : i + 1}</span><div class="t"><b>${esc(x.t)}</b><small>${esc(x.d)}</small></div>${!x.done && i === nextIdx ? `<button class="sm pri" data-step="${i}">${esc(x.btn)}</button>` : ''}</li>`).join('');
  $('checkList').querySelectorAll('[data-step]').forEach((b) => b.onclick = () => st[+b.dataset.step].act());
  const all = n === st.length; $('checkCard').style.display = all && S.prog.checkHidden ? 'none' : '';
  if (all && !S.prog.checkHidden) { S.prog.checkHidden = Date.now(); save(); }
  $('dotKeys').style.display = all && !S.prog.backup ? 'block' : 'none';
}

// ── wallet ──
let migrating = false;
async function refreshBal() {
  $('lExplorer').href = V.explorerAddr(MV.address);
  try {
    const [v, k] = await Promise.all([V.mainVaultBalances(ID.sk), V.getBalances(KP.address)]);
    $('balSol').textContent = fmt(v.sol); $('balValk').textContent = fmt(v.valk, v.decimals); $('balFee').textContent = fmt(k.lamports);
    S.lastBal = { sol: String(v.sol), valk: String(v.valk), fee: String(k.lamports), feeValk: String(k.valk) }; save(); renderChecklist();
    const loose = k.valk > 0n || k.lamports > V.FEE_TARGET + 3000000n;
    $('migLine').innerHTML = loose ? (k.lamports >= 6000000n ? ' · moving funds from the fee key into your vault…' : ` · <b>${esc(fmt(k.valk))} VALK</b> is still on the Ed25519 key — it moves into your vault once the key has ~0.006 SOL for the one-time vault setup.`) : '';
    if (loose && k.lamports >= 6000000n && !migrating) migrate().catch(() => {});
    return { vault: v, fee: k };
  } catch (e) { if (S.lastBal) { $('balSol').textContent = fmt(S.lastBal.sol); $('balValk').textContent = fmt(S.lastBal.valk); $('balFee').textContent = fmt(S.lastBal.fee || '0'); } set($('walOut'), 'You appear to be offline — showing your last known balance.', 'mut'); return null; }
}
/** Older wallets kept VALK/SOL on the Ed25519 key: move it all into the vault (automatic once there is SOL for the setup). */
async function migrate() {
  migrating = true;
  try { const r = await V.migrateToVault(KP, ID.sk); if (r.txs.length) { toast('Moved your funds into your quantum vault'); set($('walOut'), `✔ Your funds now live in your quantum vault (${esc(fmt(r.valk))} VALK${r.sol > 0n ? ', ' + esc(fmt(r.sol)) + ' SOL' : ''}). ${r.txs.map(txLink).join(' ')}`, 'ok'); } }
  finally { migrating = false; }
  return refreshBal();
}
/** Make sure the main vault exists and the fee key has SOL (refilled from the vault when low). */
async function vaultReady() {
  const k = await V.getBalances(KP.address);
  if (!S.vaultInit) { if (!(await V.vaultAccount(MV.address))) { if (k.lamports < 3600000n) throw new Error('Your fee key needs about 0.004 practice SOL to set up your vault once — tap “Get free test tokens” (it includes some).'); }
    await V.ensureMainVault(ID.sk, KP); S.vaultInit = Date.now(); save(); }
  if (k.valk > 0n && k.lamports >= 6000000n && !migrating) await migrate();
  await V.topUpFeeKey(ID.sk, S.vault, KP, { persist: saveVault }).catch(() => null);
}
let sendMode = 'stealth', rcvMode = 'contact';
// Hybrid Ed25519 + ML-DSA-65 envelope signing: send my public key until the contact acknowledges it, pin theirs on first sight.
const MY_SIG = () => V.sigIdOf(ID.sk);
function sigOptsFor(cid) { const c = S.contacts[cid] || {}; return { peerSigH: c.sigH ? V.unhex(c.sigH) : null, includePk: !c.pkAck }; }
const pinnedPk = (h) => { for (const c of Object.values(S.contacts)) if (c.sigH === h && c.sigPk) return c.sigPk; return null; };
const partyOf = (route, sigHHex) => (sigHHex ? { ...route, sigH: V.unhex(sigHHex) } : route);
function renderWallet() {
  renderChecklist(); refreshBal(); fillContactSelect();
  const st = sendMode === 'stealth', conf = sendMode === 'confidential';
  $('sendStealthHint').style.display = st ? '' : 'none';
  $('sendPublicHint').style.display = sendMode === 'public' ? '' : 'none';
  $('sendConfHint').style.display = conf ? '' : 'none';
  $('sendFields').style.display = conf ? 'none' : '';
  $('memo').style.display = st ? '' : 'none'; $('bPaySelf').style.display = st ? '' : 'none'; $('vaultRow').style.display = st ? '' : 'none';
  $('asset').disabled = st; if (st) $('asset').value = 'valk';
  $('toLbl').textContent = st ? 'Who gets it?' : 'Recipient wallet address';
  $('toAddr').placeholder = st ? '…or paste a friend’s ValkNet link or pay link' : 'Solana wallet address (or scan a QR)';
  $('toContact').style.display = st ? '' : 'none';
  const v = rcvMode === 'contact' ? inviteLink() : KP.address;
  $('rcvLbl').textContent = rcvMode === 'contact' ? 'Share this link or QR. Each payment lands in a fresh quantum-resistant vault only you can open, so nobody can link payments to you.' : 'Your fee key’s regular (Ed25519) address, for wallets outside ValkNet. Anything that arrives here is moved into your quantum vault automatically. Payments to it are visible to everyone on the blockchain.';
  $('rcvVal').textContent = v; $('rcvQr').innerHTML = qrSvg(v);
  $('reqBox').style.display = rcvMode === 'contact' ? '' : 'none';
  renderPayReq();
}
function fillContactSelect() {
  const sel = $('toContact'), cur = sel.value; sel.innerHTML = '<option value="">— choose a friend —</option>';
  Object.entries(S.contacts).filter(([, c]) => c.meta).forEach(([id, c]) => { const o = document.createElement('option'); o.value = id; o.textContent = (c.name || 'Friend') + ' · ' + c.fp; sel.appendChild(o); });
  sel.value = cur;
}
document.querySelectorAll('#sendMode button').forEach((b) => b.onclick = () => { sendMode = b.dataset.m; document.querySelectorAll('#sendMode button').forEach((x) => x.classList.toggle('on', x === b)); renderWallet(); });
document.querySelectorAll('#rcvMode button').forEach((b) => b.onclick = () => { rcvMode = b.dataset.m; document.querySelectorAll('#rcvMode button').forEach((x) => x.classList.toggle('on', x === b)); renderWallet(); });
$('bRcvCopy').onclick = () => copy($('rcvVal').textContent);
$('bRcvShare').onclick = () => rcvMode === 'contact' ? share('Message me or pay me privately on ValkNet (practice network)', inviteLink()) : copy(KP.address);
$('bRefresh').onclick = () => { set($('walOut'), ''); refreshBal(); };
$('bAirdrop').onclick = async () => { await copy(KP.address); window.open('https://faucet.solana.com/', '_blank', 'noopener'); set($('walOut'), 'Your address is copied. Paste it at <a href="https://faucet.solana.com/" target="_blank" rel="noopener">faucet.solana.com ↗</a> (choose “devnet”), then tap Refresh.', 'mut'); };

/** Free test tokens: fee-sponsored (needs 0 SOL). Falls back to the user-pays tap if sponsoring is used up and the user has some SOL. */
async function getTokens(btn, out, quiet) {
  if (btn) btn.disabled = true; if (out) set(out, spin('Getting your free test tokens… (about 10 seconds)'), 'mut');
  try {
    let r;
    try { r = await V.requestSponsored(KP, MV.address); } // VALK lands straight in the vault's token account
    catch (e) {
      if (e.code !== 'SPONSOR_OUT') throw e;
      const b = await V.getBalances(KP.address); if (b.lamports < 2500000n) throw new Error('Free fee sponsoring is used up for today. Get a little practice SOL at faucet.solana.com (tap “Need more practice SOL?”), then try again.');
      r = await V.requestFaucet(KP);
    }
    await vaultReady().catch(() => {});
    mark('tokens'); if (out) set(out, `✔ You received ${fmt(r.amount)} free test VALK${r.sponsored ? ' and a little SOL for fees' : ''}. ${txLink(r.signature)}`, 'ok'); else toast('Free test tokens received'); refreshBal();
  } catch (er) { if (out) set(out, esc(errMsg(er)), 'bad'); else toast(errMsg(er)); throw er; }
  finally { if (btn) btn.disabled = false; }
}
$('bFaucet').onclick = () => getTokens($('bFaucet'), $('walOut')).catch(() => {});

// ── Swap to VALK (devnet demo) ──
const swTokens = () => V.swapNet().tokens;
const swHave = (b, t) => t.native ? b.lamports : b.valk;
function swQuoteText() {
  const sym = $('swSym').value, t = swTokens()[sym]; if (!t) return;
  try { const a = $('swAmt').value.trim(); if (!a) { $('swQuote').textContent = `Demo rate: 1 ${sym} = ${t.rate} VALK (made-up number, not a market price).`; return; }
    const q = V.swapQuote(sym, V.toBase(a, t.decimals)); $('swQuote').textContent = `Your vault gets about ${fmt(q.out)} VALK at the demo rate 1 ${sym} = ${t.rate} VALK (made-up number, not a market price).`; }
  catch (e) { $('swQuote').textContent = /too large/.test(e.message) ? e.message : /amount/.test(e.message) ? 'Enter a valid amount, like 5 or 0.01' : e.message; }
}
function swSync() {
  const t = swTokens()[$('swSym').value];
  $('bSwapClaim').style.display = t && t.native ? 'none' : '';
  const h = $('swSolHint'); if (h) h.style.display = t && t.native ? '' : 'none';
  swQuoteText();
}
async function renderSwap() {
  const sel = $('swSym'); if (!sel.options.length) Object.entries(swTokens()).forEach(([s, t]) => { const o = document.createElement('option'); o.value = s; o.textContent = s; o.title = t.name; sel.appendChild(o); });
  swSync();
  try { const rows = await Promise.all(Object.entries(swTokens()).map(async ([s, t]) => { const b = await V.getBalances(KP.address, t.native ? undefined : t.mint); return `${s}: <b>${esc(fmt(swHave(b, t), t.decimals))}</b>`; }));
    const v = await V.mainVaultBalances(ID.sk); $('swapBals').innerHTML = `ᛟ Vault VALK: <b>${esc(fmt(v.valk))}</b> · ᛟ Vault SOL: <b>${esc(fmt(v.sol))}</b> · fee key ` + rows.join(' · '); } catch (_) {}
}
$('swSym').onchange = swSync; $('swAmt').oninput = swQuoteText;
$('bSwapMax').onclick = async () => { const sym = $('swSym').value, t = swTokens()[sym]; try { const have = t.native ? (await V.mainVaultBalances(ID.sk)).sol : swHave(await V.getBalances(KP.address, t.mint), t); $('swAmt').value = V.fromBase(have.toString(), t.decimals); swQuoteText(); } catch (_) {} };
async function swapAction(kind) {
  const out = $('swapOut'); if (busy) return; busy = true; $('bSwap').disabled = $('bSwapClaim').disabled = true;
  try {
    const sym = $('swSym').value, t = swTokens()[sym];
    if (kind === 'claim') { if (t.native) throw new Error('SOL is not claimed here. Get practice SOL at faucet.solana.com (choose devnet), then swap it.'); set(out, spin(`Getting free test ${sym}… (about 10 seconds)`), 'mut'); const r = await V.requestTestToken(KP, sym); set(out, `✔ You received ${esc(fmt(r.amount, t.decimals))} free test ${esc(sym)}. ${txLink(r.signature)}`, 'ok'); }
    else {
      const a = V.toBase($('swAmt').value.trim(), t.decimals); set(out, spin('Swapping… (about 10 seconds)'), 'mut'); await vaultReady();
      if (t.native) { // the swap's SOL leg is signed by the fee key: move exactly that much out of the vault to it first
        const k = await V.getBalances(KP.address), need = BigInt(a) + 10000n;
        if (k.lamports < need + 3000000n) await V.vaultWithdrawExternal(ID.sk, S.vault, KP, KP.address, need, { asset: 'sol', persist: saveVault });
      }
      const r = await V.swapToValk(KP, sym, a, MV.address); set(out, `✔ Swapped ${esc($('swAmt').value.trim())} ${esc(sym)} for ${esc(fmt(r.amount))} test VALK, delivered into your quantum vault (demo rate, not real money). ${txLink(r.signature)}`, 'ok'); $('swAmt').value = ''; }
    renderSwap(); refreshBal();
  } catch (er) { set(out, esc(/amount/.test(er.message) && !/Not enough|enough/.test(er.message) ? 'Enter a valid amount, like 5 or 2.5' : errMsg(er)), 'bad'); }
  busy = false; $('bSwap').disabled = $('bSwapClaim').disabled = false;
}
$('bSwap').onclick = () => swapAction('swap'); $('bSwapClaim').onclick = () => swapAction('claim');

async function resolveContact(input) {
  const s = String(input || '').trim(); if (!s) throw new Error('Choose a friend or paste their ValkNet link');
  if (s.startsWith('valk-stealth-pq:')) return V.parseContact(s);
  const l = V.parseLink(s.includes('#') ? s.slice(s.indexOf('#')) : '#c=' + s.replace(/^.*[=\/]/, ''));
  const id = l ? l.id : (/^[0-9a-f]{32}$/.test(s) ? s : null);
  if (id) { if (id === ME.id) return V.parseContact(ME.meta); if (S.contacts[id] && S.contacts[id].meta) return V.parseContact(S.contacts[id].meta); return V.dirGetAny(id); }
  throw new Error('That doesn’t look like a ValkNet link. Ask your friend to share their invite link from the Chat tab.');
}
async function doSend(c, amt, memo, out) {
  set(out, spin('Paying from your quantum vault into a fresh vault only they can open… (about 20 seconds)'), 'mut');
  await vaultReady();
  const r = await V.vaultPay(ID.sk, S.vault, KP, c.meta, amt, memo, { persist: saveVault });
  let delivered = false;
  try { await V.sendEnvelope({ k: 'cheque', note: r.note, f: ME.id, ts: Date.now() }, ID.sk, c, undefined, sigOptsFor(c.id)); delivered = true; } catch (_) {}
  const self = c.id === ME.id;
  if (!self) { upsertContact(c); pushMsg(c.id, { dir: 'out', k: 'cheque', text: `You sent ${fmt(amt)} VALK privately`, sig: r.signature, ts: Date.now() }); }
  mark('pay');
  set(out, `✔ Sent ${fmt(amt)} VALK privately, vault → vault (Winternitz signatures; your change stays in your vault under one-time key #${r.position}). ${txLink(r.signature)}<br>` + (self ? 'It will appear in your <b>Inbox</b> in a few seconds — tap “Move to my vault” there.' : delivered ? 'Your friend was notified with an encrypted note.' : '<span class="bad">We couldn’t reach the message server. Copy this note and send it to them yourself:</span>') +
    (delivered ? '' : `<div class="box mono" style="margin-top:6px">${esc(r.note)}</div>`), 'ok');
  if (self) setTimeout(() => pollOnce(true), 2500);
  refreshBal(); return r;
}
$('bSend').onclick = async (e) => {
  const out = $('sendOut'); if (busy) return; busy = true; e.target.disabled = true;
  try {
    if (sendMode === 'confidential') { set(out, 'Private amount isn’t available in the app yet — switch back to “Private recipient” (stealth) or a regular transfer. See the note above.', 'mut'); busy = false; e.target.disabled = false; return; }
    const amt = V.toBase($('amt').value || '', 9); if (BigInt(amt) <= 0n) throw new Error('Enter an amount first');
    if (sendMode === 'public') {
      const to = $('toAddr').value.trim(); if (!V.isSolAddr(to)) throw new Error('Paste a valid Solana wallet address');
      if (!confirm('⚠ This moves money OUT of your quantum vault to a regular Solana address.\n\nOnce there it is protected only by that wallet’s Ed25519 key, which a future quantum computer could break. It is also fully public.\n\nSend anyway?')) { set(out, 'Cancelled — your money stays in your vault.', 'mut'); busy = false; e.target.disabled = false; return; }
      set(out, spin('Withdrawing from your vault…'), 'mut'); await vaultReady();
      const r = await V.vaultWithdrawExternal(ID.sk, S.vault, KP, to, amt, { asset: $('asset').value, persist: saveVault }), sig = r.signature, fee = ' out of your vault';
      mark('pay'); set(out, `✔ Sent ${esc($('amt').value)} ${$('asset').value.toUpperCase()}${esc(fee)}. ${txLink(sig)}`, 'ok');
    } else { const c = await resolveContact($('toAddr').value.trim() || $('toContact').value); await doSend(c, amt, $('memo').value.trim(), out); }
    $('amt').value = ''; $('memo').value = ''; if (pending && pending.type === 'pay') { pending = null; renderPayReq(); } refreshBal();
  } catch (er) { set(out, esc(errMsg(er)), 'bad'); }
  busy = false; e.target.disabled = false; renderChecklist();
};
async function paySelf() {
  show('wallet'); sendMode = 'stealth'; renderWallet(); $('sendCard').scrollIntoView({ behavior: 'smooth' });
  const b = await refreshBal();
  if (b && b.vault.valk < 1000000000n) { set($('sendOut'), 'You need some test tokens first — tap “Get free test tokens” above.', 'bad'); return; }
  if (b && b.fee.lamports + b.vault.sol < 4000000n) { set($('sendOut'), 'You need a little SOL for fees — tap “Get free test tokens” (it includes some).', 'bad'); return; }
  if (busy) return; busy = true;
  try { await doSend(V.parseContact(ME.meta), '1000000000', 'test payment to myself', $('sendOut')); } catch (er) { set($('sendOut'), esc(errMsg(er)), 'bad'); }
  busy = false; renderChecklist();
}
$('bPaySelf').onclick = paySelf;

// ── payment requests (#pay=…) ──
$('bReqMake').onclick = () => {
  try {
    const a = $('reqAmt').value.trim(); if (a) V.toBase(a);
    const link = V.makeLink(origin(), { type: 'pay', id: ME.id, name: myName(), amount: a, memo: $('reqMemo').value });
    set($('reqOut'), `<div class="flexqr"><div class="qr">${qrSvg(link)}</div><div><div class="box mono">${esc(link)}</div><div class="row"><button class="sm" id="reqCopy">Copy</button><button class="sm pri" id="reqShare">Share…</button></div></div></div>`);
    $('reqCopy').onclick = () => copy(link); $('reqShare').onclick = () => share(`Please pay ${a ? a + ' VALK ' : ''}privately on ValkNet (practice network)`, link);
  } catch (e) { set($('reqOut'), 'Enter a valid amount, like 5 or 2.5', 'bad'); }
};
function renderPayReq() {
  const c = $('payReq'); if (!pending || pending.type !== 'pay') { c.style.display = 'none'; return; }
  c.style.display = ''; const who = pending.name ? esc(pending.name) : 'A friend';
  $('payReqText').innerHTML = `<b>${who}</b> asks for ${pending.amount ? '<b>' + esc(pending.amount) + ' VALK</b>' : 'a payment'}${pending.memo ? ' — “' + esc(pending.memo) + '”' : ''}.<div class="mut" style="margin-top:4px">It will be sent privately. Nothing leaves your wallet until you tap Send.</div>`;
}
$('bPayReqGo').onclick = async () => {
  try {
    const c = await resolveContact(pending.id); sendMode = 'stealth'; renderWallet();
    $('toContact').value = ''; $('toAddr').value = pending.id; if (pending.amount) $('amt').value = pending.amount; if (pending.memo) $('memo').value = pending.memo;
    $('sendCard').scrollIntoView({ behavior: 'smooth' }); set($('sendOut'), `Ready to pay ${esc(pending.name || 'your friend')} — check the amount and tap Send.`, 'mut');
  } catch (e) { toast(errMsg(e)); }
};
$('bPayReqX').onclick = () => { pending = null; renderPayReq(); };

// ── private inbox ──
function addCheque(noteText, from) {
  const { note, keypair, vseed } = V.stealthOpenNote(noteText, ID.sk);
  if (S.cheques.some((c) => c.address === note.address)) return false;
  S.cheques.unshift({ address: note.address, mint: note.mint, amount: note.amount, memo: note.memo, sig: note.sig, note: noteText, seed: V.b58enc(keypair.seed), from: from || null, ts: Date.now(), status: 'new',
    ...(note.vault ? { vault: note.vault, vseed: V.b58enc(vseed) } : {}) });
  save(); $('dotPriv').style.display = 'block'; return true;
}
function renderCheques() {
  $('dotPriv').style.display = 'none';
  const L = $('chqList');
  if (!S.cheques.length) { L.innerHTML = '<div class="empty"><b>Nothing here yet</b>When someone pays you privately it appears automatically. Want to see it work?<div class="row"><button class="sm" id="emptyTry">Pay myself 1 VALK</button><button class="sm ghost" id="emptyShare">Share my link</button></div></div>'; $('emptyTry').onclick = paySelf; $('emptyShare').onclick = () => share('Pay me privately on ValkNet (practice network)', inviteLink()); return; }
  L.innerHTML = S.cheques.map((c, i) => `<div class="it" style="cursor:default"><div class="av">${c.vault ? 'ᛟ' : 'ᛉ'}</div><div class="nm"><b>${fmt(c.amount)} VALK ${c.status === 'claimed' ? '<span class="ok">· in your vault</span>' : c.status === 'vault' ? '<span class="ok">· in your quantum vault</span>' : ''}${c.vault ? ' <span class="pqb" title="Held by a WinterWallet PDA: spending needs a Winternitz (hash-based) one-time signature, not an Ed25519 key">ᛟ Quantum vault</span>' : ''}</b>
    <small>${c.from && S.contacts[c.from] ? esc(S.contacts[c.from].name || S.contacts[c.from].fp) + ' · ' : ''}${c.memo ? '“' + esc(c.memo) + '” · ' : ''}${new Date(c.ts).toLocaleDateString()}</small>
    <small id="chqb${i}"></small></div>${c.status === 'claimed' ? `<a class="sm" href="${V.explorerAddr(c.vault || c.address)}" target="_blank" rel="noopener">↗</a>`
      : c.vault ? `<div class="col">${c.status !== 'vault' ? `<button class="sm" data-secure="${i}" title="Rotate the vault to a key only you hold; the VALK stays in the vault">Keep in vault</button>` : ''}<button class="sm pri" data-claim="${i}">Move to my vault</button></div>`
      : `<button class="sm pri" data-claim="${i}">Claim</button>`}</div>`).join('');
  S.cheques.forEach((c, i) => { if (c.vault && c.status !== 'claimed') vaultStatusLine(c, i); });
  S.cheques.forEach((c, i) => { if (c.status !== 'claimed' && !c.vault) V.getBalances(c.address, c.mint || V.VALK_MINT).then((b) => { const el = $('chqb' + i); if (el) el.textContent = b.valk > 0n ? 'Waiting for you on the blockchain ✓' : 'Waiting for the payment to confirm…'; }).catch(() => {}); });
  L.querySelectorAll('[data-claim]').forEach((b) => b.onclick = () => claim(+b.dataset.claim, b));
  L.querySelectorAll('[data-secure]').forEach((b) => b.onclick = () => secureVault(+b.dataset.secure, b));
}
const openedOf = (c) => ({ note: V.parseNote(c.note), keypair: V.edKeypair(V.b58dec(c.seed)), vseed: V.b58dec(c.vseed) });
function vaultStatusLine(c, i) {
  V.vaultStatus(openedOf(c), ID.sk, c.mint || V.VALK_MINT).then((st) => { const el = $('chqb' + i); if (!el) return;
    el.textContent = !st.initialised ? 'Vault is being created…' : st.amount === 0n ? 'Vault is empty' : st.ownerOnly ? `${fmt(st.amount)} VALK locked · only your key can move it (one-time key #${st.position})` : `${fmt(st.amount)} VALK locked · tap “Keep in vault” to rotate it to a key only you hold`; }).catch(() => {});
}
async function secureVault(i, btn) {
  const c = S.cheques[i]; btn.disabled = true; btn.innerHTML = '<span class="spin"></span>Rotating';
  try { c.vst ||= { pos: 1, pending: null }; const r = await V.vaultClaim(openedOf(c), ID.sk, { feeKp: KP, mint: c.mint || V.VALK_MINT, st: c.vst, persist: saveVault }); c.status = 'vault'; c.claimTxs = (c.claimTxs || []).concat(r.txs); mark('pay'); save(); toast('Done — the vault now answers only to your Winternitz key'); renderCheques(); }
  catch (e) { toast(errMsg(e)); btn.disabled = false; btn.textContent = 'Keep in vault'; }
}
async function claim(i, btn) {
  const c = S.cheques[i]; btn.disabled = true; btn.innerHTML = '<span class="spin"></span>Claiming';
  if (c.vault) {
    try { await vaultReady(); c.vst ||= { pos: 1, pending: null }; const r = await V.vaultClaim(openedOf(c), ID.sk, { dest: MV.address, feeKp: KP, mint: c.mint || V.VALK_MINT, st: c.vst, persist: saveVault }); c.status = 'claimed'; c.claimTxs = (c.claimTxs || []).concat(r.txs); mark('pay'); save(); toast('Done — moved into your own quantum vault (Winternitz signature)'); renderCheques(); refreshBal(); }
    catch (e) { toast(errMsg(e)); btn.disabled = false; btn.textContent = 'Move to my vault'; }
    return;
  }
  try { await vaultReady(); const txs = await V.stealthClaim(V.edKeypair(V.b58dec(c.seed)), MV.address, c.mint || V.VALK_MINT); c.status = 'claimed'; c.claimTxs = txs; mark('pay'); save(); toast('Done — the money is in your quantum vault'); renderCheques(); refreshBal(); }
  catch (e) { toast(errMsg(e)); btn.disabled = false; btn.textContent = 'Claim'; }
}
$('bScan').onclick = () => pollOnce(true);
$('bChqOpen').onclick = () => {
  try {
    let t = $('chqIn').value.trim(), from = null;
    if (t.startsWith(V.PQ_MAGIC) || t.startsWith('ᚹᚨᛚᚲ')) { const o = V.openEnvelope(t, ID.sk); if (o.body.k !== 'cheque') throw new Error('That is a chat message, not a payment note'); t = o.body.note; from = o.body.f; }
    const added = addCheque(t, from); set($('chqOut'), added ? '✔ This payment is yours. Tap Claim above to move it into your wallet.' : 'This payment is already in your list.', 'ok'); renderCheques();
  } catch (e) { set($('chqOut'), 'This note isn’t for you (or it’s damaged): ' + esc(e.message), 'bad'); }
};

// ── chat ──
function pushMsg(cid, m) { (S.msgs[cid] ||= []).push(m); if (S.msgs[cid].length > 500) S.msgs[cid].splice(0, S.msgs[cid].length - 500); sweepChat(cid); save(); }
function chatTtl(cid) { return Number((S.ttl && S.ttl[cid]) || 0) || 0; }
function sweepChat(cid, now = Date.now()) {
  const all = S.msgs[cid] || [];
  const ttl = chatTtl(cid);
  const kept = all.filter((m) => {
    if (m.exp && Number(m.exp) <= now) return false;
    if (ttl && m.ts && (now - Number(m.ts) >= ttl) && m.k !== 'cheque') return false;
    return true;
  });
  if (kept.length !== all.length) S.msgs[cid] = kept;
  return kept;
}
function sweepAll() { Object.keys(S.msgs || {}).forEach((id) => sweepChat(id)); save(); }
function renderChat() {
  if (room) return renderRoom();
  $('chatHome').style.display = ''; $('chatRoom').style.display = 'none';
  const link = inviteLink(); $('myLink').textContent = link; $('myFp').textContent = V.selfRuneFingerprint(partyOf(ME.route, V.hexOf(MY_SIG().h))); $('myQr').innerHTML = qrSvg(link); $('myName').value = S.name || '';
  const L = $('convList'), ids = Object.keys(S.contacts).sort((a, b) => lastTs(b) - lastTs(a));
  L.innerHTML = ids.length ? ids.map((id) => { const c = S.contacts[id], last = (S.msgs[id] || []).slice(-1)[0], me = id === ME.id;
    return `<div class="it" data-room="${id}"><div class="av notranslate" translate="no">${esc((c.name || c.fp).slice(0, 1).toUpperCase())}</div><div class="nm"><b>${esc(c.name || 'Friend')} ${c.verified && !me ? '<span class="pill">verified</span>' : ''}${c.unread ? ' <span class="pill">' + c.unread + ' new</span>' : ''}</b><small>${last ? esc((last.dir === 'out' ? 'You: ' : '') + last.text) : 'No messages yet'}</small></div></div>`; }).join('') +
    (S.contacts[ME.id] ? '' : '<div class="empty" style="padding:6px"><button class="sm ghost" id="chatSelf">Try it: message myself</button></div>')
    : '<div class="empty"><b>No chats yet</b>Share your invite link above — or message yourself to see how it works.<div class="row"><button class="sm" id="chatSelf">Message myself</button></div></div>';
  L.querySelectorAll('[data-room]').forEach((e) => e.onclick = () => { room = e.dataset.room; renderRoom(); });
  const sb = $('chatSelf'); if (sb) sb.onclick = () => { selfContact(); room = ME.id; renderRoom(); };
}
const lastTs = (id) => ((S.msgs[id] || []).slice(-1)[0] || {}).ts || S.contacts[id].added || 0;
function selfContact() { if (!S.contacts[ME.id]) { S.contacts[ME.id] = { meta: ME.meta, name: 'Me (test)', fp: ME.fp, added: Date.now(), unread: 0 }; save(); } }
function renderRoom() {
  const c = S.contacts[room]; if (!c) { room = null; return renderChat(); }
  c.unread = 0; const ms = sweepChat(room); save();
  $('chatHome').style.display = 'none'; $('chatRoom').style.display = '';
  $('roomName').textContent = c.name || 'Friend';
  const selfChat = room === ME.id;
  let pair = '';
  try { if (c.meta) pair = V.runeFingerprint(partyOf(ME.route, c.sigH ? V.hexOf(MY_SIG().h) : null), partyOf(V.parseContact(c.meta).route, c.sigH)); } catch (_) {}
  $('roomFp').textContent = pair ? V.parseRuneFp(pair).slice(0, 5) : '';
  $('roomRunes').textContent = pair;
  const lab = $('roomVerifiedLab'); if (lab) lab.style.display = c.verified && !selfChat ? '' : 'none';
  const vb = $('bVerifyContact'); if (vb) { vb.style.display = selfChat || !pair ? 'none' : ''; vb.textContent = c.verified ? 'Remove verification' : 'Mark as verified'; }
  const note = $('roomSafeNote');
  if (note && selfChat) note.innerHTML = 'This is a chat with yourself — these runes are just for practice. With a friend, compare the pair in person or by another channel.<br><span class="notranslate" translate="no">Это чат с собой, руны здесь для тренировки. С другом сверяйте парный код лично или по другому каналу.</span>';
  else if (note) note.innerHTML = '<b>Compare these runes with your contact in person or by another channel. If they match, nobody is in the middle.</b><br><span class="notranslate" translate="no">Сверьте эти руны с контактом лично или по другому каналу. Если они совпадают, посередине никого нет.</span>';
  const sel = $('ttlSel'); if (sel && document.activeElement !== sel) sel.value = String(chatTtl(room));
  const conv = $('conv');
  conv.innerHTML = ms.length ? ms.map((m) => {
    const left = m.exp ? Math.max(0, Number(m.exp) - Date.now()) : 0;
    const ttlNote = m.exp ? ` · <span class="ttl">disappears ${left < 60000 ? 'in under a minute' : 'at ' + new Date(m.exp).toLocaleString()}</span>` : '';
    return `<div class="msg ${m.dir}${m.k === 'cheque' ? ' cheque' : ''}">${m.k === 'cheque' ? 'ᛉ ' : ''}${esc(m.text)}<small>${new Date(m.ts).toLocaleString()}${m.sig ? ' · <a href="' + V.explorerTx(m.sig) + '" target="_blank" rel="noopener">view payment ↗</a>' : ''}${m.unverified ? ' · <span class="bad">couldn’t verify sender</span>' : ''}${m.pq ? ' · <span class="pqb" title="Signed with Ed25519 + ML-DSA-65 (FIPS 204) by the key pinned for this contact">ᛟ PQ-signed</span>' : ''}${ttlNote}</small></div>`;
  }).join('')
    : '<div class="empty"><b>Say hello 👋</b>Only you and ' + (room === ME.id ? 'you' : esc(c.name || 'your friend')) + ' can read this. Messages are scrambled on your device before they leave it.</div>';
  conv.scrollTop = conv.scrollHeight;
}
$('ttlSel').onchange = () => { if (!room) return; S.ttl ||= {}; S.ttl[room] = Number($('ttlSel').value) || 0; sweepChat(room); save(); renderRoom(); toast(S.ttl[room] ? 'New messages in this chat will disappear after the timer' : 'Disappearing messages off'); }
$('bBack').onclick = () => { room = null; renderChat(); };
$('bCopyRunes').onclick = () => { const t = $('roomRunes').textContent; if (t) copy(t); };
$('bVerifyContact').onclick = () => {
  if (!room || room === ME.id || !S.contacts[room]) return;
  const c = S.contacts[room]; c.verified = c.verified ? 0 : Date.now(); save(); renderRoom();
  toast(c.verified ? 'Contact marked as verified' : 'Verification removed');
};

$('bMsg').onclick = sendMsg; $('msgIn').onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMsg(); } };
async function sendMsg() {
  const t = $('msgIn').value.trim(); if (!t || !room) return; const c = S.contacts[room];
  $('roomState').innerHTML = spin('Encrypting…');
  try {
    const ttl = chatTtl(room), now = Date.now(), exp = ttl ? now + ttl : 0;
    await V.sendEnvelope({ k: 'msg', b: t, f: ME.id, ts: now }, ID.sk, V.parseContact(c.meta), exp || undefined, sigOptsFor(room));
    pushMsg(room, { dir: 'out', k: 'msg', text: t, ts: now, exp: exp || undefined }); mark('chat'); $('msgIn').value = '';
    $('roomState').textContent = exp ? '✔ delivered · will disappear' : '✔ delivered (end-to-end encrypted)'; renderRoom();
  }
  catch (e) { $('roomState').innerHTML = '<span class="bad">' + esc(errMsg(e)) + '</span>'; }
}
$('bPayContact').onclick = () => { sendMode = 'stealth'; show('wallet'); renderWallet(); $('toContact').value = room; $('toAddr').value = ''; $('sendCard').scrollIntoView({ behavior: 'smooth' }); $('amt').focus(); };
$('bMyCopy').onclick = () => copy(inviteLink());
$('bMyFull').onclick = () => copy(ME.meta);
$('bMyShare').onclick = () => share('Message me or pay me privately on ValkNet (practice network)', inviteLink());
$('myName').oninput = (e) => { S.name = e.target.value.replace(/[<>]/g, '').slice(0, 24); save(); const l = inviteLink(); $('myLink').textContent = l; $('myQr').innerHTML = qrSvg(l); };
function upsertContact(c, name) {
  const ex = S.contacts[c.id] || {};
  const same = ex.meta === c.meta;
  S.contacts[c.id] = { meta: c.meta, name: name || ex.name || '', fp: c.fp, added: ex.added || Date.now(), unread: ex.unread || 0, verified: same ? ex.verified : 0, ...(same && ex.sigH ? { sigH: ex.sigH, sigPk: ex.sigPk, pkAck: ex.pkAck } : {}) };
  save(); return c;
}
async function addContact(input, name) {
  const c = await resolveContact(input); if (c.id === ME.id) throw new Error('That’s your own link');
  return upsertContact(c, name);
}
$('bAdd').onclick = async () => {
  try { const l = V.parseLink($('addIn').value.includes('#') ? $('addIn').value.slice($('addIn').value.indexOf('#')) : ''); const c = await addContact($('addIn').value, $('addName').value.trim() || (l && l.name)); $('addIn').value = ''; $('addName').value = ''; set($('addOut'), '✔ Added. Tap their name below to start chatting.', 'ok'); renderChat(); }
  catch (e) { set($('addOut'), esc(errMsg(e)), 'bad'); }
};
let qrOnResult = null, qrStream = null, qrTick = 0;
function stopScan() {
  if (qrStream) { qrStream.getTracks().forEach((t) => t.stop()); qrStream = null; }
  const v = $('qrVideo'); if (v) { v.style.display = 'none'; v.srcObject = null; }
  $('qrOverlay').classList.remove('on'); $('qrOverlay').setAttribute('aria-hidden', 'true');
  qrOnResult = null; qrTick++;
}
async function detectBitmap(src) {
  if (!('BarcodeDetector' in window)) return null;
  const det = new BarcodeDetector({ formats: ['qr_code'] });
  const r = await det.detect(src); return r[0] && r[0].rawValue;
}
async function startScan(onValue) {
  qrOnResult = onValue; $('qrOverlay').classList.add('on'); $('qrOverlay').setAttribute('aria-hidden', 'false');
  const v = $('qrVideo');
  if (!('BarcodeDetector' in window)) { $('qrHint').textContent = 'This browser can’t scan with the camera. Upload a QR picture, or paste the link in the field.'; return; }
  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('no camera');
    const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    qrStream = st; v.srcObject = st; v.style.display = 'block'; await v.play();
    $('qrHint').textContent = 'Point the camera at an invite, payment link, or wallet QR.';
    const my = ++qrTick;
    const loop = async () => {
      if (my !== qrTick) return;
      try { const val = await detectBitmap(v); if (val) { const cb = qrOnResult; stopScan(); if (cb) cb(val); return; } } catch (_) {}
      requestAnimationFrame(loop);
    };
    loop(); setTimeout(() => { if (my === qrTick) stopScan(); }, 60000);
  } catch (e) {
    $('qrHint').textContent = 'Camera isn’t available. Upload a QR picture, or paste the link in the field.';
  }
}
$('bQrStop').onclick = stopScan;
$('qrFile').onchange = async (e) => {
  const f = e.target.files && e.target.files[0]; e.target.value = '';
  if (!f) return;
  try {
    if (!('BarcodeDetector' in window) || !('createImageBitmap' in window)) { toast('This browser can’t read a QR image — paste the link instead'); return; }
    const bmp = await createImageBitmap(f);
    const val = await detectBitmap(bmp); bmp.close && bmp.close();
    if (!val) { toast('No QR found in that picture'); return; }
    const cb = qrOnResult; stopScan(); if (cb) cb(val);
  } catch (er) { toast('Couldn’t read that image'); }
};
function applyScanned(val, dest) {
  const p = V.parseScannedText(val);
  if (!p || p.kind === 'unknown') { toast('That QR isn’t a ValkNet link or wallet address'); return; }
  if (dest === 'add') {
    $('addIn').value = (p.kind === 'invite' || p.kind === 'pay') ? (p.text.includes('#') ? p.text : V.makeLink(origin(), p.link)) : p.text;
    if (p.link && p.link.name) $('addName').value = p.link.name;
    toast('QR scanned — tap Add');
    const card = $('addCard'); if (card) card.open = true;
    return;
  }
  // dest === 'pay'
  if (p.kind === 'pay') {
    pending = { type: 'pay', id: p.link.id, name: p.link.name, amount: p.link.amount, memo: p.link.memo };
    sendMode = 'stealth'; show('wallet'); renderWallet();
    $('toContact').value = ''; $('toAddr').value = p.link.id; if (p.link.amount) $('amt').value = p.link.amount; if (p.link.memo) $('memo').value = p.link.memo;
    set($('sendOut'), 'QR payment request loaded — check the amount and tap Send.', 'mut');
    return;
  }
  if (p.kind === 'invite' || p.kind === 'meta') {
    sendMode = 'stealth'; show('wallet'); renderWallet();
    $('toAddr').value = p.kind === 'meta' ? p.text : (p.text.includes('#') ? p.text : V.makeLink(origin(), p.link));
    set($('sendOut'), 'QR scanned. Enter an amount and tap Send.', 'mut');
    return;
  }
  if (p.kind === 'address') {
    sendMode = 'public'; show('wallet'); renderWallet();
    $('toAddr').value = p.text; set($('sendOut'), 'Wallet address scanned. This will be a regular (public) transfer.', 'mut');
  }
}
$('bQrScan').onclick = () => startScan((val) => applyScanned(val, 'add'));
$('bSendScan').onclick = () => startScan((val) => applyScanned(val, 'pay'));

// ── relay polling (mailbox = hash of my route key) ──
async function handleItem(it) {
  let o; try { o = V.openEnvelope(it.data, ID.sk, { pkOf: pinnedPk }); } catch (_) { return; } // not for me / tampered → ignore
  const f = /^[0-9a-f]{32}$/.test(o.body.f || '') ? o.body.f : null; let cid = f, unverified = false;
  const selfMsg = f === ME.id && V.eq(o.senderPub, ID.pk);
  if (selfMsg) { selfContact(); cid = ME.id; }
  else if (f && !S.contacts[f]) { try { const c = await V.dirGetAny(f); if (V.verifySender(c, o.senderPub)) upsertContact(c); else unverified = true; } catch (_) { unverified = true; } }
  else if (f && S.contacts[f].meta && !V.verifySender(V.parseContact(S.contacts[f].meta), o.senderPub)) unverified = true;
  // post-quantum sender check: hybrid Ed25519 + ML-DSA-65 signature, key pinned on first use (rune fingerprint v2 covers it)
  let pqSig = false, keyChanged = false;
  if (o.sig && cid && !unverified && S.contacts[cid] && !selfMsg) {
    const c = S.contacts[cid];
    if (o.sig.ok === false) unverified = true;
    else if (o.sig.ok === true) {
      if (!c.sigH) { c.sigH = o.sig.h; c.sigPk = o.sig.pk; pqSig = true; }
      else if (c.sigH === o.sig.h) pqSig = true;
      else { keyChanged = true; unverified = true; }
      if (pqSig) c.pkAck = !!o.sig.ackMine; // they echo my key id once pinned; if they lost it, resend my public key
    }
  }
  if (keyChanged) { pushMsg(cid, { dir: 'in', k: 'msg', text: '⚠ A message claiming to be from this contact was signed with a different post-quantum signing key. It was not shown. Compare safety runes before trusting new keys.', ts: Date.now(), unverified: true }); return true; }
  if (!cid || unverified) { cid = 'anon-' + V.fingerprint(o.senderPub); if (!S.contacts[cid]) S.contacts[cid] = { meta: '', name: 'Unknown sender', fp: V.fingerprint(o.senderPub), added: Date.now(), unread: 0 }; unverified = true; }
  const ts = Number(o.body.ts) || it.ts;
  const exp = o.body.exp ? Number(o.body.exp) : 0;
  if (exp && exp <= Date.now() && o.body.k !== 'cheque') return true; // expired before we opened it
  if (o.body.k === 'cheque') {
    let text; try { const n = V.parseNote(o.body.note); addCheque(o.body.note, cid); text = `Sent you ${fmt(n.amount)} VALK privately`; } catch (e) { text = 'A payment note arrived but couldn’t be opened'; }
    if (!selfMsg) pushMsg(cid, { dir: 'in', k: 'cheque', text, ts, unverified, pq: pqSig || undefined });
  } else { if (selfMsg) return true; pushMsg(cid, { dir: 'in', k: 'msg', text: String(o.body.b || '').slice(0, 4000), ts, unverified, exp: exp || undefined, pq: pqSig || undefined }); mark('chat'); }
  if (room !== cid && !selfMsg) S.contacts[cid].unread = (S.contacts[cid].unread || 0) + 1;
  return true;
}
async function pollOnce(manual) {
  if (!S) return; let n = 0;
  if (manual) $('scanState').innerHTML = spin('checking');
  try {
    const r = await V.relayFetchMulti(ME.mbox, S.cursors), opened = [], now = Date.now();
    for (const it of r.items) {
      if (S.seen[it.h]) continue; // same packet already arrived via another relay
      if (await handleItem(it)) { n++; opened.push(it); }
      S.seen[it.h] = it.ts || now;
    }
    S.cursors = r.cursors; S.cursor = r.cursors[V.APP.homeUrl] || S.cursor;
    for (const [h, t] of Object.entries(S.seen)) if (now - t > 15 * 86_400_000) delete S.seen[h];
    const hs = Object.keys(S.seen); if (hs.length > 3000) for (const h of hs.sort((a, b) => S.seen[a] - S.seen[b]).slice(0, hs.length - 3000)) delete S.seen[h];
    save(); if (opened.length) V.sendReceipts(ID.sk, ME.mbox, opened).catch(() => {});
    if (r.errors.length) renderRelays();
    $('pollState').textContent = r.errors.length ? `online ✓ (${r.polled.length - r.errors.length}/${r.polled.length} relays)` : 'online ✓'; $('scanState').textContent = n ? n + ' new' : 'up to date';
    sweepAll(); if (n) { const v = document.querySelector('.view.on'); if (v && v.id === 'v-chat') renderChat(); else $('dotChat').style.display = 'block'; if (v && v.id === 'v-private') renderCheques(); renderChecklist(); } else if (document.querySelector('.view.on') && document.querySelector('.view.on').id === 'v-chat' && room) renderRoom();
  } catch (e) { $('pollState').textContent = 'offline'; $('scanState').textContent = 'offline'; }
}
function startPoll() { clearInterval(pollT); pollOnce(); pollT = setInterval(() => { if (!document.hidden) pollOnce(); }, 5000); }

// ── backup / keys ──
function renderKeys() { renderRelays(); $('kAddr').textContent = KP.address; $('kVid').textContent = V.addrOf(ID.pk); const kr = $('kRunes'); if (kr) kr.textContent = V.selfRuneFingerprint(partyOf(ME.route, V.hexOf(MY_SIG().h))); $('kSk').textContent = S.sk; $('kSol').textContent = S.sol; $('dotKeys').style.display = 'none'; }
$('bReveal').onclick = () => { const s = $('secrets'); s.style.display = s.style.display === 'none' ? '' : 'none'; };
$('bBackup').onclick = () => {
  const b = JSON.stringify({ app: 'valknet', network: 'devnet', v: 1, sk: S.sk, sol: S.sol, name: S.name, prog: S.prog, contacts: S.contacts, cheques: S.cheques, msgs: S.msgs, vault: S.vault, exported: new Date().toISOString() }, null, 1);
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([b], { type: 'application/json' })); a.download = 'valknet-backup.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); mark('backup'); toast('Backup saved — keep it somewhere safe');
};
$('bWipe').onclick = () => { if (!confirm('Erase all ValkNet keys, friends and messages from this device? Without a backup they are gone forever.')) return; localStorage.removeItem(KEY); S = null; clearInterval(pollT); show('start'); };
let deferred = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; $('bInstall').style.display = ''; });
$('bInstall').onclick = async () => { if (!deferred) return; deferred.prompt(); await deferred.userChoice; deferred = null; $('bInstall').style.display = 'none'; };

// ── deep links: #c=<id>&n=<name> (invite) and #pay=<id>&a=<amount>&m=<memo> (payment request) ──
function readHash() { const l = V.parseLink(location.hash); if (l) { pending = l; history.replaceState(null, '', location.pathname); } return l; }
function showInvite(l) {
  const who = l.name ? esc(l.name) : 'A friend';
  $('invTitle').innerHTML = l.type === 'pay' ? `${who} requests a payment` : `${who} invited you to ValkNet`;
  $('invSub').innerHTML = l.type === 'pay' ? `${l.amount ? 'Amount: <b>' + esc(l.amount) + ' VALK</b> (practice tokens). ' : ''}${l.memo ? '“' + esc(l.memo) + '”. ' : ''}Join to pay privately.` : 'Private chat and private payments. No phone number, no email, no account.';
  $('bJoin').disabled = false; set($('joinOut'), ''); show('invite');
}
/** Returns true if a pending link was handled. */
function consumeLink() {
  const l = pending; if (!l || !S) return false;
  if (l.id === ME.id) { pending = null; toast('That’s your own link'); return true; }
  if (l.type === 'pay') { show('wallet'); renderPayReq(); toast('Payment request ready — review it below'); $('payReq').scrollIntoView({ behavior: 'smooth' }); return true; }
  pending = null;
  resolveContact(l.id).then(async (c) => { const ex = S.contacts[c.id]; upsertContact(c, (ex && ex.name) || l.name || ''); room = c.id; show('chat'); toast('Chat with ' + (S.contacts[c.id].name || 'your friend') + ' is ready'); })
    .catch((e) => { show('chat'); toast(errMsg(e)); });
  return true;
}
window.addEventListener('hashchange', () => { if (readHash()) { if (S) consumeLink(); else showInvite(pending); } });

// ── ambience: drifting runes ──
(() => { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; const g = $('glyphs'), R = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';
  for (let i = 0; i < 14; i++) { const s = document.createElement('span'); s.textContent = R[(i * 7) % R.length]; s.style.left = (i * 7.1 + 3) % 100 + '%'; s.style.fontSize = 14 + (i * 5) % 22 + 'px'; s.style.animationDuration = 18 + (i * 3) % 16 + 's'; s.style.animationDelay = -(i * 2.3) + 's'; g.appendChild(s); } })();

// ── Google Translate (loaded only when a non-English language is chosen; keys are never translated) ──
(() => {
  const NT = '.mono,.rn,.box,input,textarea,svg,.notranslate';
  const guard = (r) => { if (r && r.querySelectorAll) { if (r.matches && r.matches(NT)) r.setAttribute('translate', 'no'); r.querySelectorAll(NT).forEach((e) => { e.setAttribute('translate', 'no'); e.classList.add('notranslate'); }); } };
  guard(document.body); new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach(guard))).observe(document.body, { childList: true, subtree: true });
  const sel = $('trSel'), LANGS = [['ru', 'Русский'], ['es', 'Español'], ['de', 'Deutsch'], ['fr', 'Français'], ['pt', 'Português'], ['it', 'Italiano'], ['tr', 'Türkçe'], ['uk', 'Українська'], ['pl', 'Polski'], ['nl', 'Nederlands'], ['ar', 'العربية'], ['fa', 'فارسی'], ['he', 'עברית'], ['hi', 'हिन्दी'], ['id', 'Bahasa Indonesia'], ['vi', 'Tiếng Việt'], ['zh-CN', '中文'], ['ja', '日本語'], ['ko', '한국어']];
  LANGS.forEach(([c, n]) => { const o = document.createElement('option'); o.value = c; o.textContent = n; sel.appendChild(o); });
  let state = 'idle', want = 'en', tries = 0;
  const fail = () => { if (state === 'ready') return; state = 'idle'; want = 'en'; sel.value = 'en'; try { localStorage.removeItem('valk.tr'); } catch (_) {} toast('Translation unavailable (offline or blocked)'); };
  const apply = () => { const c = document.querySelector('select.goog-te-combo'); if (!c) { if (++tries < 40) setTimeout(apply, 250); else fail(); return; } c.value = want === 'en' ? '' : want; c.dispatchEvent(new Event('change')); };
  window.googleTranslateElementInit = () => { try { new google.translate.TranslateElement({ pageLanguage: 'en', autoDisplay: false, includedLanguages: LANGS.map((l) => l[0]).join(',') }, 'google_translate_element'); state = 'ready'; tries = 0; apply(); } catch (_) { fail(); } };
  const loadGT = () => { if (state !== 'idle') return; state = 'loading'; const sc = document.createElement('script'); sc.async = true; sc.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit'; sc.onerror = fail; document.head.appendChild(sc); setTimeout(() => { if (state === 'loading') fail(); }, 9000); };
  sel.onchange = () => { want = sel.value; try { want === 'en' ? localStorage.removeItem('valk.tr') : localStorage.setItem('valk.tr', want); } catch (_) {} if (state === 'ready') { tries = 0; apply(); } else if (want !== 'en') loadGT(); };
  try { const s = localStorage.getItem('valk.tr'); if (s && LANGS.some((l) => l[0] === s) && navigator.onLine !== false) { sel.value = s; want = s; loadGT(); } } catch (_) {}
})();

// ── boot ──
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('/sw.js').catch(() => {});
load(); readHash();
if (S) afterLogin(); else if (pending) showInvite(pending); else show('start');
globalThis.VALK_UI = { get state() { return S; }, pollOnce, show, getTokens: () => getTokens($('bFaucet'), $('walOut')) };
})();
