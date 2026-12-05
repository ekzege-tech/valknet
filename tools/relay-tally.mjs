// Epoch tally of relay delivery receipts → a devnet VALK reward table. ACCOUNTING ONLY: this script never sends tokens.
//   node tools/relay-tally.mjs [--epoch N] [--registry <file|url>] [--json]
// For each registry relay it downloads /api/receipts?epoch=N, verifies every Ed25519 receipt signature against
// "valknet-receipt/v1|<relay origin>|<epoch>|<ciphertext hash>", drops duplicates, caps receipts per signing key,
// and splits the epoch budget of the Relay Rewards pool (40% of supply; year-1 cap 8,000,000 VALK → 1/365 per daily epoch)
// pro rata to valid receipts. Relays without a reward address keep their share in the pool.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readRegistry, fetchJson, verifyReceiptSig, receiptMessage, epochOf, origin } from './relay-lib.mjs';

export const DECIMALS = 9n, UNIT = 10n ** DECIMALS;
export const YEAR1_CAP = 8_000_000n * UNIT, EPOCH_BUDGET = YEAR1_CAP / 365n, PER_KEY_CAP = 500;
const SOL = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
export const fmtValk = (b) => `${b / UNIT}.${String(b % UNIT).padStart(9, '0').replace(/0+$/, '') || '0'}`;

export async function fetchReceipts(url, epoch, { fetchImpl = fetch } = {}) {
  const items = []; let after = '';
  for (let page = 0; page < 200; page++) {
    const r = await fetchJson(`${origin(url)}/api/receipts?epoch=${epoch}${after ? '&after=' + after : ''}`, {}, { fetchImpl });
    if (!r.ok || !r.body) throw new Error(`receipts HTTP ${r.status}`);
    items.push(...(r.body.items || [])); if (!r.body.next) break; after = r.body.next;
  }
  return items;
}

/** Pure tally over already-downloaded receipts: [{url, reward, receipts: [{h, pk, sig}]}]. */
export function tally(relays, epoch, { budget = EPOCH_BUDGET, perKeyCap = PER_KEY_CAP } = {}) {
  const rows = relays.map((r) => {
    const o = origin(r.url), seen = new Set(), perKey = new Map(); let valid = 0, invalid = 0, duplicate = 0, capped = 0;
    for (const x of r.receipts || []) {
      if (!x || !verifyReceiptSig(x.pk, x.sig, receiptMessage(o, epoch, x.h))) { invalid++; continue; }
      if (seen.has(x.h)) { duplicate++; continue; } seen.add(x.h);
      const n = (perKey.get(x.pk) || 0) + 1; perKey.set(x.pk, n); if (n > perKeyCap) { capped++; continue; }
      valid++;
    }
    return { url: o, name: r.name || '', reward: SOL.test(r.reward || '') ? r.reward : null, valid, invalid, duplicate, capped, keys: perKey.size, error: r.error || null };
  });
  const total = rows.reduce((a, r) => a + r.valid, 0); let paid = 0n;
  for (const r of rows) { r.payout = total && r.reward ? (budget * BigInt(r.valid)) / BigInt(total) : 0n; paid += r.payout; }
  return { epoch, budget, totalValid: total, relays: rows, allocated: paid, unallocated: budget - paid, note: 'Devnet accounting only. No tokens are transferred by this script.' };
}

export async function tallyEpoch({ relays, epoch = epochOf() - 1, fetchImpl = fetch, budget, perKeyCap } = {}) {
  const withReceipts = await Promise.all(relays.map(async (r) => {
    let info = {}; try { info = (await fetchJson(`${origin(r.url)}/api/info`, {}, { fetchImpl })).body || {}; } catch (_) {}
    try { return { ...r, reward: r.reward || info.reward, receipts: await fetchReceipts(r.url, epoch, { fetchImpl }) }; }
    catch (e) { return { ...r, reward: r.reward || info.reward, receipts: [], error: String(e.message || e) }; }
  }));
  return tally(withReceipts, epoch, { budget, perKeyCap });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; };
  const reg = await readRegistry(opt('--registry'));
  const epoch = Number(opt('--epoch', epochOf() - 1));
  const t = await tallyEpoch({ relays: reg.relays, epoch });
  if (a.includes('--json')) { console.log(JSON.stringify(t, (k, v) => (typeof v === 'bigint' ? fmtValk(v) : v), 1)); process.exit(0); }
  console.log(`ValkNet relay tally — epoch ${epoch} (${new Date(epoch * 86_400_000).toISOString().slice(0, 10)} UTC) · budget ${fmtValk(t.budget)} VALK · valid receipts ${t.totalValid}`);
  for (const r of t.relays) console.log(`  ${r.url}\n    valid ${r.valid} · invalid ${r.invalid} · dup ${r.duplicate} · capped ${r.capped} · keys ${r.keys} → ${fmtValk(r.payout)} VALK to ${r.reward || '(no reward address)'}${r.error ? ' · error: ' + r.error : ''}`);
  console.log(`  unallocated (stays in the Relay Rewards pool): ${fmtValk(t.unallocated)} VALK\n  ${t.note}`);
}
