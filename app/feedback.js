'use strict';
// ValkNet App — tester feedback button + anonymous "did they get it done" counters.
// Separate from ui.js on purpose. Sends only what the tester types, plus a random per-device id (not linked to any key or address).
// Events are counted once per device and name: open, got_tokens, message_sent, stealth_payment, vault_used, claimed.
(function () {
const V = globalThis.VALK, $ = (id) => document.getElementById(id), T = (k) => (globalThis.VALK_I18N ? globalThis.VALK_I18N.T(k) : k);
if (!V || !/^https?:$/.test(location.protocol)) return;
const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (_) {} return null; };
let uid = LS('valkfb.uid');
if (!/^[a-f0-9]{24}$/.test(uid || '')) { uid = [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, '0')).join(''); LS('valkfb.uid', uid); }
const sent = new Set(String(LS('valkfb.sent') || '').split(',').filter(Boolean));
const post = (path, body) => fetch('/api/' + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
function track(name) {
  if (sent.has(name)) return; sent.add(name); LS('valkfb.sent', [...sent].join(','));
  post('event', { uid, name }).catch(() => { sent.delete(name); LS('valkfb.sent', [...sent].join(',')); });
}
const wrap = (fn, names, when) => { const orig = V[fn]; if (typeof orig !== 'function') return;
  try { V[fn] = async function (...a) { const r = await orig.apply(this, a); try { if (!when || when(a, r)) names.forEach(track); } catch (_) {} return r; }; } catch (_) {} };
wrap('sendEnvelope', ['message_sent'], (a) => a[0] && a[0].k === 'msg');
wrap('stealthSend', ['stealth_payment']);
wrap('stealthSendVault', ['stealth_payment', 'vault_used']);
wrap('vaultClaim', ['vault_used']);
wrap('appSend', ['stealth_payment', 'vault_used']);
wrap('vaultPay', ['stealth_payment', 'vault_used']);
wrap('stealthClaim', ['claimed']);
wrap('requestFaucet', ['got_tokens']);
wrap('requestSponsored', ['got_tokens']);
track('open');

const css = document.createElement('style');
css.textContent = `#fbBtn{position:fixed;left:10px;max-width:calc(100vw - 20px);bottom:calc(76px + env(safe-area-inset-bottom));transition:bottom .15s;z-index:7;padding:7px 12px;font-size:12px;border-radius:999px;box-shadow:0 2px 14px rgba(0,0,0,.6)}
#fbOv{position:fixed;inset:0;z-index:21;background:rgba(8,7,10,.86);display:none;align-items:flex-end;justify-content:center;padding:18px 16px calc(18px + env(safe-area-inset-bottom));overflow:auto}
#fbOv.on{display:flex}#fbOv .card{width:100%;max-width:440px;margin:0}#fbOv label{display:block;margin-top:10px}#fbOv textarea{min-height:64px}`;
document.head.appendChild(css);
const btn = document.createElement('button'); btn.id = 'fbBtn'; btn.type = 'button'; btn.textContent = T('💬 Become a tester / Feedback'); document.body.appendChild(btn);
// keep the button just above the tab bar, whatever height the bar has (long labels, safe areas, zoom): it must never cover a tab
const nav = document.querySelector('nav.tabs');
const place = () => { const r = nav && nav.style.display !== 'none' ? nav.getBoundingClientRect() : null; btn.style.bottom = (r && r.height ? Math.ceil(innerHeight - r.top) + 10 : 14) + 'px'; };
place(); addEventListener('resize', place); if (nav && 'ResizeObserver' in window) new ResizeObserver(place).observe(nav); if (nav) new MutationObserver(place).observe(nav, { attributes: true, attributeFilter: ['style'] });
const ov = document.createElement('div'); ov.id = 'fbOv'; ov.setAttribute('aria-hidden', 'true');
ov.innerHTML = `<div class="card" role="dialog" aria-label="Tester feedback"><h2><span class="r">ᛗ</span> Become a tester / Feedback</h2>
<p class="mut">Thanks for trying ValkNet! This is a test network with test tokens only, no real money. Two lines are enough. Not sure what to try? <a href="https://github.com/ekzege-tech/valknet/issues?q=Testers+wanted" target="_blank" rel="noopener">5-minute test script</a>.</p>
<label for="fbWorked">What worked?</label><textarea id="fbWorked" maxlength="1000" placeholder="e.g. got tokens, sent a private payment"></textarea>
<label for="fbBroke">What broke or confused you?</label><textarea id="fbBroke" maxlength="1000" placeholder="e.g. the Inbox stayed empty after 1 minute (browser, phone/desktop)"></textarea>
<label for="fbContact">Contact (optional): Telegram / X / GitHub / email</label><input id="fbContact" maxlength="120" placeholder="@yourname" autocomplete="off">
<p class="mut" style="font-size:12px">We send only what you type here and a random device id. No keys, no address, no IP stored.</p>
<div class="row"><button class="pri" id="fbSend" type="button">Send</button><button class="ghost" id="fbClose" type="button">Close</button></div><div class="out" id="fbOut"></div></div>`;
document.body.appendChild(ov);
const open = (on) => { ov.classList.toggle('on', on); ov.setAttribute('aria-hidden', String(!on)); if (on) $('fbWorked').focus(); };
btn.onclick = () => open(true); $('fbClose').onclick = () => open(false); ov.onclick = (e) => { if (e.target === ov) open(false); };
$('fbSend').onclick = async (e) => {
  const worked = $('fbWorked').value.trim(), broke = $('fbBroke').value.trim(), contact = $('fbContact').value.trim(), out = $('fbOut');
  if (!worked && !broke) { out.className = 'out bad'; out.textContent = T('Write at least a few words about what worked or what broke.'); return; }
  e.target.disabled = true; out.className = 'out mut'; out.textContent = T('Sending…');
  try {
    const r = await post('feedback', { uid, worked, broke, contact, ua: navigator.userAgent.slice(0, 160), view: (document.querySelector('.view.on') || {}).id || '' });
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'HTTP ' + r.status);
    out.className = 'out ok'; out.textContent = T('✔ Thank you! We read every message.'); $('fbWorked').value = $('fbBroke').value = '';
  } catch (er) { out.className = 'out bad'; out.textContent = T('Could not send: ') + String(er.message || er); }
  e.target.disabled = false;
};
})();
