'use strict';
// ValkNet App UI — uses globals from app/core.js. All keys stay in localStorage on this device.
(function () {
const V = globalThis.VALK, $ = (id) => document.getElementById(id);
const KEY = 'valkapp.v1';
let S = null, ID = null, KP = null, ME = null, room = null, pollT = null, busy = false;
const esc = (x) => String(x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
let toastT; const toast = (m) => { const e = $('toast'); e.textContent = m; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2200); };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Storage full or blocked'); } };
const copy = async (s) => { try { await navigator.clipboard.writeText(s); } catch (_) { const x = document.createElement('textarea'); x.value = s; document.body.appendChild(x); x.select(); document.execCommand('copy'); x.remove(); } toast('Copied'); };
const share = async (text, url) => { if (navigator.share) { try { await navigator.share({ title: 'ValkNet', text, url }); return; } catch (_) { return; } } copy(url || text); };
const fmt = (b, d = 9) => { const s = V.fromBase(String(b), d); const [i, f = ''] = s.split('.'); return i + (f ? '.' + f.slice(0, 4) : ''); };
const linkFor = (id) => location.origin + '/#c=' + id;
const set = (el, html, cls) => { el.innerHTML = html; el.className = 'out' + (cls ? ' ' + cls : ''); };
const spin = (t) => `<span class="spin"></span>${esc(t)}`;
const txLink = (sig) => `<a href="${V.explorerTx(sig)}" target="_blank" rel="noopener" class="mono">${sig.slice(0, 22)}…</a>`;
const errMsg = (e) => { const m = String(e && e.message || e); if (/faucet is closed|410/i.test(m)) return 'The devnet RPC faucet is closed. Your address is copied — paste it at faucet.solana.com to get free test SOL.'; if (/429|airdrop/i.test(m)) return 'Devnet faucet is rate-limited right now. Try again later or use faucet.solana.com.'; if (/insufficient|0x1\b|lamports/i.test(m)) return 'Not enough balance for this transfer and fees.'; return m; };
function qrSvg(text) { try { const q = qrcode(0, 'M'); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); } catch (_) { return '<span class="mut">QR too large</span>'; } }

// ── state ──
function load() { try { S = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (_) { S = null; } if (S && S.sk) unlock(); }
function fresh(skStr, solSecret) {
  const sk = skStr ? V.secretFrom(skStr) : V.rnd(32), kp = solSecret ? V.parseSolanaSecret(solSecret) : V.edKeypair(V.rnd(32));
  S = { v: 1, sk: V.secretOf(sk), sol: V.b58enc(kp.secretKey), contacts: {}, msgs: {}, cheques: [], cursor: 0, created: Date.now() };
  save(); unlock();
}
function unlock() {
  const sk = V.secretFrom(S.sk); KP = V.parseSolanaSecret(S.sol); ID = { sk, pk: V.pubFromPriv(sk) };
  ME = V.myContact(sk); S.contacts ||= {}; S.msgs ||= {}; S.cheques ||= []; S.cursor ||= 0;
  V.dirPut(ME.meta).then((r) => { if (r.id !== ME.id) console.warn('dir id mismatch'); S.dirOk = true; save(); }).catch(() => {});
}

// ── navigation ──
function show(v) {
  if (!S) v = 'start';
  document.querySelectorAll('.view').forEach((e) => e.classList.toggle('on', e.id === 'v-' + v));
  document.querySelectorAll('nav.tabs button').forEach((b) => b.classList.toggle('on', b.dataset.v === v));
  $('dotChat').style.display = 'none';
  document.querySelector('nav.tabs').style.display = S ? '' : 'none';
  if (v === 'wallet') renderWallet(); if (v === 'chat') renderChat(); if (v === 'private') renderCheques(); if (v === 'keys') renderKeys();
  window.scrollTo(0, 0);
}
document.querySelectorAll('nav.tabs button').forEach((b) => b.onclick = () => show(b.dataset.v));

// ── onboarding ──
$('bCreate').onclick = () => { fresh(); toast('Vault created on this device'); afterLogin(); };
$('impFile').onchange = async (e) => { const f = e.target.files[0]; if (f) $('impId').value = await f.text(); };
$('bImport').onclick = () => {
  try {
    const t = $('impId').value.trim(), sol = $('impSol').value.trim();
    if (t.startsWith('{')) { const b = JSON.parse(t); if (b.app !== 'valknet' || !b.sk || !b.sol) throw new Error('not a ValkNet backup'); fresh(b.sk, b.sol); Object.assign(S, { contacts: b.contacts || {}, msgs: b.msgs || {}, cheques: b.cheques || [] }); save(); }
    else if (t.startsWith('valk-sk:')) fresh(t, sol || null);
    else if (!t && sol) fresh(null, sol);
    else throw new Error('Paste a backup JSON or a valk-sk:… secret');
    afterLogin();
  } catch (e) { set($('impOut'), esc(e.message), 'bad'); }
};
function afterLogin() { show(location.hash.startsWith('#c=') ? 'chat' : 'wallet'); startPoll(); handleHash(); }

// ── wallet ──
async function refreshBal() {
  $('lExplorer').href = V.explorerAddr(KP.address);
  try { const b = await V.getBalances(KP.address); $('balSol').textContent = fmt(b.lamports); $('balValk').textContent = fmt(b.valk, b.decimals); S.lastBal = { sol: String(b.lamports), valk: String(b.valk) }; save(); }
  catch (e) { if (S.lastBal) { $('balSol').textContent = fmt(S.lastBal.sol); $('balValk').textContent = fmt(S.lastBal.valk); } set($('walOut'), 'Offline or RPC unavailable — showing last known balance.', 'mut'); }
}
let sendMode = 'stealth', rcvMode = 'contact';
function renderWallet() {
  refreshBal(); fillContactSelect();
  $('sendStealthHint').style.display = sendMode === 'stealth' ? '' : 'none'; $('memo').style.display = sendMode === 'stealth' ? '' : 'none';
  $('asset').disabled = sendMode === 'stealth'; if (sendMode === 'stealth') $('asset').value = 'valk';
  $('toLbl').textContent = sendMode === 'stealth' ? 'Recipient contact' : 'Recipient';
  $('toAddr').placeholder = sendMode === 'stealth' ? 'or paste a contact link / valk-stealth-pq:…' : 'Solana address';
  $('toContact').style.display = sendMode === 'stealth' ? '' : 'none';
  const v = rcvMode === 'contact' ? linkFor(ME.id) : KP.address;
  $('rcvLbl').textContent = rcvMode === 'contact' ? 'Your private-payment contact link (stealth meta-address). Senders derive a new one-time address for every payment.' : 'Your public Solana devnet address. Payments here are linkable on-chain.';
  $('rcvVal').textContent = v; $('rcvQr').innerHTML = qrSvg(v);
}
function fillContactSelect() {
  const sel = $('toContact'), cur = sel.value; sel.innerHTML = '<option value="">— choose a contact —</option>';
  Object.entries(S.contacts).forEach(([id, c]) => { const o = document.createElement('option'); o.value = id; o.textContent = (c.name || 'Contact') + ' · ' + c.fp; sel.appendChild(o); });
  sel.value = cur;
}
document.querySelectorAll('#sendMode button').forEach((b) => b.onclick = () => { sendMode = b.dataset.m; document.querySelectorAll('#sendMode button').forEach((x) => x.classList.toggle('on', x === b)); renderWallet(); });
document.querySelectorAll('#rcvMode button').forEach((b) => b.onclick = () => { rcvMode = b.dataset.m; document.querySelectorAll('#rcvMode button').forEach((x) => x.classList.toggle('on', x === b)); renderWallet(); });
$('bRcvCopy').onclick = () => copy($('rcvVal').textContent);
$('bRcvShare').onclick = () => rcvMode === 'contact' ? share('Pay me privately or chat with me on ValkNet (devnet alpha)', linkFor(ME.id)) : copy(KP.address);
$('bRefresh').onclick = () => { set($('walOut'), ''); refreshBal(); };
$('bAirdrop').onclick = async () => { // the public devnet RPC faucet is closed (HTTP 410) → official web faucet
  await copy(KP.address); window.open('https://faucet.solana.com/', '_blank', 'noopener');
  set($('walOut'), 'Your address is copied. Paste it at <a href="https://faucet.solana.com/" target="_blank" rel="noopener">faucet.solana.com ↗</a> (network: devnet), then press ↻ Refresh.', 'mut');
};
$('bFaucet').onclick = async (e) => {
  e.target.disabled = true; set($('walOut'), spin('Requesting test VALK from the ValkNet devnet faucet…'));
  try { const r = await V.requestFaucet(KP); set($('walOut'), `✔ Received ${fmt(r.amount)} test VALK · ${txLink(r.signature)}`, 'ok'); refreshBal(); }
  catch (er) { const m = String(er.message || er); set($('walOut'), esc(/0\.0025|devnet SOL/.test(m) ? m : errMsg(er)) + (/SOL/.test(m) ? ' <a href="https://faucet.solana.com/" target="_blank" rel="noopener">faucet.solana.com ↗</a>' : ''), 'bad'); }
  e.target.disabled = false;
};
async function resolveContact(input) {
  const s = String(input || '').trim(); if (!s) throw new Error('Choose or paste a contact');
  if (s.startsWith('valk-stealth-pq:')) return V.parseContact(s);
  const m = /(?:#c=|^)([0-9a-f]{32})$/.exec(s); if (m) { if (S.contacts[m[1]]) return V.parseContact(S.contacts[m[1]].meta); return V.dirGet(m[1]); }
  throw new Error('Unrecognised contact (expected a ValkNet link, id or valk-stealth-pq:…)');
}
$('bSend').onclick = async (e) => {
  const out = $('sendOut'); if (busy) return; busy = true; e.target.disabled = true;
  try {
    const amt = V.toBase($('amt').value || '', 9); if (BigInt(amt) <= 0n) throw new Error('Enter an amount');
    if (sendMode === 'public') {
      const to = $('toAddr').value.trim(); if (!V.isSolAddr(to)) throw new Error('Enter a valid Solana address');
      set(out, spin('Signing on device and sending…'));
      const sig = $('asset').value === 'sol' ? await V.sendSol(KP, to, amt) : await V.sendValkPublic(KP, to, amt);
      set(out, `✔ Sent ${esc($('amt').value)} ${$('asset').value.toUpperCase()} · ${txLink(sig)}`, 'ok');
    } else {
      const c = await resolveContact($('toAddr').value.trim() || $('toContact').value);
      set(out, spin('Deriving one-time address, signing and funding on devnet…'));
      const r = await V.stealthSend(KP, c.meta, amt, $('memo').value.trim());
      let delivered = false;
      try { await V.sendEnvelope({ k: 'cheque', note: r.note, f: ME.id, ts: Date.now() }, ID.sk, c); delivered = true; } catch (_) {}
      if (!S.contacts[c.id]) S.contacts[c.id] = { meta: c.meta, name: '', fp: c.fp, added: Date.now() };
      pushMsg(c.id, { dir: 'out', k: 'cheque', text: `Sent ${fmt(amt)} VALK privately`, sig: r.signature, ts: Date.now() });
      set(out, `✔ Stealth payment of ${esc($('amt').value)} VALK to one-time address <span class="mono">${r.address.slice(0, 10)}…</span> · ${txLink(r.signature)}<br>` +
        (delivered ? 'Encrypted cheque delivered to the recipient’s mailbox.' : '<span class="bad">Relay unreachable: copy the cheque below and send it yourself.</span>') +
        `<div class="box mono" style="margin-top:6px">${esc(r.note)}</div>`, 'ok');
    }
    $('amt').value = ''; $('memo').value = ''; refreshBal();
  } catch (er) { set(out, esc(errMsg(er)), 'bad'); }
  busy = false; e.target.disabled = false;
};

// ── private inbox ──
function addCheque(noteText, from) {
  const { note, keypair } = V.stealthOpenNote(noteText, ID.sk);
  if (S.cheques.some((c) => c.address === note.address)) return false;
  S.cheques.unshift({ address: note.address, mint: note.mint, amount: note.amount, memo: note.memo, sig: note.sig, note: noteText, seed: V.b58enc(keypair.seed), from: from || null, ts: Date.now(), status: 'new' });
  save(); $('dotPriv').style.display = 'block'; return true;
}
function renderCheques() {
  $('dotPriv').style.display = 'none';
  const L = $('chqList'); if (!S.cheques.length) { L.innerHTML = '<div class="mut">No private payments yet. Share your contact link to receive one.</div>'; return; }
  L.innerHTML = S.cheques.map((c, i) => `<div class="it" style="cursor:default"><div class="av">ᛉ</div><div class="nm"><b>${fmt(c.amount)} VALK ${c.status === 'claimed' ? '<span class="ok">· claimed</span>' : ''}</b>
    <small>${c.from && S.contacts[c.from] ? esc(S.contacts[c.from].name || S.contacts[c.from].fp) + ' · ' : ''}one-time <span class="mono">${c.address.slice(0, 12)}…</span>${c.memo ? ' · “' + esc(c.memo) + '”' : ''}</small>
    <small id="chqb${i}"></small></div>${c.status !== 'claimed' ? `<button class="sm" data-claim="${i}">Claim</button>` : `<a class="sm" href="${V.explorerAddr(c.address)}" target="_blank" rel="noopener">↗</a>`}</div>`).join('');
  S.cheques.forEach((c, i) => { if (c.status !== 'claimed') V.getBalances(c.address, c.mint || V.VALK_MINT).then((b) => { const el = $('chqb' + i); if (el) el.textContent = `on-chain: ${fmt(b.valk)} VALK · ${fmt(b.lamports)} SOL gas`; }).catch(() => {}); });
  L.querySelectorAll('[data-claim]').forEach((b) => b.onclick = () => claim(+b.dataset.claim, b));
}
async function claim(i, btn) {
  const c = S.cheques[i]; btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
  try { const txs = await V.stealthClaim(V.edKeypair(V.b58dec(c.seed)), KP.address, c.mint || V.VALK_MINT); c.status = 'claimed'; c.claimTxs = txs; save(); toast('Claimed into your wallet'); renderCheques(); refreshBal(); }
  catch (e) { toast(errMsg(e)); btn.disabled = false; btn.textContent = 'Claim'; }
}
$('bScan').onclick = () => pollOnce(true);
$('bChqOpen').onclick = () => {
  try {
    let t = $('chqIn').value.trim(), from = null;
    if (t.startsWith(V.PQ_MAGIC) || t.startsWith('ᚹᚨᛚᚲ')) { const o = V.openEnvelope(t, ID.sk); if (o.body.k !== 'cheque') throw new Error('This envelope is a chat message, not a cheque'); t = o.body.note; from = o.body.f; }
    const added = addCheque(t, from); set($('chqOut'), added ? '✔ Cheque is yours — the one-time key was derived on this device.' : 'Already in your inbox.', 'ok'); renderCheques();
  } catch (e) { set($('chqOut'), esc(e.message), 'bad'); }
};

// ── chat ──
function pushMsg(cid, m) { (S.msgs[cid] ||= []).push(m); if (S.msgs[cid].length > 500) S.msgs[cid].splice(0, S.msgs[cid].length - 500); save(); }
function renderChat() {
  if (room) return renderRoom();
  $('chatHome').style.display = ''; $('chatRoom').style.display = 'none';
  const link = linkFor(ME.id); $('myLink').textContent = link; $('myFp').textContent = ME.fp; $('myQr').innerHTML = qrSvg(link);
  const L = $('convList'), ids = Object.keys(S.contacts).sort((a, b) => lastTs(b) - lastTs(a));
  L.innerHTML = ids.length ? ids.map((id) => { const c = S.contacts[id], last = (S.msgs[id] || []).slice(-1)[0];
    return `<div class="it" data-room="${id}"><div class="av notranslate" translate="no">${esc(c.fp.slice(0, 1))}</div><div class="nm"><b>${esc(c.name || 'Contact')} <span class="rn" style="font-size:12px">${esc(c.fp)}</span>${c.unread ? ' <span class="pill">' + c.unread + ' new</span>' : ''}</b><small>${last ? esc((last.dir === 'out' ? 'You: ' : '') + last.text) : 'No messages yet'}</small></div></div>`; }).join('')
    : '<div class="mut">No contacts yet. Add one with their link, or share yours.</div>';
  L.querySelectorAll('[data-room]').forEach((e) => e.onclick = () => { room = e.dataset.room; renderRoom(); });
}
const lastTs = (id) => ((S.msgs[id] || []).slice(-1)[0] || {}).ts || S.contacts[id].added || 0;
function renderRoom() {
  const c = S.contacts[room]; if (!c) { room = null; return renderChat(); }
  c.unread = 0; save();
  $('chatHome').style.display = 'none'; $('chatRoom').style.display = '';
  $('roomName').textContent = c.name || 'Contact'; $('roomFp').textContent = c.fp;
  const conv = $('conv'), ms = S.msgs[room] || [];
  conv.innerHTML = ms.length ? ms.map((m) => `<div class="msg ${m.dir}${m.k === 'cheque' ? ' cheque' : ''}">${m.k === 'cheque' ? 'ᛉ ' : ''}${esc(m.text)}<small>${new Date(m.ts).toLocaleString()}${m.sig ? ' · <a href="' + V.explorerTx(m.sig) + '" target="_blank" rel="noopener">tx ↗</a>' : ''}${m.unverified ? ' · <span class="bad">unverified sender</span>' : ''}</small></div>`).join('')
    : '<div class="mut">Messages are end-to-end encrypted on this device with X25519 + ML-KEM-768 before they reach the relay.</div>';
  conv.scrollTop = conv.scrollHeight;
}
$('bBack').onclick = () => { room = null; renderChat(); };
$('bMsg').onclick = sendMsg; $('msgIn').onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMsg(); } };
async function sendMsg() {
  const t = $('msgIn').value.trim(); if (!t || !room) return; const c = S.contacts[room];
  $('roomState').innerHTML = spin('Encrypting…');
  try { await V.sendEnvelope({ k: 'msg', b: t, f: ME.id, ts: Date.now() }, ID.sk, V.parseContact(c.meta)); pushMsg(room, { dir: 'out', k: 'msg', text: t, ts: Date.now() }); $('msgIn').value = ''; $('roomState').textContent = '✔ delivered to relay (ciphertext only)'; renderRoom(); }
  catch (e) { $('roomState').innerHTML = '<span class="bad">' + esc(errMsg(e)) + '</span>'; }
}
$('bPayContact').onclick = () => { sendMode = 'stealth'; show('wallet'); document.querySelectorAll('#sendMode button').forEach((x) => x.classList.toggle('on', x.dataset.m === 'stealth')); renderWallet(); $('toContact').value = room; $('toAddr').value = ''; $('amt').focus(); };
$('bMyCopy').onclick = () => copy(linkFor(ME.id));
$('bMyFull').onclick = () => copy(ME.meta);
$('bMyShare').onclick = () => share('Chat with me or pay me privately on ValkNet (devnet alpha)', linkFor(ME.id));
async function addContact(input, name) {
  const c = await resolveContact(input); if (c.id === ME.id) throw new Error('That is your own contact');
  const ex = S.contacts[c.id]; S.contacts[c.id] = { meta: c.meta, name: name || (ex && ex.name) || '', fp: c.fp, added: (ex && ex.added) || Date.now(), unread: (ex && ex.unread) || 0 }; save();
  return c;
}
$('bAdd').onclick = async () => {
  try { const c = await addContact($('addIn').value, $('addName').value.trim()); $('addIn').value = ''; $('addName').value = ''; set($('addOut'), '✔ Contact added · fingerprint <span class="rn">' + esc(c.fp) + '</span> — compare it with your contact out-of-band.', 'ok'); renderChat(); }
  catch (e) { set($('addOut'), esc(e.message), 'bad'); }
};
if ('BarcodeDetector' in window && navigator.mediaDevices) {
  $('bQrScan').style.display = '';
  $('bQrScan').onclick = async () => {
    const v = $('qrVideo');
    try {
      const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); v.srcObject = st; v.style.display = 'block'; await v.play();
      const det = new BarcodeDetector({ formats: ['qr_code'] }); const stop = () => { st.getTracks().forEach((t) => t.stop()); v.style.display = 'none'; };
      const tick = async () => { if (v.style.display === 'none') return; try { const r = await det.detect(v); if (r[0]) { stop(); $('addIn').value = r[0].rawValue; toast('QR scanned'); return; } } catch (_) {} requestAnimationFrame(tick); };
      tick(); setTimeout(stop, 60000);
    } catch (e) { toast('Camera unavailable'); }
  };
}

// ── relay polling (mailbox = hash of my route key) ──
async function handleItem(it) {
  let o; try { o = V.openEnvelope(it.data, ID.sk); } catch (_) { return; } // not for me / tampered → ignore
  const f = /^[0-9a-f]{32}$/.test(o.body.f || '') ? o.body.f : null; let cid = f, unverified = false;
  if (f && !S.contacts[f]) { try { const c = await V.dirGet(f); if (V.verifySender(c, o.senderPub)) S.contacts[f] = { meta: c.meta, name: '', fp: c.fp, added: Date.now(), unread: 0 }; else unverified = true; } catch (_) { unverified = true; } }
  else if (f && !V.verifySender(V.parseContact(S.contacts[f].meta), o.senderPub)) unverified = true;
  if (!cid || unverified) { cid = 'anon-' + V.fingerprint(o.senderPub); if (!S.contacts[cid]) S.contacts[cid] = { meta: '', name: 'Unknown sender', fp: V.fingerprint(o.senderPub), added: Date.now(), unread: 0 }; unverified = true; }
  const ts = Number(o.body.ts) || it.ts;
  if (o.body.k === 'cheque') {
    let text; try { const n = V.parseNote(o.body.note); addCheque(o.body.note, cid); text = `Sent you ${fmt(n.amount)} VALK privately`; } catch (e) { text = 'Cheque could not be opened: ' + e.message; }
    pushMsg(cid, { dir: 'in', k: 'cheque', text, ts, unverified });
  } else pushMsg(cid, { dir: 'in', k: 'msg', text: String(o.body.b || '').slice(0, 4000), ts, unverified });
  if (room !== cid) S.contacts[cid].unread = (S.contacts[cid].unread || 0) + 1;
  return true;
}
async function pollOnce(manual) {
  if (!S) return; let n = 0;
  if (manual) $('scanState').innerHTML = spin('scanning');
  try {
    for (let guard = 0; guard < 10; guard++) {
      const r = await V.relayFetch(ME.mbox, S.cursor);
      for (const it of r.items) { if (await handleItem(it)) n++; S.cursor = Math.max(S.cursor, it.seq); }
      save(); if (r.items.length < 100) break;
    }
    $('pollState').textContent = 'relay ✓ ' + new Date().toLocaleTimeString(); $('scanState').textContent = n ? n + ' new' : 'up to date';
    if (n) { const v = document.querySelector('.view.on'); if (v && v.id === 'v-chat') renderChat(); else $('dotChat').style.display = 'block'; if (v && v.id === 'v-private') renderCheques(); }
  } catch (e) { $('pollState').textContent = 'relay offline'; $('scanState').textContent = 'offline'; }
}
function startPoll() { clearInterval(pollT); pollOnce(); pollT = setInterval(() => { if (!document.hidden) pollOnce(); }, 5000); }

// ── keys ──
function renderKeys() { $('kAddr').textContent = KP.address; $('kVid').textContent = V.addrOf(ID.pk); $('kSk').textContent = S.sk; $('kSol').textContent = S.sol; }
$('bReveal').onclick = () => { const s = $('secrets'); s.style.display = s.style.display === 'none' ? '' : 'none'; };
$('bBackup').onclick = () => {
  const b = JSON.stringify({ app: 'valknet', network: 'devnet', v: 1, sk: S.sk, sol: S.sol, contacts: S.contacts, cheques: S.cheques, msgs: S.msgs, exported: new Date().toISOString() }, null, 1);
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([b], { type: 'application/json' })); a.download = 'valknet-devnet-backup.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};
$('bWipe').onclick = () => { if (!confirm('Erase all ValkNet keys, contacts and messages from this device? Without a backup they are gone forever.')) return; localStorage.removeItem(KEY); S = null; clearInterval(pollT); show('start'); };
let deferred = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; $('bInstall').style.display = ''; });
$('bInstall').onclick = async () => { if (!deferred) return; deferred.prompt(); await deferred.userChoice; deferred = null; $('bInstall').style.display = 'none'; };

// ── deep links ──
async function handleHash() {
  const m = /^#c=([0-9a-f]{32})$/.exec(location.hash); if (!m || !S) return;
  history.replaceState(null, '', location.pathname); show('chat');
  if (m[1] === ME.id) return toast('This is your own contact link');
  if (S.contacts[m[1]]) { room = m[1]; return renderRoom(); }
  $('addIn').value = linkFor(m[1]); set($('addOut'), 'Add a nickname and press “Add” to save this contact.', 'mut'); $('addName').focus();
}
window.addEventListener('hashchange', handleHash);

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
load();
if (S) afterLogin(); else show('start');
globalThis.VALK_UI = { get state() { return S; }, pollOnce, show };
})();
