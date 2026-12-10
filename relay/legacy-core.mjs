// ValkNet Quantum Legacy (dead man's switch) — relay side. Stores ONLY ciphertext: per-heir sealed envelopes and two
// warning envelopes the owner sealed to themself. Every owner request is hybrid-signed (Ed25519 + ML-DSA-65) and checked here
// against the owner's registered signing key; the record lives in its own Durable Object ('legacy:' + key id) with an alarm.
// No imports: deps = { verify(pkB64u, msgString, sigB64u) → bool, keyId(pkB64u) → hex64, sha256hex(text) → Promise<hex>, deliver(mbox, data, exp) }.
// Caveats: relies on this relay being up; devnet; unaudited.

export const LEGACY_DAY = 24 * 3600 * 1000;
export const LEGACY_PERIODS = [7, 30, 90, 180];
export const LEGACY_MAX_HEIRS = 3, LEGACY_MAX_ITEM = 64 * 1024, LEGACY_MAX_BODY = 4 * 64 * 1024 + 40 * 1024;
export const LEGACY_SKEW_MS = 10 * 60 * 1000, LEGACY_OPS_PER_DAY = 60, LEGACY_DELIVER_TTL = 14 * LEGACY_DAY;
const H32 = /^[0-9a-f]{32}$/, H64 = /^[0-9a-f]{64}$/, RUNE = (d) => typeof d === 'string' && d.length > 0 && d.length <= LEGACY_MAX_ITEM && (d.startsWith('ᛩᚹᚨᛚᚲ') || d.startsWith('ᚹᚨᛚᚲ'));
export const legacySigText = (op, h, ts, bodyHash) => 'valknet/legacy/v1|' + op + '|' + h + '|' + ts + '|' + bodyHash;

/** Validate the 'set' payload: { days, owner (mbox), heirs: [{ mbox, data }], warn: { d7?, d1? } }. Returns an error string or null. */
export function legacyCheckSet(p) {
  if (!p || typeof p !== 'object') return 'bad payload';
  if (!LEGACY_PERIODS.includes(p.days)) return 'period must be 7, 30, 90 or 180 days';
  if (!H32.test(p.owner || '')) return 'bad owner mailbox';
  if (!Array.isArray(p.heirs) || p.heirs.length < 1 || p.heirs.length > LEGACY_MAX_HEIRS) return '1 to 3 heirs';
  const seen = new Set();
  for (const x of p.heirs) { if (!x || !H32.test(x.mbox || '') || !RUNE(x.data)) return 'bad heir package'; if (seen.has(x.mbox)) return 'duplicate heir'; seen.add(x.mbox); }
  const w = p.warn || {}; for (const k of ['d7', 'd1']) if (w[k] != null && !RUNE(w[k])) return 'bad warning packet';
  return null;
}
function nextAlarm(r) {
  if (!r || r.released) return null;
  const t = [r.deadline]; if (r.warn.d1 && !r.warned.d1) t.push(r.deadline - LEGACY_DAY); if (r.warn.d7 && !r.warned.d7) t.push(r.deadline - 7 * LEGACY_DAY);
  return Math.min(...t);
}
const status = (r) => r && !r.cancelled ? { ok: true, active: !r.released, released: !!r.released, deadline: r.deadline, days: r.days, heirs: r.heirs ? r.heirs.length : r.heirCount || 0, warned: { ...r.warned } } : { ok: true, active: false, released: false };

export const LegacyOps = {
  /** One signed owner request: { op: 'set'|'beat'|'cancel', h, ts, sig, pk? (set only), p? (set only) }. h = this DO's key id. */
  async op(st, req, h, deps, now = Date.now()) {
    if (!req || !['set', 'beat', 'cancel'].includes(req.op)) return { error: 'unknown op', status: 400 };
    if (!H64.test(h || '') || req.h !== h) return { error: 'bad key id', status: 400 };
    const ts = Number(req.ts); if (!Number.isSafeInteger(ts) || Math.abs(now - ts) > LEGACY_SKEW_MS) return { error: 'clock skew: check your device time', status: 400 };
    let r = (await st.get('rec')) || null; const tomb = (await st.get('last')) || 0;
    if (ts <= Math.max(tomb, r ? r.lastTs : 0)) return { error: 'replayed request', status: 409 };
    const day = Math.floor(now / LEGACY_DAY), used = (await st.get('ops:' + day)) || 0;
    if (used >= LEGACY_OPS_PER_DAY) return { error: 'too many legacy requests today', status: 429 };
    let pk;
    if (req.op === 'set') { pk = String(req.pk || ''); if (!pk || deps.keyId(pk) !== h) return { error: 'key does not match id', status: 400 }; if (r && r.pk !== pk) return { error: 'key mismatch', status: 403 }; }
    else { if (!r || r.cancelled) return { error: 'no legacy for this key', status: 404 }; pk = r.pk; }
    const body = req.op === 'set' ? req.p : null;
    const bh = await deps.sha256hex(JSON.stringify(body));
    if (!deps.verify(pk, legacySigText(req.op, h, ts, bh), String(req.sig || ''))) return { error: 'bad signature', status: 403 };
    await st.put({ ['ops:' + day]: used + 1, last: ts });
    if (req.op === 'cancel') { await st.delete('rec'); await st.deleteAlarm(); return { ok: true, active: false, cancelled: true }; }
    if (req.op === 'set') {
      const e = legacyCheckSet(body); if (e) return { error: e, status: 400 };
      if (r && r.released) return { error: 'already released', status: 409 };
      const deadline = now + body.days * LEGACY_DAY;
      r = { pk, days: body.days, owner: body.owner, heirs: body.heirs.map((x) => ({ mbox: x.mbox, data: x.data })), warn: { d7: body.days > 7 && body.warn && body.warn.d7 || null, d1: body.warn && body.warn.d1 || null }, warned: {}, deadline, created: (r && r.created) || now, lastTs: ts, beat: now };
    } else { // beat
      if (r.released) return status(r);
      const warned = { ...r.warned }; r.deadline = now + r.days * LEGACY_DAY; r.warned = {}; r.lastTs = ts; r.beat = now; r.hadWarn = !!(warned.d7 || warned.d1);
    }
    await st.put('rec', r); await st.setAlarm(nextAlarm(r));
    const out = status(r); if (req.op === 'beat' && r.hadWarn) out.rewarn = true; return out;
  },
  /** Durable Object alarm: send due warnings to the owner's mailbox; at the deadline deliver each heir's ciphertext, then forget it. */
  async alarm(st, deps, now = Date.now()) {
    const r = await st.get('rec'); if (!r || r.released) return { fired: 'none' };
    let fired = 'wait';
    if (now >= r.deadline) {
      for (const x of r.heirs) { try { await deps.deliver(x.mbox, x.data, now + LEGACY_DELIVER_TTL); } catch (_) { await st.setAlarm(now + 60_000); return { fired: 'retry' }; } }
      const done = { pk: r.pk, days: r.days, released: now, heirCount: r.heirs.length, deadline: r.deadline, warned: r.warned, lastTs: r.lastTs, created: r.created, warn: {} };
      await st.put('rec', done); await st.deleteAlarm(); return { fired: 'release' };
    }
    if (r.warn.d1 && !r.warned.d1 && now >= r.deadline - LEGACY_DAY) { try { await deps.deliver(r.owner, r.warn.d1, r.deadline); r.warned.d1 = now; r.warned.d7 ||= now; fired = 'warn1'; } catch (_) {} }
    else if (r.warn.d7 && !r.warned.d7 && now >= r.deadline - 7 * LEGACY_DAY) { try { await deps.deliver(r.owner, r.warn.d7, r.deadline); r.warned.d7 = now; fired = 'warn7'; } catch (_) {} }
    await st.put('rec', r); const n = nextAlarm(r); await st.setAlarm(fired === 'wait' && n <= now ? now + 60_000 : n);
    return { fired };
  },
  async peek(st) { return status((await st.get('rec')) || null); },
};
