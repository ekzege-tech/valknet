'use strict';
// ValkNet App UI — uses globals from app/core.js. All keys stay in localStorage on this device.
(function () {
const V = globalThis.VALK, $ = (id) => document.getElementById(id);
const KEY = 'valkapp.v1';
let S = null, ID = null, KP = null, ME = null, room = null, pollT = null, busy = false, pending = null; // pending = link opened before/after login
const esc = (x) => String(x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const TK = (k) => k; // marks a UI string translated later with T(); test/i18n.test.js collects it
const I18N = globalThis.VALK_I18N, T = (k, v) => (I18N ? I18N.T(k, v) : k.replace(/\{(\w+)\}/g, (m, x) => (v && x in v ? v[x] : m)));
let toastT; const toast = (m) => { const e = $('toast'); e.textContent = m; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2600); };
// Encryption at rest: when a password is set, LOCK holds the AES key (derived once at unlock) and every save stores only
// the AES-GCM ciphertext of the whole state. Saves are serialised; callers that must be durable (vault spends) await save().
let LOCK = null, LOCKED = null, saveQ = null, saveAgain = false;
const putRaw = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { toast(T('Storage is full or blocked')); throw e; } };
function save() {
  if (!S) return Promise.resolve();
  if (!LOCK) { try { putRaw(S); } catch (_) {} return Promise.resolve(); }
  if (saveQ) { saveAgain = true; return saveQ; }
  saveQ = (async () => { try { do { saveAgain = false; const L = LOCK; if (!L) { putRaw(S); break; } putRaw(await V.sealJson(L.key, L.salt, L.iter, S)); } while (saveAgain); } finally { saveQ = null; } })();
  return saveQ;
}
const copy = async (s) => { try { await navigator.clipboard.writeText(s); } catch (_) { const x = document.createElement('textarea'); x.value = s; document.body.appendChild(x); x.select(); document.execCommand('copy'); x.remove(); } toast(T('Copied')); };
const share = async (text, url) => { if (navigator.share) { try { await navigator.share({ title: 'ValkNet', text, url }); return; } catch (_) { return; } } copy(url || text); };
const fmt = (b, d = 9) => { const s = V.fromBase(String(b), d); const [i, f = ''] = s.split('.'); return i + (f ? '.' + f.slice(0, 4) : ''); };
const origin = () => location.origin;
const myName = () => (S && S.name) || '';
const inviteLink = () => V.makeLink(origin(), { type: 'invite', id: ME.id, name: myName() });
const set = (el, html, cls) => { el.innerHTML = html; el.className = 'out' + (cls ? ' ' + cls : ''); };
const spin = (t) => `<span class="spin"></span>${esc(t)}`;
const txLink = (sig) => `<a href="${V.explorerTx(sig)}" target="_blank" rel="noopener" class="mono">${sig.slice(0, 18)}…</a>`;
const scrollToEl = (el, block = 'start') => { if (el) requestAnimationFrame(() => requestAnimationFrame(() => el.scrollIntoView({ behavior: 'smooth', block }))); };
const Q = (t) => `<span class="q" role="button" tabindex="0" aria-label="${T('What is this?')}">?<i>${esc(t)}</i></span>`;
const errMsg = (e) => { const m = String(e && e.message || e);
  if (/faucet is closed|410/i.test(m)) return T('The public SOL tap is closed. Your address was copied — paste it at faucet.solana.com.');
  if (/Not enough|24 h|limit reached|empty right now|used up|already claimed|budget|daily|too large|too small|rejected|Mainnet|don’t have enough/i.test(m)) return m;
  if (/429/.test(m)) return T('The network is busy right now. Please try again in a minute.');
  if (/insufficient|lamports|custom program error: 0x1\b|InvalidAccountForFee|AccountNotFound/i.test(m)) return T('Not enough balance for this transfer plus the small network fee. Tap “Get free test tokens” first.');
  if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return T('No connection. Check your internet and try again.');
  if (/relay HTTP|relay offline/i.test(m)) return T('The message server isn’t answering. Please try again shortly.');
  if (/blockhash/i.test(m)) return T('The network was slow — please try again.');
  return m; };
function qrSvg(text) { try { const q = qrcode(0, 'M'); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); } catch (_) { return T('<span class="mut">QR too large</span>'); } }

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
function load() {
  let raw = null; try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (_) { raw = null; }
  if (V.isLockBlob(raw)) { LOCKED = raw; S = null; return; }
  S = raw; if (S && S.sk) unlock();
}
function fresh(skStr, solSecret) {
  const sk = skStr ? V.secretFrom(skStr) : V.rnd(32), kp = solSecret ? V.parseSolanaSecret(solSecret) : V.edKeypair(V.rnd(32));
  S = { v: 1, sk: V.secretOf(sk), sol: V.b58enc(kp.secretKey), contacts: {}, msgs: {}, cheques: [], ttl: {}, cursor: 0, created: Date.now(), name: '', prog: {} };
  save(); unlock();
}
function unlock() {
  const sk = V.secretFrom(S.sk); KP = V.parseSolanaSecret(S.sol); ID = { sk, pk: V.pubFromPriv(sk) };
  ME = V.myContact(sk); MV = V.mainVaultOf(sk); S.vault ||= { pos: 1, pending: null }; S.contacts ||= {}; S.msgs ||= {}; S.cheques ||= []; S.ttl ||= {}; S.cursor ||= 0; S.prog ||= {}; S.name ||= '';
  S.relays ||= []; S.fanout ||= 3; S.seen ||= {}; if (S.receipts === undefined) S.receipts = true;
  V.APP.homeUrl = location.origin; V.APP.custom = S.relays.slice(); V.APP.fanout = S.fanout; V.APP.receipts = !!S.receipts; V.APP.hops = S.hops !== false;
  for (const c of Object.values(S.contacts)) if (c.name === 'Me (test)') c.name = 'Note to self';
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
    const name = u === '' ? T('Home relay (this app)') : (h.name || r.name || new URL(k).host);
    const st = h.ok === undefined ? T('checking') : h.ok ? `${h.ms} ms${h.version ? ' · ' + (h.version === 'legacy' ? T('legacy') : 'v' + esc(h.version)) : ''}` : T('unreachable');
    return `<div class="rl"><span class="${h.ok === undefined ? 'dotwait' : h.ok ? 'dotok' : 'dotbad'}"></span><div><b class="notranslate" translate="no">${esc(name)}</b>${picks.has(k) ? ` <span class="pill">${T('sending')}</span>` : ''}${custom ? ` <span class="pill">${T('yours')}</span>` : ''}<br><span class="mono" style="font-size:11px;color:var(--mut)">${esc(new URL(k).host)}</span>${r.operator ? `<br><small style="margin:0;color:var(--mut)">${T('run by {o}', { o: esc(T(r.operator)) })}</small>` : ''}</div><small>${st}</small>${custom ? `<button class="sm" data-rm="${esc(k)}" aria-label="Remove relay">✕</button>` : ''}</div>`;
  }).join('');
  $('relaySum').textContent = T('{a} of {b} online', { a: up, b: pool.length });
  for (const b of $('relayList').querySelectorAll('[data-rm]')) b.onclick = () => { S.relays = S.relays.filter((x) => x !== b.dataset.rm); V.APP.custom = S.relays.slice(); save(); renderRelays(); toast(T('Relay removed')); };
  $('fanoutSel').value = String(S.fanout); $('receiptChk').checked = !!S.receipts;
  renderHop();
}
const hostOf = (k) => { try { return k ? new URL(k).host : T('this app'); } catch (_) { return T('this app'); } };
function renderHop() {
  const el = $('hopState'); if (!el || !S) return; $('hopChk').checked = S.hops !== false;
  const lr = V.APP.lastRoute, hs = V.APP.hopStats || { hop: 0, direct: 0 };
  el.textContent = S.hops === false ? T('Off: your app talks to each relay directly, so every relay sees your IP address and your mailbox.')
    : lr ? T('On. Last request entered at {a} and was delivered by {b}. This session: {h} via two relays, {d} direct (fallback).', { a: hostOf(lr.entry), b: hostOf(lr.exit), h: hs.hop, d: hs.direct })
    : T('On: requests go through two relays.');
}
$('hopChk').onchange = () => { S.hops = $('hopChk').checked; V.APP.hops = S.hops; save(); renderHop(); };
$('bRelayAdd').onclick = async () => {
  let url; try { url = V.normRelayUrl($('relayUrl').value); } catch (e) { return set($('relayOut'), T('That doesn’t look like a relay address (it should start with https://).'), 'err'); }
  if (V.relayPool().some((u) => V.relayKey(u) === url)) return set($('relayOut'), T('That relay is already in your list.'), 'mut');
  set($('relayOut'), spin(T('Checking the relay…')), 'mut');
  const h = await V.relayCheck(url);
  if (!h.ok) return set($('relayOut'), T('Couldn’t reach a ValkNet relay there: ') + esc(h.err || T('no answer')), 'err');
  S.relays.push(url); V.APP.custom = S.relays.slice(); save(); $('relayUrl').value = ''; renderRelays();
  set($('relayOut'), T('Added {h} ({ms} ms). New messages also go through it.', { h: esc(new URL(url).host), ms: h.ms }), 'ok');
};
$('bRelayCheck').onclick = async () => { set($('relayOut'), spin(T('Checking relays…')), 'mut'); await V.loadRegistry().catch(() => null); await checkRelays(); set($('relayOut'), $('relaySum').textContent, 'mut'); };
$('fanoutSel').onchange = () => { S.fanout = Number($('fanoutSel').value) || 3; V.APP.fanout = S.fanout; save(); renderRelays(); };
$('receiptChk').onchange = () => { S.receipts = $('receiptChk').checked; V.APP.receipts = S.receipts; save(); };
const mark = (k) => { if (S && !S.prog[k]) { S.prog[k] = Date.now(); save(); } };

// ── navigation ──
// The view switch happens first and on its own (class + hidden attribute + aria-current), then the view renders inside
// try/catch: a failing renderer can never leave the previous screen showing. Tabs are #/route hashes, so Back works.
const TABS = ['wallet', 'chat', 'swap', 'private', 'keys', 'legacy'], RENDER = { legacy: () => renderLegacy(), wallet: () => renderWallet(), swap: () => renderSwap(), chat: () => renderChat(), private: () => renderCheques(), keys: () => renderKeys() };
let curView = '';
const toTop = () => { try { window.scrollTo({ top: 0, left: 0, behavior: 'instant' }); } catch (_) { window.scrollTo(0, 0); } if (document.scrollingElement) document.scrollingElement.scrollTop = 0; };
function show(v, { push = true } = {}) {
  if (LOCKED && !S) v = 'lock'; else if (!S && v !== 'invite') v = 'start';
  curView = v;
  document.querySelectorAll('main > .view').forEach((e) => { const on = e.id === 'v-' + v; e.classList.toggle('on', on); e.hidden = !on; });
  document.querySelectorAll('nav.tabs button').forEach((b) => { const on = b.dataset.v === v; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  if (v === 'chat') $('dotChat').style.display = 'none';
  document.querySelector('nav.tabs').style.display = S ? '' : 'none';
  $('bLock').hidden = !(S && LOCK);
  toTop(); requestAnimationFrame(toTop);
  if (push && S && TABS.includes(v) && location.hash !== '#/' + v && !/^#(c|pay)=/.test(location.hash)) { try { history.pushState({ v }, '', '#/' + v); } catch (_) {} }
  try { if (RENDER[v]) RENDER[v](); } catch (e) { console.error('render ' + v, e); toast(T('Something went wrong on this screen — try again')); }
}
const routeView = () => { const m = /^#\/(\w+)$/.exec(location.hash); return m && TABS.includes(m[1]) ? m[1] : null; };
window.addEventListener('popstate', () => { const v = routeView(); if (v && S) { if (v !== 'chat') room = null; show(v, { push: false }); } });
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
document.querySelector('nav.tabs').addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('button[data-v]'); if (!b) return; e.preventDefault();
  const v = b.dataset.v; if (v !== 'chat' || curView === 'chat') room = null; show(v);
});

// ── onboarding ──
$('bCreate').onclick = () => { fresh(); toast(T('Your vault is ready')); afterLogin(); };
$('impFile').onchange = async (e) => { const f = e.target.files[0]; if (f) $('impId').value = await f.text(); };
$('bImport').onclick = async () => {
  try {
    const t = $('impId').value.trim(), sol = $('impSol').value.trim();
    if (t.startsWith('{')) {
      let b = JSON.parse(t), lk = null;
      if (V.isLockBlob(b)) { // encrypted backup: same password protects this device afterwards
        set($('impOut'), spin(T('Decrypting the backup…')), 'mut');
        const o = await V.unlockWithPassword(b, $('impPw').value); b = o.obj; lk = { key: o.key, salt: o.salt, iter: o.iter };
      }
      if (b.app !== 'valknet' || !b.sk || !b.sol) throw new Error(T('That doesn’t look like a ValkNet backup file'));
      fresh(b.sk, b.sol); Object.assign(S, { contacts: b.contacts || {}, msgs: b.msgs || {}, cheques: b.cheques || [], ttl: b.ttl || {}, name: b.name || '', prog: b.prog || {}, vault: b.vault || { pos: 1, pending: null } });
      if (lk) { LOCK = lk; S.lockPrompted = Date.now(); } await save();
    }
    else if (t.startsWith('valk-sk:')) fresh(t, sol || null);
    else if (!t && sol) fresh(null, sol);
    else throw new Error(T('Paste a backup file’s contents or a key that starts with valk-sk:'));
    afterLogin();
  } catch (e) { set($('impOut'), esc(T(e.message)), 'bad'); }
};
$('bToRestore').onclick = () => { show('start'); const d = document.querySelector('#v-start details'); if (d) { d.open = true; scrollToEl(d); } };
function afterLogin() { show(routeView() || 'wallet', { push: false }); startPoll(); lgHeartbeat(); armIdle(); if (!consumeLink()) { const p = S.prog; if (!p.welcomed) { p.welcomed = Date.now(); save(); } } }
// An invited visitor (opened a friend's link without a vault): one tap creates the vault, grabs free tokens and opens the chat.
$('bJoin').onclick = async (e) => {
  e.target.disabled = true; const out = $('joinOut'); set(out, spin(T('Creating your vault…')), 'mut');
  try {
    fresh(); startPoll(); show('wallet');
    getTokens(null, null, true).catch(() => {});
    consumeLink();
  } catch (er) { set(out, esc(errMsg(er)), 'bad'); e.target.disabled = false; }
};

// ── getting-started checklist ──
// Texts follow the live state (balance, inbox, messages, lock) and re-render whenever any of them changes.
function steps() {
  const valk = S.lastBal ? BigInt(S.lastBal.valk) : 0n, hasValk = valk > 0n;
  const sentMsgs = Object.values(S.msgs).reduce((n, l) => n + l.filter((m) => m.dir === 'out' && m.k === 'msg').length, 0);
  const sentPays = Object.values(S.msgs).reduce((n, l) => n + l.filter((m) => m.dir === 'out' && m.k === 'cheque').length, 0) + (S.prog.selfPays || 0);
  const waiting = S.cheques.filter((c) => c.status === 'new').length;
  const chatDone = !!S.prog.chat || sentMsgs > 0, tokSkip = !!S.prog.tokensSkip && !S.prog.tokens && !hasValk;
  return [
    { k: 'vault', done: true, t: T('Create your wallet'), d: LOCK ? T('Done — it lives only on this device, encrypted with your password.') : T('Done — it lives only on this device.') },
    { k: 'tokens', done: !!S.prog.tokens || hasValk, skipped: tokSkip, t: T('Get free test tokens'), d: hasValk ? T('You have {n} VALK in your vault.', { n: fmt(valk) }) : tokSkip ? T('Skipped — you can still send notes to yourself. Get tokens any time.') : S.prog.tokens ? T('Tokens received — waiting for the balance to update…') : S.faucetFail ? T('The free tap didn’t answer. Follow the steps below to get SOL by hand, or continue without it.') : T('Practice VALK + a little SOL for fees. One tap.'), btn: T('Get tokens'), act: () => getTokens($('bFaucet'), $('walOut')).catch(() => {}),
      skipBtn: T('Continue without SOL'), skip: () => { S.prog.tokensSkip = Date.now(); save(); renderChecklist(); openSelfChat(); } },
    { k: 'pay', wait: !hasValk, done: !!S.prog.pay || S.cheques.some((c) => c.status === 'claimed'), t: T('Send a private payment'), d: waiting ? T('{n} payment(s) waiting in your Inbox — open it to move them into your vault.', { n: waiting }) : (S.prog.pay ? (sentPays ? T('Done — {n} private payment(s) sent.', { n: sentPays }) : T('Done.')) : hasValk ? T('Pay a friend — or try it on yourself first (about 5 seconds).') : T('Needs a few test tokens (about 1 VALK and a little SOL for fees). Get them first — or skip this for now.')), btn: T('Try it'), act: () => paySelf() },
    { k: 'chat', done: chatDone, t: T('Start an encrypted chat'), d: chatDone ? T('Done — {n} encrypted message(s) sent.', { n: sentMsgs }) : T('Tap “Note to self” to send your first encrypted message in seconds.'), btn: T('Open chat'), always: true, act: () => openSelfChat() },
    { k: 'secure', done: !!LOCK && !!S.prog.backup, t: T('Protect your keys'), d: !LOCK ? T('Set a password so your keys are encrypted on this device.') : !S.prog.backup ? T('Password set ✓ — now save an encrypted backup file.') : T('Done — password set and backup saved.'), btn: T('Protect'), act: () => show('keys') },
  ];
}
function renderChecklist() {
  if (!S) return;
  const st = steps(), n = st.filter((x) => x.done).length, nextIdx = st.findIndex((x) => !x.done && !x.skipped && !x.wait);
  $('checkCount').textContent = `${n} / ${st.length}`; $('checkBar').style.width = (n / st.length * 100) + '%';
  $('checkList').innerHTML = st.map((x, i) => `<li class="${x.done ? 'done' : ''}${i === nextIdx ? ' next' : ''}"><span class="ck">${x.done ? '✓' : x.skipped ? '↷' : i + 1}</span><div class="t"><b>${esc(x.t)}</b><small>${esc(x.d)}</small></div>${!x.done && (i === nextIdx || x.skipped || x.always) ? `<button class="sm${i === nextIdx ? ' pri' : ''}" data-step="${i}">${esc(x.btn)}</button>` : ''}${!x.done && !x.skipped && x.skipBtn && i === nextIdx ? `<button class="sm ghost" data-skip="${i}">${esc(x.skipBtn)}</button>` : ''}</li>`).join('');
  $('checkList').querySelectorAll('[data-step]').forEach((b) => b.onclick = () => st[+b.dataset.step].act());
  $('checkList').querySelectorAll('[data-skip]').forEach((b) => b.onclick = () => st[+b.dataset.skip].skip());
  const all = n === st.length; $('checkCard').style.display = all && S.prog.checkHidden ? 'none' : '';
  if (all && !S.prog.checkHidden) { S.prog.checkHidden = Date.now(); save(); }
  $('dotKeys').style.display = (!LOCK || !S.prog.backup) && n >= 3 ? 'block' : 'none';
  renderLockPrompt(); renderFaucetHelp();
}

// ── wallet ──
let migrating = false;
async function refreshBal() {
  $('lExplorer').href = V.explorerAddr(MV.address);
  try {
    const [v, k] = await Promise.all([V.mainVaultBalances(ID.sk), V.getBalances(KP.address)]);
    $('balSol').textContent = fmt(v.sol); $('balValk').textContent = fmt(v.valk, v.decimals); $('balFee').textContent = fmt(k.lamports);
    S.lastBal = { sol: String(v.sol), valk: String(v.valk), fee: String(k.lamports), feeValk: String(k.valk), at: Date.now() }; save(); renderChecklist();
    const loose = k.valk > 0n || k.lamports > V.FEE_TARGET + 3000000n;
    $('migLine').innerHTML = loose ? (k.lamports >= 6000000n ? T(' · moving funds from the fee key into your vault…') : T(' · <b>{n} VALK</b> is still on the Ed25519 key — it moves into your vault once the key has ~0.006 SOL for the one-time vault setup.', { n: esc(fmt(k.valk)) })) : '';
    if (loose && k.lamports >= 6000000n && !migrating) migrate().catch(() => {});
    return { vault: v, fee: k };
  } catch (e) { if (S.lastBal) { $('balSol').textContent = fmt(S.lastBal.sol); $('balValk').textContent = fmt(S.lastBal.valk); $('balFee').textContent = fmt(S.lastBal.fee || '0'); } set($('walOut'), T('You appear to be offline — showing your last known balance.'), 'mut'); return null; }
}
/** Older wallets kept VALK/SOL on the Ed25519 key: move it all into the vault (automatic once there is SOL for the setup). */
async function migrate() {
  migrating = true;
  try { const r = await V.migrateToVault(KP, ID.sk); if (r.txs.length) { toast(T('Moved your funds into your quantum vault')); set($('walOut'), T('✔ Your funds now live in your quantum vault ({n} VALK{s}).', { n: esc(fmt(r.valk)), s: r.sol > 0n ? ', ' + esc(fmt(r.sol)) + ' SOL' : '' }) + ` ${r.txs.map(txLink).join(' ')}`, 'ok'); } }
  finally { migrating = false; }
  return refreshBal();
}
/** Make sure the main vault exists and the fee key has SOL (refilled from the vault when low). */
async function vaultReady() {
  const k = await V.getBalances(KP.address);
  if (!S.vaultInit) { if (!(await V.vaultAccount(MV.address))) { if (k.lamports < 3600000n) throw new Error(T('Your fee key needs about 0.004 practice SOL to set up your vault once — tap “Get free test tokens” (it includes some).')); }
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
  $('toLbl').textContent = st ? T('Who gets it?') : T('Recipient wallet address');
  $('toAddr').placeholder = st ? T('…or paste a friend’s ValkNet link or pay link') : T('Solana wallet address (or scan a QR)');
  $('toContact').style.display = st ? '' : 'none';
  const v = rcvMode === 'contact' ? inviteLink() : KP.address;
  $('rcvLbl').textContent = rcvMode === 'contact' ? T('Share this link or QR. Each payment lands in a fresh quantum-resistant vault only you can open, so nobody can link payments to you.') : T('Your fee key’s regular (Ed25519) address, for wallets outside ValkNet. Anything that arrives here is moved into your quantum vault automatically. Payments to it are visible to everyone on the blockchain.');
  $('rcvVal').textContent = v; $('rcvQr').innerHTML = qrSvg(v);
  $('reqBox').style.display = rcvMode === 'contact' ? '' : 'none';
  renderPayReq();
}
function fillContactSelect() {
  const sel = $('toContact'), cur = sel.value; sel.innerHTML = T('<option value="">— choose a friend —</option>');
  Object.entries(S.contacts).filter(([, c]) => c.meta).forEach(([id, c]) => { const o = document.createElement('option'); o.value = id; o.textContent = contactName(id) + ' · ' + c.fp; sel.appendChild(o); });
  sel.value = cur;
}
document.querySelectorAll('#sendMode button').forEach((b) => b.onclick = () => { sendMode = b.dataset.m; document.querySelectorAll('#sendMode button').forEach((x) => x.classList.toggle('on', x === b)); renderWallet(); });
document.querySelectorAll('#rcvMode button').forEach((b) => b.onclick = () => { rcvMode = b.dataset.m; document.querySelectorAll('#rcvMode button').forEach((x) => x.classList.toggle('on', x === b)); renderWallet(); });
$('bRcvCopy').onclick = () => copy($('rcvVal').textContent);
$('bRcvShare').onclick = () => rcvMode === 'contact' ? share(T('Message me or pay me privately on ValkNet (practice network)'), inviteLink()) : copy(KP.address);
$('bRefresh').onclick = () => { set($('walOut'), ''); refreshBal(); };
$('bAirdrop').onclick = async () => { await copy(KP.address); window.open('https://faucet.solana.com/', '_blank', 'noopener'); openFaucetHelp(); set($('walOut'), T('Your address is copied. Paste it at <a href="https://faucet.solana.com/" target="_blank" rel="noopener">faucet.solana.com ↗</a> (choose “devnet”), then tap Refresh.'), 'mut'); };

/** Free test tokens: fee-sponsored (needs 0 SOL). Retries with backoff, then falls back to the user-paid tap / an RPC airdrop (see V.requestTokensResilient).
 *  When every source fails, the manual "get SOL by hand" panel opens and watches the balance. */
async function getTokens(btn, out, quiet) {
  if (btn) btn.disabled = true; if (out) set(out, spin(T('Getting your free test tokens… (about 10 seconds)')), 'mut');
  const prog = (x) => { if (out) set(out, spin(x.via === 'sponsored' ? (x.n > 1 ? T('Still trying… attempt {n} of {of}', x) : T('Getting your free test tokens… (about 10 seconds)')) : T('Trying another source…')), 'mut'); };
  try {
    const r = await V.requestTokensResilient(KP, MV.address, { onAttempt: prog });
    delete S.faucetFail; stopFaucetWatch();
    await vaultReady().catch(() => {});
    mark('tokens'); const link = r.signature ? ` ${txLink(r.signature)}` : '';
    if (out) set(out, (r.sponsored ? T('✔ You received {n} free test VALK and a little SOL for fees.', { n: fmt(r.amount) }) : T('✔ You received {n} free test VALK.', { n: fmt(r.amount) })) + link, 'ok'); else toast(T('Free test tokens received')); refreshBal();
  } catch (er) {
    S.faucetFail = Date.now(); save(); renderFaucetHelp(); renderChecklist();
    if (out) set(out, esc(errMsg(er)) + ' ' + T('No worries — follow the steps below to get SOL by hand.'), 'bad'); else toast(errMsg(er)); throw er; }
  finally { if (btn) btn.disabled = false; }
}
// Manual fallback: copy address → faucet.solana.com (devnet) → the app polls the fee key's balance and carries on by itself.
let faucetWatchT = 0;
const stopFaucetWatch = () => { clearInterval(faucetWatchT); faucetWatchT = 0; };
const hasValkNow = () => !!(S && S.lastBal && BigInt(S.lastBal.valk) > 0n);
function renderFaucetHelp() {
  const c = $('faucetHelp'); if (!c || !S || !KP) return;
  const on = !!S.faucetFail && !hasValkNow() && !S.prog.tokensSkip;
  c.style.display = on ? '' : 'none'; $('fhAddr').textContent = KP.address;
  if (on) startFaucetWatch(); else stopFaucetWatch();
}
async function faucetTick(manual) {
  if (!S || !KP || (document.hidden && !manual)) return false;
  try {
    const k = await V.getBalances(KP.address); const base = faucetTick.base ??= k.lamports; faucetTick.hadValk ??= k.valk > 0n;
    if ((k.valk > 0n && !faucetTick.hadValk) || k.lamports >= base + 20000000n || (manual && k.lamports >= 100000000n)) {
      stopFaucetWatch(); const o = $('fhOut'); set(o, spin(T('✔ SOL arrived — continuing…')), 'mut');
      await vaultReady().catch(() => {});
      try { await getTokens(null, o, true); } catch (e) { set(o, T('✔ SOL arrived.') + ' ' + esc(errMsg(e)), 'bad'); }
      refreshBal(); return true;
    }
    if (manual) set($('fhOut'), T('No SOL yet — it can take up to a minute after you request it. We keep checking.'), 'mut');
  } catch (e) { if (manual) set($('fhOut'), esc(errMsg(e)), 'bad'); }
  return false;
}
function startFaucetWatch() {
  if (faucetWatchT || !S || !KP) return; const t0 = Date.now(); faucetTick.base = undefined; faucetTick.hadValk = undefined; faucetTick();
  faucetWatchT = setInterval(() => { if (Date.now() - t0 > 20 * 60000) return stopFaucetWatch(); faucetTick(); }, 4000);
}
$('bFhCopy').onclick = () => copy(KP.address);
$('bFhOpen').onclick = async () => { await copy(KP.address); window.open('https://faucet.solana.com/', '_blank', 'noopener'); };
$('bFhCheck').onclick = () => faucetTick(true);
$('bFhSkip').onclick = () => { S.prog.tokensSkip = Date.now(); save(); stopFaucetWatch(); renderFaucetHelp(); renderChecklist(); openSelfChat(); };
const openFaucetHelp = () => { S.faucetFail = S.faucetFail || Date.now(); save(); renderFaucetHelp(); scrollToEl($('faucetHelp')); };
$('bFaucet').onclick = () => getTokens($('bFaucet'), $('walOut')).catch(() => {});

// ── Swap to VALK (devnet demo) ──
const swTokens = () => V.swapNet().tokens;
const swHave = (b, t) => t.native ? b.lamports : b.valk;
function swQuoteText() {
  const sym = $('swSym').value, t = swTokens()[sym]; if (!t) return;
  try { const a = $('swAmt').value.trim(); if (!a) { $('swQuote').textContent = T('Demo rate: 1 {s} = {r} VALK (made-up number, not a market price).', { s: sym, r: t.rate }); return; }
    const q = V.swapQuote(sym, V.toBase(a, t.decimals)); $('swQuote').textContent = T('Your vault gets about {n} VALK at the demo rate 1 {s} = {r} VALK (made-up number, not a market price).', { n: fmt(q.out), s: sym, r: t.rate }); }
  catch (e) { $('swQuote').textContent = /too large/.test(e.message) ? e.message : /amount/.test(e.message) ? T('Enter a valid amount, like 5 or 0.01') : e.message; }
}
function swSync() {
  const t = swTokens()[$('swSym').value];
  $('bSwapClaim').style.display = t && t.native ? 'none' : '';
  const h = $('swSolHint'); if (h) h.style.display = t && t.native ? '' : 'none';
  swQuoteText();
}
async function renderSwap() {
  const sel = $('swSym'); if (!sel.options.length) Object.entries(swTokens()).forEach(([s, t]) => { const o = document.createElement('option'); o.value = s; o.textContent = s; o.title = t.native ? T('Practice SOL (devnet)') : T('Test token {s} (not the real coin)', { s }); sel.appendChild(o); });
  swSync();
  try { const rows = await Promise.all(Object.entries(swTokens()).map(async ([s, t]) => { const b = await V.getBalances(KP.address, t.native ? undefined : t.mint); return `${s}: <b>${esc(fmt(swHave(b, t), t.decimals))}</b>`; }));
    const v = await V.mainVaultBalances(ID.sk); $('swapBals').innerHTML = `ᛟ ${T('Vault')} VALK: <b>${esc(fmt(v.valk))}</b> · ᛟ ${T('Vault')} SOL: <b>${esc(fmt(v.sol))}</b> · ${T('fee key')} ` + rows.join(' · '); } catch (_) {}
}
$('swSym').onchange = swSync; $('swAmt').oninput = swQuoteText;
$('bSwapMax').onclick = async () => { const sym = $('swSym').value, t = swTokens()[sym]; try { const have = t.native ? (await V.mainVaultBalances(ID.sk)).sol : swHave(await V.getBalances(KP.address, t.mint), t); $('swAmt').value = V.fromBase(have.toString(), t.decimals); swQuoteText(); } catch (_) {} };
async function swapAction(kind) {
  const out = $('swapOut'); if (busy) return; busy = true; $('bSwap').disabled = $('bSwapClaim').disabled = true;
  try {
    const sym = $('swSym').value, t = swTokens()[sym];
    if (kind === 'claim') { if (t.native) throw new Error(T('SOL is not claimed here. Get practice SOL at faucet.solana.com (choose devnet), then swap it.')); set(out, spin(T('Getting free test {s}… (about 10 seconds)', { s: sym })), 'mut'); const r = await V.requestTestToken(KP, sym); set(out, T('✔ You received {n} free test {s}.', { n: esc(fmt(r.amount, t.decimals)), s: esc(sym) }) + ` ${txLink(r.signature)}`, 'ok'); }
    else {
      const a = V.toBase($('swAmt').value.trim(), t.decimals); set(out, spin('Swapping… (about 10 seconds)'), 'mut'); await vaultReady();
      if (t.native) { // the swap's SOL leg is signed by the fee key: move exactly that much out of the vault to it first
        const k = await V.getBalances(KP.address), need = BigInt(a) + 10000n;
        if (k.lamports < need + 3000000n) await V.vaultWithdrawExternal(ID.sk, S.vault, KP, KP.address, need, { asset: 'sol', persist: saveVault });
      }
      const r = await V.swapToValk(KP, sym, a, MV.address); set(out, T('✔ Swapped {a} {s} for {n} test VALK, delivered into your quantum vault (demo rate, not real money).', { a: esc($('swAmt').value.trim()), s: esc(sym), n: esc(fmt(r.amount)) }) + ` ${txLink(r.signature)}`, 'ok'); $('swAmt').value = ''; }
    renderSwap(); refreshBal();
  } catch (er) { set(out, esc(/amount/.test(er.message) && !/Not enough|enough/.test(er.message) ? T('Enter a valid amount, like 5 or 2.5') : errMsg(er)), 'bad'); }
  busy = false; $('bSwap').disabled = $('bSwapClaim').disabled = false;
}
$('bSwap').onclick = () => swapAction('swap'); $('bSwapClaim').onclick = () => swapAction('claim');

async function resolveContact(input) {
  const s = String(input || '').trim(); if (!s) throw new Error(T('Choose a friend or paste their ValkNet link'));
  if (s.startsWith('valk-stealth-pq:')) return V.parseContact(s);
  const l = V.parseLink(s.includes('#') ? s.slice(s.indexOf('#')) : '#c=' + s.replace(/^.*[=\/]/, ''));
  const id = l ? l.id : (/^[0-9a-f]{32}$/.test(s) ? s : null);
  if (id) { if (id === ME.id) return V.parseContact(ME.meta); if (S.contacts[id] && S.contacts[id].meta) return V.parseContact(S.contacts[id].meta); return V.dirGetAny(id); }
  throw new Error(T('That doesn’t look like a ValkNet link. Ask your friend to share their invite link from the Chat tab.'));
}
// Step-by-step progress for a payment (appSend reports check → vault → sign → send → notify → done).
const PAY_STEPS = [['check', TK('Checking your balance')], ['vault', TK('Creating their one-time vault')], ['sign', TK('Signing with your one-time Winternitz key')], ['send', TK('Sending the payment')], ['notify', TK('Sending them an encrypted note')]];
function payProgress(out) {
  const t0 = performance.now(), dur = {}; let cur = null, since = t0;
  const html = () => `<ol class="paysteps">${PAY_STEPS.map(([k, label]) => { const done = dur[k] != null, on = k === cur && !done;
    return `<li class="${done ? 'done' : on ? 'cur' : ''}">${done ? '✓' : on ? '<span class="spin"></span>' : '○'} ${esc(T(label))}${done ? `<small>${(dur[k] / 1000).toFixed(1)} s</small>` : ''}</li>`; }).join('')}</ol>`;
  const step = (k) => { if (k === cur) return; const now = performance.now(); if (cur && dur[cur] == null) dur[cur] = now - since; since = now; cur = k === 'done' ? null : k; set(out, html(), 'mut'); };
  set(out, html(), 'mut');
  return { step, html, total: () => (performance.now() - t0) / 1000 };
}
async function doSend(c, amt, memo, out, pg = null) {
  if (!pg) { pg = payProgress(out); pg.step('check'); }
  if (!S.vaultInit) await vaultReady(); // one-time vault setup; afterwards appSend checks and refills the fee key itself
  const self = c.id === ME.id;
  const r = await V.appSend(ID.sk, S.vault, KP, c, amt, memo, { persist: saveVault, onStep: pg.step, sigOpts: sigOptsFor(c.id), from: ME.id });
  const secs = pg.total().toFixed(1);
  if (!self) { upsertContact(c); pushMsg(c.id, { dir: 'out', k: 'cheque', text: T('You sent {a} VALK privately', { a: fmt(amt) }), sig: r.signature, ts: Date.now() }); }
  else S.prog.selfPays = (S.prog.selfPays || 0) + 1;
  mark('pay');
  const chip = (ok, txt) => `<span class="chip ${ok ? 'ok' : 'bad'}">${ok ? '✓' : '✗'} ${esc(txt)}</span>`;
  set(out, pg.html() + `<div class="chips">${chip(true, T('Confirmed on-chain'))} ${chip(!!r.delivered, r.delivered ? T('Note delivered via relay') : T('Note not delivered'))}</div>` + T('✔ Sent {a} VALK privately in {s} s, vault → vault (Winternitz signatures; your change stays in your vault under one-time key #{k}).', { a: fmt(amt), s: secs, k: r.position }) + ` ${txLink(r.signature)}<br>` + (self ? T('It will appear in your <b>Inbox</b> in a few seconds — tap “Move to my vault” there.') : r.delivered ? T('Your friend was notified with an encrypted note.') : `<span class="bad">${T('We couldn’t reach the message server. Copy this note and send it to them yourself:')}</span>`) +
    (r.delivered ? '' : `<div class="row"><button class="sm" id="bNoteRetry">${esc(T('Retry'))}</button></div><div class="box mono" style="margin-top:6px">${esc(r.note)}</div>`), 'ok');
  const nr = $('bNoteRetry'); if (nr) nr.onclick = async () => { nr.disabled = true; nr.textContent = T('Sending to relay…');
    try { await V.sendEnvelope({ k: 'cheque', note: r.note, f: ME.id, ts: Date.now() }, ID.sk, c, undefined, sigOptsFor(c.id)); nr.outerHTML = chip(true, T('Note delivered via relay')); } catch (_) { nr.disabled = false; nr.textContent = T('Retry'); toast(T('The message server isn’t answering. Please try again shortly.')); } };
  if (self) setTimeout(() => pollOnce(true), 2500);
  refreshBal(); return r;
}
$('bSend').onclick = async (e) => {
  const out = $('sendOut'); if (busy) return; busy = true; e.target.disabled = true;
  try {
    if (sendMode === 'confidential') { set(out, T('Private amount isn’t available in the app yet — switch back to “Private recipient” (stealth) or a regular transfer. See the note above.'), 'mut'); busy = false; e.target.disabled = false; return; }
    const amt = V.toBase($('amt').value || '', 9); if (BigInt(amt) <= 0n) throw new Error(T('Enter an amount first'));
    if (sendMode === 'public') {
      const to = $('toAddr').value.trim(); if (!V.isSolAddr(to)) throw new Error(T('Paste a valid Solana wallet address'));
      if (!confirm(T('⚠ This moves money OUT of your quantum vault to a regular Solana address.\n\nOnce there it is protected only by that wallet’s Ed25519 key, which a future quantum computer could break. It is also fully public.\n\nSend anyway?'))) { set(out, T('Cancelled — your money stays in your vault.'), 'mut'); busy = false; e.target.disabled = false; return; }
      set(out, spin(T('Withdrawing from your vault…')), 'mut'); await vaultReady();
      const r = await V.vaultWithdrawExternal(ID.sk, S.vault, KP, to, amt, { asset: $('asset').value, persist: saveVault }), sig = r.signature;
      mark('pay'); set(out, T('✔ Sent {a} {s} out of your vault.', { a: esc($('amt').value), s: $('asset').value.toUpperCase() }) + ` ${txLink(sig)}`, 'ok');
    } else { const c = await resolveContact($('toAddr').value.trim() || $('toContact').value); await doSend(c, amt, $('memo').value.trim(), out); }
    $('amt').value = ''; $('memo').value = ''; if (pending && pending.type === 'pay') { pending = null; renderPayReq(); } refreshBal();
  } catch (er) { set(out, esc(errMsg(er)), 'bad'); }
  busy = false; e.target.disabled = false; renderChecklist();
};
async function paySelf() {
  show('wallet'); sendMode = 'stealth'; renderWallet(); scrollToEl($('sendCard'));
  if (busy) return;
  const out = $('sendOut'), pg = payProgress(out); pg.step('check'); // progress from the first tap, not after the balance round-trip
  // a balance read in the last minute is good enough for this pre-check (appSend re-checks on chain); refresh in the background
  const lb = S.lastBal, fresh = lb && lb.at && Date.now() - lb.at < 60_000 && BigInt(lb.valk) >= 1000000000n && BigInt(lb.fee) + BigInt(lb.sol) >= 4000000n;
  const b = fresh ? (refreshBal().catch(() => null), { vault: { valk: BigInt(lb.valk), sol: BigInt(lb.sol) }, fee: { lamports: BigInt(lb.fee) } }) : await refreshBal();
  if (b && (b.vault.valk < 1000000000n || b.fee.lamports + b.vault.sol < 4000000n)) {
    const need = [b.vault.valk < 1000000000n ? T('at least 1 VALK') : '', b.fee.lamports + b.vault.sol < 4000000n ? T('about 0.004 SOL for network fees') : ''].filter(Boolean).join(' + ');
    set($('sendOut'), T('A private payment needs {need}. You have {v} VALK and {s} SOL. Tap “Get free test tokens” (it includes both), or', { need, v: fmt(b.vault.valk), s: fmt(b.fee.lamports + b.vault.sol) }) + ' <a href="#" id="payNeedSol">' + T('get SOL by hand') + '</a>.', 'bad');
    const l = $('payNeedSol'); if (l) l.onclick = (ev) => { ev.preventDefault(); openFaucetHelp(); }; return; }
  if (busy) return; busy = true;
  try { await doSend(V.parseContact(ME.meta), '1000000000', T('test payment to myself'), out, pg); } catch (er) { set($('sendOut'), esc(errMsg(er)), 'bad'); }
  busy = false; renderChecklist();
}
$('bPaySelf').onclick = paySelf;

// ── payment requests (#pay=…) ──
$('bReqMake').onclick = () => {
  try {
    const a = $('reqAmt').value.trim(); if (a) V.toBase(a);
    const link = V.makeLink(origin(), { type: 'pay', id: ME.id, name: myName(), amount: a, memo: $('reqMemo').value });
    set($('reqOut'), `<div class="flexqr"><div class="qr">${qrSvg(link)}</div><div><div class="box mono">${esc(link)}</div><div class="row"><button class="sm" id="reqCopy">${T('Copy')}</button><button class="sm pri" id="reqShare">${T('Share…')}</button></div></div></div>`);
    $('reqCopy').onclick = () => copy(link); $('reqShare').onclick = () => share(a ? T('Please pay {a} VALK privately on ValkNet (practice network)', { a }) : T('Please pay me privately on ValkNet (practice network)'), link);
  } catch (e) { set($('reqOut'), T('Enter a valid amount, like 5 or 2.5'), 'bad'); }
};
function renderPayReq() {
  const c = $('payReq'); if (!pending || pending.type !== 'pay') { c.style.display = 'none'; return; }
  c.style.display = ''; const who = pending.name ? esc(pending.name) : T('A friend');
  $('payReqText').innerHTML = (pending.amount ? T('<b>{w}</b> asks for <b>{a} VALK</b>', { w: who, a: esc(pending.amount) }) : T('<b>{w}</b> asks for a payment', { w: who })) + `${pending.memo ? ' — “' + esc(pending.memo) + '”' : ''}.<div class="mut" style="margin-top:4px">${T('It will be sent privately. Nothing leaves your wallet until you tap Send.')}</div>`;
}
$('bPayReqGo').onclick = async () => {
  try {
    const c = await resolveContact(pending.id); sendMode = 'stealth'; renderWallet();
    $('toContact').value = ''; $('toAddr').value = pending.id; if (pending.amount) $('amt').value = pending.amount; if (pending.memo) $('memo').value = pending.memo;
    scrollToEl($('sendCard')); set($('sendOut'), T('Ready to pay {n} — check the amount and tap Send.', { n: esc(pending.name || T('your friend')) }), 'mut');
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
  $('dotPriv').style.display = 'none'; try { renderInherit(); } catch (e) { console.error('legacy', e); }
  const L = $('chqList');
  if (!S.cheques.length) { L.innerHTML = T('<div class="empty"><b>Nothing here yet</b>When someone pays you privately it appears automatically. Want to see it work?<div class="row"><button class="sm" id="emptyTry">Pay myself 1 VALK</button><button class="sm ghost" id="emptyShare">Share my link</button></div></div>'); $('emptyTry').onclick = paySelf; $('emptyShare').onclick = () => share(T('Pay me privately on ValkNet (practice network)'), inviteLink()); return; }
  L.innerHTML = S.cheques.map((c, i) => `<div class="it" style="cursor:default"><div class="av">${c.vault ? 'ᛟ' : 'ᛉ'}</div><div class="nm"><b>${fmt(c.amount)} VALK ${c.status === 'claimed' ? T('<span class="ok">· in your vault</span>') : c.status === 'vault' ? T('<span class="ok">· in your quantum vault</span>') : ''}${c.vault ? T(' <span class="pqb" title="Held by a WinterWallet PDA: spending needs a Winternitz (hash-based) one-time signature, not an Ed25519 key">ᛟ Quantum vault</span>') : ''}</b>
    <small>${c.from && S.contacts[c.from] ? esc(S.contacts[c.from].name || S.contacts[c.from].fp) + ' · ' : ''}${c.memo ? '“' + esc(c.memo) + '” · ' : ''}${new Date(c.ts).toLocaleDateString()}</small>
    <small id="chqb${i}"></small></div>${c.status === 'claimed' ? `<a class="sm" href="${V.explorerAddr(c.vault || c.address)}" target="_blank" rel="noopener">↗</a>`
      : c.vault ? `<div class="col">${c.status !== 'vault' ? `<button class="sm" data-secure="${i}" title="${T('Rotate the vault to a key only you hold; the VALK stays in the vault')}">${T('Keep in vault')}</button>` : ''}<button class="sm pri" data-claim="${i}">${T('Move to my vault')}</button><button class="sm ghost" data-ext="${i}" title="${T('Send to another address (links the payment to it)')}">${T('Elsewhere…')}</button></div>`
      : `<button class="sm pri" data-claim="${i}">${T('Claim')}</button>`}</div>`).join('');
  S.cheques.forEach((c, i) => { if (c.vault && c.status !== 'claimed') vaultStatusLine(c, i); });
  S.cheques.forEach((c, i) => { if (c.status !== 'claimed' && !c.vault) V.getBalances(c.address, c.mint || V.VALK_MINT).then((b) => { const el = $('chqb' + i); if (el) el.textContent = b.valk > 0n ? T('Waiting for you on the blockchain ✓') : T('Waiting for the payment to confirm…'); }).catch(() => {}); });
  L.querySelectorAll('[data-claim]').forEach((b) => b.onclick = () => claim(+b.dataset.claim, b));
  L.querySelectorAll('[data-secure]').forEach((b) => b.onclick = () => secureVault(+b.dataset.secure, b));
  L.querySelectorAll('[data-ext]').forEach((b) => b.onclick = () => claimExternal(+b.dataset.ext, b));
}
const openedOf = (c) => ({ note: V.parseNote(c.note), keypair: V.edKeypair(V.b58dec(c.seed)), vseed: V.b58dec(c.vseed) });
function vaultStatusLine(c, i) {
  V.vaultStatus(openedOf(c), ID.sk, c.mint || V.VALK_MINT).then((st) => { const el = $('chqb' + i); if (!el) return;
    el.textContent = !st.initialised ? T('Vault is being created…') : st.amount === 0n ? T('Vault is empty') : st.ownerOnly ? T('{n} VALK locked · only your key can move it (one-time key #{k})', { n: fmt(st.amount), k: st.position }) : T('{n} VALK locked · tap “Keep in vault” to rotate it to a key only you hold', { n: fmt(st.amount) }); }).catch(() => {});
}
async function secureVault(i, btn) {
  const c = S.cheques[i]; btn.disabled = true; btn.innerHTML = '<span class="spin"></span>Rotating';
  try { c.vst ||= { pos: 1, pending: null }; const r = await V.vaultClaim(openedOf(c), ID.sk, { feeKp: KP, mint: c.mint || V.VALK_MINT, st: c.vst, persist: saveVault }); c.status = 'vault'; c.claimTxs = (c.claimTxs || []).concat(r.txs); mark('pay'); save(); toast(T('Done — the vault now answers only to your Winternitz key')); renderCheques(); }
  catch (e) { toast(errMsg(e)); btn.disabled = false; btn.textContent = T('Keep in vault'); }
}
async function claim(i, btn) {
  const c = S.cheques[i]; btn.disabled = true; btn.innerHTML = '<span class="spin"></span>Claiming';
  if (c.vault) {
    try { await vaultReady(); c.vst ||= { pos: 1, pending: null }; const r = await V.vaultClaim(openedOf(c), ID.sk, { dest: MV.address, feeKp: KP, mint: c.mint || V.VALK_MINT, st: c.vst, persist: saveVault }); c.status = 'claimed'; c.claimTxs = (c.claimTxs || []).concat(r.txs); mark('pay'); save(); toast(T('Done — moved into your own quantum vault (Winternitz signature)')); renderCheques(); refreshBal(); }
    catch (e) { toast(errMsg(e)); btn.disabled = false; btn.textContent = T('Move to my vault'); }
    return;
  }
  try { await vaultReady(); const txs = await V.stealthClaim(V.edKeypair(V.b58dec(c.seed)), MV.address, c.mint || V.VALK_MINT); c.status = 'claimed'; c.claimTxs = txs; mark('pay'); save(); toast(T('Done — the money is in your quantum vault')); renderCheques(); refreshBal(); }
  catch (e) { toast(errMsg(e)); btn.disabled = false; btn.textContent = T('Claim'); }
}
/** Non-default: withdraw a vault payment to an outside address, after an explicit warning. */
async function claimExternal(i, btn) {
  const c = S.cheques[i], to = String(prompt(T('Paste the Solana address to send this payment to:')) || '').trim(); if (!to) return;
  if (!V.isSolAddr(to)) { toast(T('Paste a valid Solana wallet address')); return; }
  if (!confirm(T('⚠ Sending this payment to an outside address links it to that address on the public blockchain. The money also leaves quantum-resistant storage: there it is protected only by that wallet’s Ed25519 key.\n\nThe private choices are “Keep in vault” (no link) or “Move to my vault”.\n\nSend it to {a}… anyway?', { a: to.slice(0, 8) }))) return;
  btn.disabled = true; btn.innerHTML = '<span class="spin"></span>' + esc(T('Sending'));
  try { await vaultReady(); c.vst ||= { pos: 1, pending: null }; const r = await V.vaultClaim(openedOf(c), ID.sk, { dest: to, feeKp: KP, mint: c.mint || V.VALK_MINT, st: c.vst, persist: saveVault }); c.status = 'claimed'; c.ext = to; c.claimTxs = (c.claimTxs || []).concat(r.txs); mark('pay'); await save(); toast(T('Sent to the outside address')); renderCheques(); }
  catch (e) { toast(errMsg(e)); btn.disabled = false; btn.textContent = T('Elsewhere…'); }
}
$('bScan').onclick = () => pollOnce(true);
$('bChqOpen').onclick = () => {
  try {
    let t = $('chqIn').value.trim(), from = null;
    if (t.startsWith(V.PQ_MAGIC) || t.startsWith('ᚹᚨᛚᚲ')) { const o = V.openEnvelope(t, ID.sk); if (o.body.k !== 'cheque') throw new Error(T('That is a chat message, not a payment note')); t = o.body.note; from = o.body.f; }
    const added = addCheque(t, from); set($('chqOut'), added ? T('✔ This payment is yours. Tap Claim above to move it into your wallet.') : T('This payment is already in your list.'), 'ok'); renderCheques();
  } catch (e) { set($('chqOut'), T('This note isn’t for you (or it’s damaged): ') + esc(e.message), 'bad'); }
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
function sweepAll() { Object.keys(S.msgs || {}).forEach((id) => sweepChat(id)); const now = Date.now(); for (const [cid, s] of Object.entries(S.ses || {})) if (s && s.burnAt && s.burnAt <= now) burnSession(cid, true); save(); }
function renderChat() {
  if (room) return renderRoom();
  $('chatHome').style.display = ''; $('chatRoom').style.display = 'none';
  const link = inviteLink(); $('myLink').textContent = link; $('myFp').textContent = V.selfRuneFingerprint(partyOf(ME.route, V.hexOf(MY_SIG().h))); $('myQr').innerHTML = qrSvg(link); $('myName').value = S.name || '';
  const L = $('convList'), ids = Object.keys(S.contacts).sort((a, b) => lastTs(b) - lastTs(a));
  L.innerHTML = ids.length ? ids.map((id) => { const c = S.contacts[id], last = (S.msgs[id] || []).slice(-1)[0], me = id === ME.id;
    return `<div class="it" data-room="${id}" role="button" tabindex="0"><div class="av notranslate" translate="no">${me ? '✉' : esc((c.name || c.fp).slice(0, 1).toUpperCase())}</div><div class="nm"><b>${esc(contactName(id))} ${c.verified && !me ? `<span class="pill">${T('verified')}</span>` : ''}${c.unread ? ` <span class="pill">${T('{n} new', { n: c.unread })}</span>` : ''}</b><small>${last ? esc((last.dir === 'out' ? T('You:') + ' ' : '') + last.text) : T('No messages yet')}</small></div></div>`; }).join('')
    : `<div class="empty"><b>${T('No chats yet')}</b>${T('Start with a note to yourself: it is encrypted and sent through the relays exactly like a real chat. Then invite a friend or paste their link.')}<div class="row"><button class="sm pri" id="chatSelf">${T('✉ Note to self')}</button><button class="sm" id="chatNew">${T('➕ New chat')}</button></div></div>`;
  L.querySelectorAll('[data-room]').forEach((e) => { e.onclick = () => { room = e.dataset.room; renderRoom(); }; e.onkeydown = (k) => { if (k.key === 'Enter') e.onclick(); }; });
  const sb = $('chatSelf'); if (sb) sb.onclick = openSelfChat;
  const nb = $('chatNew'); if (nb) nb.onclick = openNewChat;
}
const contactName = (id) => (id === ME.id ? T('Note to self') : (S.contacts[id] && S.contacts[id].name && T(S.contacts[id].name)) || T('Friend'));
function openSelfChat() { selfContact(); room = ME.id; if (curView !== 'chat') show('chat'); else renderRoom(); setTimeout(() => $('msgIn').focus(), 60); }
function openNewChat() { room = null; if (curView !== 'chat') show('chat'); else renderChat(); const c = $('addCard'); c.open = true; scrollToEl(c, 'center'); setTimeout(() => $('addIn').focus({ preventScroll: true }), 350); }
$('bNoteSelf').onclick = openSelfChat; $('bNewChat').onclick = openNewChat;
$('bInviteFriend').onclick = () => share(T('Message me or pay me privately on ValkNet (practice network)'), inviteLink());
const lastTs = (id) => ((S.msgs[id] || []).slice(-1)[0] || {}).ts || S.contacts[id].added || 0;
function selfContact() { if (!S.contacts[ME.id]) { S.contacts[ME.id] = { meta: ME.meta, name: TK('Note to self'), fp: ME.fp, added: Date.now(), unread: 0 }; save(); } }
function renderRoom() {
  const c = S.contacts[room]; if (!c) { room = null; return renderChat(); }
  c.unread = 0; const ms = sweepChat(room); save();
  $('chatHome').style.display = 'none'; $('chatRoom').style.display = '';
  $('roomName').textContent = contactName(room);
  const selfChat = room === ME.id;
  let pair = '';
  try { if (c.meta) pair = V.runeFingerprint(partyOf(ME.route, c.sigH ? V.hexOf(MY_SIG().h) : null), partyOf(V.parseContact(c.meta).route, c.sigH)); } catch (_) {}
  $('roomFp').textContent = pair ? V.parseRuneFp(pair).slice(0, 5) : '';
  $('roomRunes').textContent = pair;
  const lab = $('roomVerifiedLab'); if (lab) lab.style.display = c.verified && !selfChat ? '' : 'none';
  const vb = $('bVerifyContact'); if (vb) { vb.style.display = selfChat || !pair ? 'none' : ''; vb.textContent = c.verified ? T('Remove verification') : T('Mark as verified'); }
  const note = $('roomSafeNote');
  if (note && selfChat) note.innerHTML = T('This is a chat with yourself — these runes are just for practice. With a friend, compare the pair in person or by another channel.<br><span class="notranslate" translate="no">Это чат с собой, руны здесь для тренировки. С другом сверяйте парный код лично или по другому каналу.</span>');
  else if (note) note.innerHTML = T('<b>Compare these runes with your contact in person or by another channel. If they match, nobody is in the middle.</b><br><span class="notranslate" translate="no">Сверьте эти руны с контактом лично или по другому каналу. Если они совпадают, посередине никого нет.</span>');
  const sel = $('ttlSel'); if (sel && document.activeElement !== sel) sel.value = String(chatTtl(room));
  renderSes(c, selfChat);
  const conv = $('conv');
  conv.innerHTML = ms.length ? ms.map((m) => {
    const left = m.exp ? Math.max(0, Number(m.exp) - Date.now()) : 0;
    const ttlNote = m.exp ? ` · <span class="ttl">${left < 60000 ? T('disappears in under a minute') : T('disappears at {t}', { t: new Date(m.exp).toLocaleString() })}</span>` : '';
    return `<div class="msg ${m.dir}${m.k === 'cheque' ? ' cheque' : ''}${m.k === 'sys' ? ' sys' : ''}${m.ses ? ' ses' : ''}">${m.k === 'cheque' ? 'ᛉ ' : ''}${esc(m.text)}<small>${new Date(m.ts).toLocaleString()}${m.sig ? ' · <a href="' + V.explorerTx(m.sig) + '" target="_blank" rel="noopener">' + T('view payment ↗') + '</a>' : ''}${m.unverified ? ' · <span class="bad">couldn’t verify sender</span>' : ''}${m.pq ? ' · <span class="pqb" title="Signed with Ed25519 + ML-DSA-65 (FIPS 204) by the key pinned for this contact">ᛟ PQ-signed</span>' : ''}${m.ses ? ' · <span class="pqb notranslate" translate="no" title="ephemeral session">ᛟ⧗</span>' : ''}${ttlNote}</small></div>`;
  }).join('')
    : (room === ME.id ? `<div class="empty"><b>${T('Your private notepad ✉')}</b>${T('Type anything and press Send. It is encrypted on this device, travels through the relays and comes back — exactly like a message to a friend.')} <b>${T('No tokens or SOL needed.')}</b></div>`
      : `<div class="empty"><b>${T('Say hello 👋')}</b>${T('Only you and {n} can read this. Messages are encrypted on your device before they leave it.', { n: esc(c.name || T('your friend')) })}</div>`);
  conv.scrollTop = conv.scrollHeight;
}
$('ttlSel').onchange = () => { if (!room) return; S.ttl ||= {}; S.ttl[room] = Number($('ttlSel').value) || 0; sweepChat(room); save(); renderRoom(); toast(S.ttl[room] ? T('New messages in this chat will disappear after the timer') : T('Disappearing messages off')); }
$('bBack').onclick = () => { room = null; renderChat(); };
$('bCopyRunes').onclick = () => { const t = $('roomRunes').textContent; if (t) copy(t); };
$('bVerifyContact').onclick = () => {
  if (!room || room === ME.id || !S.contacts[room]) return;
  const c = S.contacts[room]; c.verified = c.verified ? 0 : Date.now(); save(); renderRoom();
  toast(c.verified ? T('Contact marked as verified') : T('Verification removed'));
};

// ── ephemeral quantum sessions: fresh hybrid keys per chat, a new key per message, burn on both devices ──
const sesOf = (cid) => ((S.ses ||= {})[cid] || null);
const sesLive = (cid) => { const s = sesOf(cid); return s && s.cur ? s : null; };
function sesWire(cid, wire, exp) { const c = S.contacts[cid]; return V.sendEnvelope({ k: 'ses', f: ME.id, ts: Date.now(), ...wire }, ID.sk, V.parseContact(c.meta), exp || undefined, sigOptsFor(cid)); }
function sesArm(cid) { const s = sesOf(cid), a = Number((S.sesAuto || {})[cid]) || 0; if (s) s.burnAt = a ? Date.now() + a : 0; }
function sesNote(cid, text) { pushMsg(cid, { dir: 'in', k: 'sys', text, ts: Date.now() }); }
function burnLocal(cid, text, sid = null) {
  const s = sesOf(cid), old = sid || (s && s.sid); V.sesBurn(s); delete S.ses[cid];
  S.msgs[cid] = (S.msgs[cid] || []).filter((m) => !m.ses || (old && m.ses !== old));
  if (text) sesNote(cid, text); else save();
}
async function burnSession(cid, auto) {
  const s = sesOf(cid); if (!s) return; const sid = s.sid;
  burnLocal(cid, auto ? T('🔥 Session auto-burned. Its messages can’t be read anymore.') : T('🔥 Session burned. Its messages can’t be read anymore.'));
  try { await sesWire(cid, { t: 'burn', sid }); } catch (_) {}
}
function renderSes(c, selfChat) {
  const box = $('sesBox'); if (!box) return;
  const off = selfChat || !c.meta; box.style.display = off ? 'none' : ''; if (off) return;
  const s = sesOf(room), live = !!(s && s.cur);
  $('sesRunes').textContent = live ? [...V.sesRunes(s)].join(' ') : 'ᛟ ᛟ ᛟ ᛟ ᛟ ᛟ';
  $('sesRunes').classList.toggle('off', !live); box.classList.toggle('live', live);
  $('sesState').textContent = live ? T('Session active · compare these runes with your friend. If they match, nobody intercepted the keys.') + (s.burnAt ? ' · ' + T('Auto-burn at {t}', { t: new Date(s.burnAt).toLocaleString() }) : '')
    : s ? T('Waiting for your friend to join the session…') : T('No session yet. Messages use your long-term keys.');
  $('bSesStart').style.display = live ? 'none' : ''; $('bSesRotate').style.display = live ? '' : 'none'; $('bSesBurn').style.display = s ? '' : 'none';
  const sel = $('sesAuto'); if (document.activeElement !== sel) sel.value = String(Number((S.sesAuto || {})[room]) || 0);
}
async function handleSes(cid, b, exp, pqSig) {
  const s = sesOf(cid);
  if (b.t === 'init') {
    let r; try { r = V.sesAccept(s, b); } catch (_) { return false; } if (!r) return false;
    if (s && s.sid !== r.state.sid) burnLocal(cid, '', s.sid); // the friend started over: the old session is gone
    (S.ses ||= {})[cid] = r.state; if (r.state.cur.ep === 0) sesArm(cid);
    sesNote(cid, r.state.cur.ep === 0 ? T('ᛟ Ephemeral session started. Compare the runes with your friend.') : T('ᚱ Session keys rotated, the runes changed. Compare them again.'));
    sesWire(cid, r.wire).catch(() => {}); return true;
  }
  if (b.t === 'acc') { let ok = false; try { ok = V.sesFinish(s, b); } catch (_) {} if (!ok) return false; if (s.cur.ep === 0) sesArm(cid); sesNote(cid, s.cur.ep === 0 ? T('ᛟ Ephemeral session started. Compare the runes with your friend.') : T('ᚱ Session keys rotated, the runes changed. Compare them again.')); return true; }
  if (b.t === 'burn') { if (!s || s.sid !== b.sid) return false; burnLocal(cid, T('🔥 Your friend burned the session. Its messages can’t be read anymore.')); return true; }
  if (b.t === 'm') {
    let text; try { text = V.sesDecrypt(s, b); } catch (_) { sesNote(cid, T('🔥 A message from a burned session can’t be read')); return true; }
    pushMsg(cid, { dir: 'in', k: 'msg', text: String(text).slice(0, 4000), ts: Number(b.ts) || Date.now(), exp: exp || undefined, pq: pqSig || undefined, ses: s.sid }); mark('chat'); return true;
  }
  return false;
}
$('bSesStart').onclick = async () => {
  const cid = room; if (!cid || cid === ME.id || !S.contacts[cid] || !S.contacts[cid].meta) return;
  $('roomState').innerHTML = spin(T('Starting session…'));
  try { const old = sesOf(cid); if (old) burnLocal(cid, ''); const n = V.sesNew(); (S.ses ||= {})[cid] = n.state; save(); await sesWire(cid, n.wire); $('roomState').textContent = T('Waiting for your friend to join the session…'); }
  catch (e) { $('roomState').innerHTML = '<span class="bad">' + esc(errMsg(e)) + '</span>'; }
  if (room === cid) renderRoom();
};
$('bSesRotate').onclick = async () => {
  const cid = room, s = sesLive(cid); if (!s) return;
  $('roomState').innerHTML = spin(T('Rotating keys…'));
  try { const w = V.sesRotate(s); save(); await sesWire(cid, w); $('roomState').textContent = ''; } catch (e) { $('roomState').innerHTML = '<span class="bad">' + esc(errMsg(e)) + '</span>'; }
};
$('bSesBurn').onclick = async () => { const cid = room; if (!cid || !sesOf(cid) || !confirm(T('Burn this session? Its keys and this chat’s session messages will be wiped on both devices.'))) return; await burnSession(cid, false); if (room === cid) renderRoom(); };
$('sesAuto').onchange = () => { if (!room) return; (S.sesAuto ||= {})[room] = Number($('sesAuto').value) || 0; if (sesLive(room)) sesArm(room); save(); renderRoom(); };
$('bMsg').onclick = sendMsg; $('msgIn').onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMsg(); } };
// Relay status line: ✓ Encrypted → ⟳ Sending to relay → ✓ Delivered to N relay(s), or ✗ + Retry.
function relayStatus(stage, n, msg) {
  const el = $('roomState'), c = (cls, s) => `<span class="chip ${cls}">${s}</span>`;
  const enc = stage === 'enc' ? c('cur', '<span class="spin"></span>' + esc(T('Encrypting…'))) : c('ok', '✓ ' + esc(T('Encrypted')));
  const snd = stage === 'enc' ? c('', '○ ' + esc(T('Relay'))) : stage === 'send' ? c('cur', '<span class="spin"></span>' + esc(T('Sending to relay…'))) : stage === 'ok' ? c('ok', '✓ ' + esc(T('Delivered to {n} relay(s)', { n }))) : stage === 'local' ? c('bad', '! ' + esc(T('Relay unreachable'))) : c('bad', '✗ ' + esc(T('Not delivered')));
  el.innerHTML = enc + ' ' + snd + (stage === 'local' ? ' ' + c('ok', '✓ ' + esc(T('Saved on this device'))) : '') + (stage === 'err' ? ` <button class="sm" id="bMsgRetry">${esc(T('Retry'))}</button> <small class="bad">${esc(msg || '')}</small>` : '');
  const rb = $('bMsgRetry'); if (rb) rb.onclick = sendMsg;
}
// One send path for the chat room and the home “Note to self” card. Returns { local, delivered, packet, plain } (plain = what we get back when we decrypt our own envelope).
async function sendCore(cid, t, onStage = () => {}) {
  const c = S.contacts[cid], ttl = chatTtl(cid), now = Date.now(), exp = ttl ? now + ttl : 0;
  const ss = cid !== ME.id && sesLive(cid); let res = null, local = false, packet = null, plain = t;
  onStage('enc');
  try {
    if (ss) {
      const w = V.sesEncrypt(ss, t); save(); onStage('send'); res = await sesWire(cid, { ...w, ts: now }, exp);
      if (V.sesNeedsRotate(ss)) { try { const rw = V.sesRotate(ss); save(); sesWire(cid, rw).catch(() => {}); } catch (_) {} }
    } else {
      const e = V.clampRelayExp(exp || undefined), contact = V.parseContact(c.meta), body = { k: 'msg', b: t, f: ME.id, ts: now };
      packet = V.sealEnvelopeEx(e ? { ...body, exp: e } : body, ID.sk, contact, sigOptsFor(cid)); onStage('send');
      try { const o = V.openEnvelope(packet.packet, ID.sk); if (o && o.body && typeof o.body.b === 'string') plain = o.body.b; } catch (_) {}
      res = await V.relayPostMulti(contact.mbox, packet.packet, e || undefined);
    }
  } catch (er) {
    if (cid !== ME.id) throw er;
    local = true; // a note to yourself never needs the network (or any SOL): keep it on this device when the relay is down
  }
  pushMsg(cid, { dir: 'out', k: 'msg', text: t, ts: now, exp: exp || undefined, ...(ss ? { ses: ss.sid } : {}) }); mark('chat');
  return { local, delivered: (res && res.delivered && res.delivered.length) || 1, packet, plain };
}
async function sendMsg() {
  const t = $('msgIn').value.trim(); if (!t || !room) return; const cid = room;
  relayStatus('enc');
  try {
    const r = await sendCore(cid, t, (st) => relayStatus(st));
    $('msgIn').value = ''; renderRoom();
    if (r.local) relayStatus('local'); else relayStatus('ok', r.delivered);
  }
  catch (e) { relayStatus('err', 0, errMsg(e)); }
}
// ── home screen: “Note to self” one-tap card ──
const statusChips = (r) => { const c = (cls, s) => `<span class="chip ${cls}">${s}</span>`;
  return c('ok', '✓ ' + esc(T('Encrypted'))) + ' ' + (r.local ? c('bad', '! ' + esc(T('Relay unreachable'))) + ' ' + c('ok', '✓ ' + esc(T('Saved on this device'))) : c('ok', '✓ ' + esc(T('Delivered to {n} relay(s)', { n: r.delivered })))); };
function showSelfNoteResult(r) {
  const box = $('snResult'); box.style.display = '';
  $('snPlain').textContent = r.plain;
  $('snStatus').innerHTML = statusChips(r);
  if (r.packet && r.packet.frame) {
    const b64 = V.b64std(r.packet.frame), cut = b64.length > 120;
    $('snCipher').textContent = b64.slice(0, 120) + (cut ? '…' : '');
    $('snCipherNote').textContent = T('Base64 of the hybrid X25519 + ML-KEM-768 envelope: {n} characters in total, first 120 shown. This is what the relay stores and forwards — it cannot read it.', { n: b64.length });
    $('snEnc').style.display = '';
  } else $('snEnc').style.display = 'none';
}
async function sendSelfNoteHome() {
  const btn = $('bSnSend'); if (btn.disabled) return;
  const t = $('snIn').value.trim() || T('Hello from me ✉');
  selfContact(); btn.disabled = true; btn.textContent = T('Sending…');
  const c = (cls, s) => `<span class="chip ${cls}">${s}</span>`;
  $('snResult').style.display = ''; $('snPlain').textContent = t; $('snEnc').style.display = 'none';
  const stage = (st) => { $('snStatus').innerHTML = st === 'enc' ? c('cur', '<span class="spin"></span>' + esc(T('Encrypting…'))) : c('ok', '✓ ' + esc(T('Encrypted'))) + ' ' + c('cur', '<span class="spin"></span>' + esc(T('Sending to relay…'))); };
  try { const r = await sendCore(ME.id, t, stage); showSelfNoteResult(r); $('snIn').value = ''; renderChecklist(); }
  catch (e) { $('snStatus').innerHTML = c('bad', '✗ ' + esc(errMsg(e))); }
  btn.disabled = false; btn.textContent = T('✉ Send a note to myself');
}
$('bSnSend').onclick = sendSelfNoteHome;
$('snIn').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); sendSelfNoteHome(); } };
$('bSnOpen').onclick = () => openSelfChat();
$('bPayContact').onclick = () => { sendMode = 'stealth'; show('wallet'); renderWallet(); $('toContact').value = room; $('toAddr').value = ''; scrollToEl($('sendCard')); $('amt').focus(); };
$('bMyCopy').onclick = () => copy(inviteLink());
$('bMyFull').onclick = () => copy(ME.meta);
$('bMyShare').onclick = () => share(T('Message me or pay me privately on ValkNet (practice network)'), inviteLink());
$('myName').oninput = (e) => { S.name = e.target.value.replace(/[<>]/g, '').slice(0, 24); save(); const l = inviteLink(); $('myLink').textContent = l; $('myQr').innerHTML = qrSvg(l); };
function upsertContact(c, name) {
  const ex = S.contacts[c.id] || {};
  const same = ex.meta === c.meta;
  S.contacts[c.id] = { meta: c.meta, name: name || ex.name || '', fp: c.fp, added: ex.added || Date.now(), unread: ex.unread || 0, verified: same ? ex.verified : 0, ...(same && ex.sigH ? { sigH: ex.sigH, sigPk: ex.sigPk, pkAck: ex.pkAck } : {}) };
  save(); return c;
}
async function addContact(input, name) {
  const c = await resolveContact(input); if (c.id === ME.id) throw new Error(T('That’s your own link'));
  return upsertContact(c, name);
}
$('bAdd').onclick = async () => {
  try { const l = V.parseLink($('addIn').value.includes('#') ? $('addIn').value.slice($('addIn').value.indexOf('#')) : ''); const c = await addContact($('addIn').value, $('addName').value.trim() || (l && l.name)); $('addIn').value = ''; $('addName').value = ''; set($('addOut'), ''); $('addCard').open = false; room = c.id; renderRoom(); toast(T('Chat with {n} is ready', { n: contactName(c.id) })); setTimeout(() => $('msgIn').focus(), 60); }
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
  if (!('BarcodeDetector' in window)) { $('qrHint').textContent = T('This browser can’t scan with the camera. Upload a QR picture, or paste the link in the field.'); return; }
  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('no camera');
    const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    qrStream = st; v.srcObject = st; v.style.display = 'block'; await v.play();
    $('qrHint').textContent = T('Point the camera at an invite, payment link, or wallet QR.');
    const my = ++qrTick;
    const loop = async () => {
      if (my !== qrTick) return;
      try { const val = await detectBitmap(v); if (val) { const cb = qrOnResult; stopScan(); if (cb) cb(val); return; } } catch (_) {}
      requestAnimationFrame(loop);
    };
    loop(); setTimeout(() => { if (my === qrTick) stopScan(); }, 60000);
  } catch (e) {
    $('qrHint').textContent = T('Camera isn’t available. Upload a QR picture, or paste the link in the field.');
  }
}
$('bQrStop').onclick = stopScan;
$('qrFile').onchange = async (e) => {
  const f = e.target.files && e.target.files[0]; e.target.value = '';
  if (!f) return;
  try {
    if (!('BarcodeDetector' in window) || !('createImageBitmap' in window)) { toast(T('This browser can’t read a QR image — paste the link instead')); return; }
    const bmp = await createImageBitmap(f);
    const val = await detectBitmap(bmp); bmp.close && bmp.close();
    if (!val) { toast(T('No QR found in that picture')); return; }
    const cb = qrOnResult; stopScan(); if (cb) cb(val);
  } catch (er) { toast(T('Couldn’t read that image')); }
};
function applyScanned(val, dest) {
  const p = V.parseScannedText(val);
  if (!p || p.kind === 'unknown') { toast(T('That QR isn’t a ValkNet link or wallet address')); return; }
  if (dest === 'add') {
    $('addIn').value = (p.kind === 'invite' || p.kind === 'pay') ? (p.text.includes('#') ? p.text : V.makeLink(origin(), p.link)) : p.text;
    if (p.link && p.link.name) $('addName').value = p.link.name;
    toast(T('QR scanned — tap Add'));
    const card = $('addCard'); if (card) card.open = true;
    return;
  }
  // dest === 'pay'
  if (p.kind === 'pay') {
    pending = { type: 'pay', id: p.link.id, name: p.link.name, amount: p.link.amount, memo: p.link.memo };
    sendMode = 'stealth'; show('wallet'); renderWallet();
    $('toContact').value = ''; $('toAddr').value = p.link.id; if (p.link.amount) $('amt').value = p.link.amount; if (p.link.memo) $('memo').value = p.link.memo;
    set($('sendOut'), T('QR payment request loaded — check the amount and tap Send.'), 'mut');
    return;
  }
  if (p.kind === 'invite' || p.kind === 'meta') {
    sendMode = 'stealth'; show('wallet'); renderWallet();
    $('toAddr').value = p.kind === 'meta' ? p.text : (p.text.includes('#') ? p.text : V.makeLink(origin(), p.link));
    set($('sendOut'), T('QR scanned. Enter an amount and tap Send.'), 'mut');
    return;
  }
  if (p.kind === 'address') {
    sendMode = 'public'; show('wallet'); renderWallet();
    $('toAddr').value = p.text; set($('sendOut'), T('Wallet address scanned. This will be a regular (public) transfer.'), 'mut');
  }
}
$('bQrScan').onclick = () => startScan((val) => applyScanned(val, 'add'));
$('bSendScan').onclick = () => startScan((val) => applyScanned(val, 'pay'));

// ── Quantum Legacy (dead man's switch): owner screen, heartbeat on every app open, heir cards in the Inbox ──
const LG_BEAT_MS = 3600 * 1000; // at most one signed heartbeat per hour
function renderLegacy() {
  const L = S.legacy || null, sel = new Set(L ? L.heirs : []);
  const cs = Object.entries(S.contacts).filter(([id, c]) => c.meta && id !== ME.id && !id.startsWith('anon-'));
  $('lgHeirs').innerHTML = cs.length ? cs.map(([id, c]) => `<label class="chk" style="display:flex;gap:10px;align-items:center;margin:8px 0;cursor:pointer"><input type="checkbox" class="lgH" value="${esc(id)}"${sel.has(id) ? ' checked' : ''}><span><b>${esc(contactName(id))}</b> <small class="mono">${esc(c.fp)}</small></span></label>`).join('')
    : `<div class="empty">${T('Add a contact in Chat first. Heirs must have a ValkNet account.')}</div>`;
  if (L) { $('lgDays').value = String(L.days); $('lgMsg').value = L.msg || ''; $('lgVault').checked = !!L.vault; }
  const on = !!(L && L.active); $('lgState').textContent = on ? T('active') : T('off'); $('bLgCancel').style.display = on ? '' : 'none';
  if (on && L.deadline) set($('lgOut'), T('Active. Releases on {d} if you don’t open ValkNet before then.', { d: new Date(L.deadline).toLocaleDateString() }), 'ok');
  else if (L && L.released) set($('lgOut'), T('Your legacy was released to your heirs.'), 'mut');
}
async function lgPush(cfg) {
  const heirs = cfg.heirs.filter((id) => S.contacts[id] && S.contacts[id].meta).map((id) => V.parseContact(S.contacts[id].meta));
  const req = V.legacyBuild(ID.sk, heirs, { days: cfg.days, message: cfg.msg, vault: cfg.vault ? { sk: S.sk, pos: (S.vault && S.vault.pos) || 1 } : null, from: ME.id, name: myName() });
  const r = await V.legacyCall(req);
  S.legacy = { heirs: cfg.heirs, days: cfg.days, msg: cfg.msg, vault: !!cfg.vault, active: true, deadline: r.deadline, lastBeat: Date.now() }; await save(); return r;
}
$('bLegacy').onclick = () => show('legacy');
$('bLgBack').onclick = () => show('keys');
$('bLgSave').onclick = async (e) => {
  const out = $('lgOut'), heirs = [...document.querySelectorAll('.lgH:checked')].map((x) => x.value);
  if (heirs.length < 1 || heirs.length > 3) { set(out, T('Choose 1 to 3 heirs'), 'bad'); return; }
  const cfg = { heirs, days: Number($('lgDays').value), msg: $('lgMsg').value.trim().slice(0, 2000), vault: $('lgVault').checked };
  if (!cfg.msg && !cfg.vault) { set(out, T('Write a message or include vault access'), 'bad'); return; }
  if (cfg.vault && !confirm(T('When the timer runs out, your heirs get a copy of your ValkNet secret. With it they can move your vault funds and read your chats. Continue?'))) return;
  e.target.disabled = true; set(out, spin(T('Encrypting for each heir and signing…')), 'mut');
  try { await lgPush(cfg); renderLegacy(); toast(T('Quantum Legacy saved')); } catch (er) { set(out, esc(errMsg(er)), 'bad'); }
  e.target.disabled = false;
};
$('bLgCancel').onclick = async () => {
  if (!confirm(T('Cancel Quantum Legacy? The relay deletes your encrypted packages.'))) return;
  try { await V.legacyCall(V.legacyReq(ID.sk, 'cancel')); S.legacy = { ...S.legacy, active: false, deadline: 0 }; await save(); renderLegacy(); set($('lgOut'), T('Quantum Legacy cancelled. Nothing will be released.'), 'ok'); }
  catch (er) { set($('lgOut'), esc(errMsg(er)), 'bad'); }
};
/** Signed heartbeat: resets the release timer on the relay. Runs on every app open (throttled to once an hour). */
async function lgHeartbeat(force) {
  const L = S && S.legacy; if (!L || !L.active) return;
  if (!force && L.lastBeat && Date.now() - L.lastBeat < LG_BEAT_MS) return;
  try {
    const r = await V.legacyCall(V.legacyReq(ID.sk, 'beat'));
    if (!r.active) { L.active = false; L.deadline = 0; if (r.released) L.released = true; }
    else { L.deadline = r.deadline; L.lastBeat = Date.now(); if (r.rewarn) await lgPush(L).catch(() => {}); } // fresh warning packets after a warning was sent
    save();
  } catch (e) { if (/no legacy/.test(String(e && e.message))) { L.active = false; save(); } }
}
function addInherit(b, cid, pq, unverified) {
  S.inherit ||= []; const key = String(b.f || '') + ':' + Number(b.ts || 0); if (S.inherit.some((x) => x.key === key)) return;
  const vault = b.vault && typeof b.vault.sk === 'string' ? { sk: b.vault.sk, pos: Number(b.vault.pos) || 1 } : null;
  S.inherit.unshift({ key, from: cid, name: String(b.name || '').slice(0, 64), msg: String(b.msg || '').slice(0, 2000), vault, ts: Date.now(), pq: !!pq, unverified: !!unverified });
  if (cid) pushMsg(cid, { dir: 'in', k: 'msg', text: T('🕯 A Quantum Legacy package arrived. Open Inbox to read it.'), ts: Date.now() });
  save(); $('dotPriv').style.display = 'block'; toast(T('🕯 A Quantum Legacy package arrived. Open Inbox to read it.'));
}
function renderInherit() {
  const L = S.inherit || []; $('lgInCard').style.display = L.length ? '' : 'none'; if (!L.length) return;
  $('lgIn').innerHTML = L.map((x, i) => `<div class="it" style="cursor:default;display:block"><b>🕯 ${T('From {n}', { n: esc(x.from ? contactName(x.from) : (x.name || T('Unknown sender'))) })}</b>${x.pq ? ' <span class="pqb">ML-DSA ✓</span>' : ''}${x.unverified ? ' <span class="bad">' + T('sender not verified') + '</span>' : ''} <small>${new Date(x.ts).toLocaleDateString()}</small>
    ${x.msg ? '<div class="box" style="white-space:pre-wrap;margin-top:6px">' + esc(x.msg) + '</div>' : ''}
    ${x.vault ? '<div class="row"><button class="sm" data-lgb="' + i + '">' + T('Check vault balance') + '</button><button class="sm pri" data-lgw="' + i + '">' + T('Withdraw all to my wallet') + '</button></div><div class="out" id="lgO' + i + '"></div>' : ''}</div>`).join('');
  $('lgIn').querySelectorAll('[data-lgb]').forEach((b) => { b.onclick = () => lgVault(Number(b.dataset.lgb), false); });
  $('lgIn').querySelectorAll('[data-lgw]').forEach((b) => { b.onclick = () => lgVault(Number(b.dataset.lgw), true); });
}
/** Heir: read / empty the inherited WinterWallet vault into my own wallet (existing vault-withdraw flow; my wallet pays the fees). */
async function lgVault(i, withdraw) {
  const x = (S.inherit || [])[i], out = $('lgO' + i); if (!x || !x.vault || busy) return;
  busy = true;
  try {
    const osk = V.secretFrom(x.vault.sk); set(out, spin(T('checking')), 'mut');
    const b = await V.mainVaultBalances(osk);
    if (!withdraw) set(out, T('The vault holds {v} VALK and {s} SOL.', { v: fmt(b.valk), s: fmt(b.sol) }), 'ok');
    else if (b.valk <= 0n && b.sol <= 0n) set(out, T('The vault is empty.'), 'mut');
    else if (!confirm(T('Move everything from this vault to your wallet {a}? Your wallet pays the small network fees.', { a: KP.address.slice(0, 8) + '…' }))) set(out, '');
    else {
      x.vst ||= { pos: x.vault.pos, pending: null }; const persist = () => save(), sigs = [];
      set(out, spin(T('Withdrawing from the inherited vault…')), 'mut');
      if (b.valk > 0n) sigs.push((await V.vaultWithdrawExternal(osk, x.vst, KP, KP.address, b.valk, { asset: 'valk', persist })).signature);
      const b2 = await V.mainVaultBalances(osk); if (b2.sol > 0n) sigs.push((await V.vaultWithdrawExternal(osk, x.vst, KP, KP.address, b2.sol, { asset: 'sol', persist })).signature);
      set(out, T('✔ Moved to your wallet.') + ' ' + sigs.map(txLink).join(' '), 'ok'); refreshBal();
    }
  } catch (er) { set(out, esc(errMsg(er)), 'bad'); }
  busy = false;
}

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
  if (o.body.k === 'ses') {
    if (!cid || unverified || selfMsg || !S.contacts[cid] || !S.contacts[cid].meta) return true;
    const e = o.body.exp ? Number(o.body.exp) : 0; if (e && e <= Date.now()) return true;
    const shown = await handleSes(cid, o.body, e, pqSig); if (shown && room !== cid) S.contacts[cid].unread = (S.contacts[cid].unread || 0) + 1;
    return shown;
  }
  if (o.body.k === 'inhw') { if (selfMsg) { toast(T('Quantum Legacy: you were away for a while. The timer has been reset.')); lgHeartbeat(true); } return true; }
  if (o.body.k === 'inh') { if (!selfMsg) addInherit(o.body, cid && !unverified ? cid : null, pqSig, unverified); return true; }
  if (!cid || unverified) { cid = 'anon-' + V.fingerprint(o.senderPub); if (!S.contacts[cid]) S.contacts[cid] = { meta: '', name: TK('Unknown sender'), fp: V.fingerprint(o.senderPub), added: Date.now(), unread: 0 }; unverified = true; }
  const ts = Number(o.body.ts) || it.ts;
  const exp = o.body.exp ? Number(o.body.exp) : 0;
  if (exp && exp <= Date.now() && o.body.k !== 'cheque') return true; // expired before we opened it
  if (o.body.k === 'cheque') {
    let text; try { const n = V.parseNote(o.body.note); addCheque(o.body.note, cid); text = T('Sent you {n} VALK privately', { n: fmt(n.amount) }); } catch (e) { text = T('A payment note arrived but couldn’t be opened'); }
    if (!selfMsg) pushMsg(cid, { dir: 'in', k: 'cheque', text, ts, unverified, pq: pqSig || undefined });
  } else { if (selfMsg) return true; pushMsg(cid, { dir: 'in', k: 'msg', text: String(o.body.b || '').slice(0, 4000), ts, unverified, exp: exp || undefined, pq: pqSig || undefined }); mark('chat'); }
  if (room !== cid && !selfMsg) S.contacts[cid].unread = (S.contacts[cid].unread || 0) + 1;
  return true;
}
async function pollOnce(manual) {
  if (!S) return; let n = 0;
  if (manual) $('scanState').innerHTML = spin(T('checking'));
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
    $('pollState').textContent = r.errors.length ? T('online ✓ ({a}/{b} relays)', { a: r.polled.length - r.errors.length, b: r.polled.length }) : T('online ✓'); $('scanState').textContent = n ? T('{n} new', { n }) : T('up to date');
    sweepAll(); if (n) { const v = document.querySelector('.view.on'); if (v && v.id === 'v-chat') renderChat(); else $('dotChat').style.display = 'block'; if (v && v.id === 'v-private') renderCheques(); renderChecklist(); } else if (document.querySelector('.view.on') && document.querySelector('.view.on').id === 'v-chat' && room) renderRoom();
  } catch (e) { $('pollState').textContent = T('offline'); $('scanState').textContent = T('offline'); }
}
function startPoll() { clearInterval(pollT); pollOnce(); pollT = setInterval(() => { if (!document.hidden) pollOnce(); }, 5000); }

// ── backup / keys ──
function renderKeys() { renderRelays(); renderLockState(); $('kAddr').textContent = KP.address; $('kVid').textContent = V.addrOf(ID.pk); const kr = $('kRunes'); if (kr) kr.textContent = V.selfRuneFingerprint(partyOf(ME.route, V.hexOf(MY_SIG().h))); $('kSk').textContent = S.sk; $('kSol').textContent = S.sol; $('dotKeys').style.display = 'none'; }
$('bReveal').onclick = () => { const s = $('secrets'); s.style.display = s.style.display === 'none' ? '' : 'none'; };
$('bBackup').onclick = async () => {
  const b = { app: 'valknet', network: 'devnet', v: 1, sk: S.sk, sol: S.sol, name: S.name, prog: S.prog, contacts: S.contacts, cheques: S.cheques, msgs: S.msgs, vault: S.vault, exported: new Date().toISOString() };
  let body, file = 'valknet-backup.json', msg;
  try {
    if (LOCK) { body = JSON.stringify(await V.sealJson(LOCK.key, LOCK.salt, LOCK.iter, b)); file = 'valknet-backup-encrypted.json'; msg = T('Encrypted backup saved (same password as this device) — keep it somewhere safe'); }
    else if ($('bkPw').value) { const pw = $('bkPw').value; const bad = pwProblem(pw, pw); if (bad) { set($('pwOut'), esc(bad), 'bad'); return; } set($('pwOut'), spin(T('Encrypting the backup…')), 'mut'); body = JSON.stringify((await V.lockWithPassword(b, pw)).blob); file = 'valknet-backup-encrypted.json'; msg = T('Encrypted backup saved — keep it and the password somewhere safe'); set($('pwOut'), ''); }
    else { if (!confirm(T('This backup file will contain your keys in plain text. Anyone who gets the file can take your funds.\n\nTip: type a backup password first.\n\nSave it unencrypted anyway?'))) return; body = JSON.stringify(b, null, 1); msg = T('Backup saved — keep it somewhere safe'); }
  } catch (e) { set($('pwOut'), esc(errMsg(e)), 'bad'); return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([body], { type: 'application/json' })); a.download = file; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); mark('backup'); renderChecklist(); toast(msg);
};
$('bWipe').onclick = () => { if (!confirm(T('Erase all ValkNet keys, friends and messages from this device? Without a backup they are gone forever.'))) return; localStorage.removeItem(KEY); S = null; LOCK = null; clearInterval(pollT); location.replace(location.pathname); };

// ── password lock (encryption at rest) ──
const IDLE_MS = 15 * 60_000;
function pwProblem(pw, pw2) {
  if (!pw || pw.length < 6) return T('Use at least 6 characters (8 or more is much safer).');
  if (pw !== pw2) return T('The two passwords don’t match.');
  return '';
}
const pwWeak = (pw) => pw.length < 8 || /^\d+$/.test(pw);
async function setPassword(pw, out) {
  set(out, spin(T('Encrypting your keys…')), 'mut');
  const salt = V.rnd(16), key = await V.lockKeyFrom(pw, salt, V.LOCK_ITER), prev = LOCK;
  LOCK = { key, salt, iter: V.LOCK_ITER }; S.lockPrompted = Date.now();
  try { await save(); const back = JSON.parse(localStorage.getItem(KEY)); if (!V.isLockBlob(back) || (await V.openJson(key, back)).sk !== S.sk) throw new Error('verify'); }
  catch (e) { LOCK = prev; await save().catch(() => {}); throw new Error(T('Couldn’t save the encrypted keys on this device')); }
  set(out, T('✔ Your keys are now encrypted on this device. You will need this password to open the app.') + (pwWeak(pw) ? ' ' + `<span class="bad">${T('A short or digits-only PIN can be guessed by someone who copies this device’s storage. Consider a longer password.')}</span>` : ''), 'ok');
  $('bLock').hidden = false; renderLockState(); renderChecklist(); armIdle();
}
async function lockNow() { if (!LOCK || !S) return; try { await save(); } catch (_) {} clearInterval(pollT); S = null; location.replace(location.pathname); }
function renderLockState() {
  const el = $('lockState'); if (!el || !S) return;
  el.innerHTML = LOCK ? T('🔒 Your keys are encrypted on this device with your password (AES-256-GCM, PBKDF2-SHA256 with 600,000 rounds). The app locks itself after 15 minutes without use.')
    : T('⚠ Your keys are stored unencrypted in this browser. Anyone with access to this device profile can use them. Set a password below.');
  el.className = 'note ' + (LOCK ? 'ok' : 'bad');
  $('bPwOff').style.display = LOCK ? '' : 'none'; $('bLockNow').style.display = LOCK ? '' : 'none'; $('bPwSet').textContent = LOCK ? T('Change password') : T('Set password');
  const lab = document.querySelector('label[for="bkPw"]'); $('bkPw').style.display = LOCK ? 'none' : ''; if (lab) lab.style.display = LOCK ? 'none' : '';
}
function renderLockPrompt() {
  const c = $('lockPrompt'); if (!c || !S) return;
  c.style.display = !LOCK && (!S.lockPrompted || Date.now() - S.lockPrompted > 2 * 86_400_000) ? '' : 'none';
}
$('lpForm').onsubmit = async (e) => { e.preventDefault(); const pw = $('lpPw').value, bad = pwProblem(pw, $('lpPw2').value); if (bad) return set($('lpOut'), esc(bad), 'bad');
  $('bLpSet').disabled = true; try { await setPassword(pw, $('lpOut')); $('lpPw').value = $('lpPw2').value = ''; setTimeout(renderLockPrompt, 4000); } catch (er) { set($('lpOut'), esc(errMsg(er)), 'bad'); } $('bLpSet').disabled = false; };
// Skipping needs an explicit confirmation, and the prompt comes back after 2 days.
$('bLpLater').onclick = () => { $('lpRisk').style.display = ''; scrollToEl($('lpRisk'), 'center'); };
$('bLpBack').onclick = () => { $('lpRisk').style.display = 'none'; $('lpPw').focus(); };
$('bLpRisk').onclick = () => { S.lockPrompted = Date.now(); S.lockSkips = (S.lockSkips || 0) + 1; save(); $('lpRisk').style.display = 'none'; renderLockPrompt(); toast(T('You can set a password any time in Backup')); };
$('pwForm').onsubmit = async (e) => { e.preventDefault(); const pw = $('pwNew').value, bad = pwProblem(pw, $('pwNew2').value); if (bad) return set($('pwOut'), esc(bad), 'bad');
  $('bPwSet').disabled = true; try { await setPassword(pw, $('pwOut')); $('pwNew').value = $('pwNew2').value = ''; } catch (er) { set($('pwOut'), esc(errMsg(er)), 'bad'); } $('bPwSet').disabled = false; };
$('bPwOff').onclick = async () => { if (!LOCK || !confirm(T('Remove the password? Your keys will be stored unencrypted in this browser again.'))) return; LOCK = null; await save(); $('bLock').hidden = true; renderLockState(); renderChecklist(); set($('pwOut'), T('Password removed. Your keys are stored unencrypted again.'), 'mut'); };
$('bLockNow').onclick = lockNow; $('bLock').onclick = lockNow;
$('lockForm').onsubmit = async (e) => {
  e.preventDefault(); if (!LOCKED) return; $('bUnlock').disabled = true; set($('lockOut'), spin(T('Unlocking…')), 'mut');
  try { const o = await V.unlockWithPassword(LOCKED, $('lockPw').value); S = o.obj; LOCK = { key: o.key, salt: o.salt, iter: o.iter }; LOCKED = null; $('lockPw').value = ''; set($('lockOut'), '');
    lastAct = Date.now(); unlock(); afterLogin(); }
  catch (er) { set($('lockOut'), esc(errMsg(er)), 'bad'); }
  $('bUnlock').disabled = false;
};
$('bLockWipe').onclick = () => { if (!confirm(T('Erase all ValkNet keys, friends and messages from this device? Without a backup they are gone forever.'))) return; localStorage.removeItem(KEY); location.replace(location.pathname); };
let lastAct = Date.now(), idleT = 0;
['pointerdown', 'keydown', 'touchstart', 'wheel'].forEach((ev) => addEventListener(ev, () => { lastAct = Date.now(); }, { passive: true, capture: true }));
function armIdle() { if (idleT) return; idleT = setInterval(() => { if (LOCK && S && !busy && Date.now() - lastAct > IDLE_MS) lockNow(); }, 20_000); }
document.addEventListener('visibilitychange', () => { if (!document.hidden && LOCK && S && !busy && Date.now() - lastAct > IDLE_MS) lockNow(); });
let deferred = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; $('bInstall').style.display = ''; });
$('bInstall').onclick = async () => { if (!deferred) return; deferred.prompt(); await deferred.userChoice; deferred = null; $('bInstall').style.display = 'none'; };

// ── deep links: #c=<id>&n=<name> (invite) and #pay=<id>&a=<amount>&m=<memo> (payment request) ──
function readHash() { const l = V.parseLink(location.hash); if (l) { pending = l; history.replaceState(null, '', location.pathname); } return l; }
function showInvite(l) {
  const who = l.name ? esc(l.name) : T('A friend');
  $('invTitle').innerHTML = l.type === 'pay' ? T('{w} requests a payment', { w: who }) : T('{w} invited you to ValkNet', { w: who });
  $('invSub').innerHTML = l.type === 'pay' ? `${l.amount ? T('Amount: <b>{a} VALK</b> (practice tokens).', { a: esc(l.amount) }) + ' ' : ''}${l.memo ? '“' + esc(l.memo) + '”. ' : ''}${T('Join to pay privately.')}` : T('Private chat and private payments. No phone number, no email, no account.');
  $('bJoin').disabled = false; set($('joinOut'), ''); show('invite');
}
/** Returns true if a pending link was handled. */
function consumeLink() {
  const l = pending; if (!l || !S) return false;
  if (l.id === ME.id) { pending = null; toast(T('That’s your own link')); return true; }
  if (l.type === 'pay') { show('wallet'); renderPayReq(); toast(T('Payment request ready — review it below')); scrollToEl($('payReq')); return true; }
  pending = null;
  resolveContact(l.id).then(async (c) => { const ex = S.contacts[c.id]; upsertContact(c, (ex && ex.name) || l.name || ''); room = c.id; show('chat'); toast(T('Chat with {n} is ready', { n: S.contacts[c.id].name || T('your friend') })); })
    .catch((e) => { show('chat'); toast(errMsg(e)); });
  return true;
}
window.addEventListener('hashchange', () => { if (readHash()) { if (S) consumeLink(); else showInvite(pending); } });

// ── ambience: drifting runes ──
(() => { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; const g = $('glyphs'), R = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';
  for (let i = 0; i < 14; i++) { const s = document.createElement('span'); s.textContent = R[(i * 7) % R.length]; s.style.left = (i * 7.1 + 3) % 100 + '%'; s.style.fontSize = 14 + (i * 5) % 22 + 'px'; s.style.animationDuration = 18 + (i * 3) % 16 + 's'; s.style.animationDelay = -(i * 2.3) + 's'; g.appendChild(s); } })();

// ── language (built-in dictionaries, see app/i18n.js) ──
(() => { const sel = $('langSel'); if (!sel || !I18N) return; sel.innerHTML = Object.keys(I18N.NAMES).map((c) => `<option value="${c}">${I18N.NAMES[c]}</option>`).join(''); sel.value = I18N.lang; sel.onchange = () => I18N.setLang(sel.value); })();

// ── boot ──
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('/sw.js').catch(() => {});
if (I18N) I18N.start();
load(); readHash();
if (S) afterLogin(); else if (LOCKED) show('lock'); else if (pending) showInvite(pending); else show('start');
globalThis.VALK_UI = { get state() { return S; }, get locked() { return !!LOCKED; }, get encrypted() { return !!LOCK; }, get view() { return curView; }, pollOnce, show, lockNow, getTokens: () => getTokens($('bFaucet'), $('walOut')) };
})();
