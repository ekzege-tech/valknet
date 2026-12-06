# ᛟ ValkNet quantum vault (devnet)

**What it fixes.** ValkNet's stealth link is post-quantum (hybrid X25519 + ML-KEM-768), but until now the money itself sat on a
one-time Solana address. Solana addresses *are* Ed25519 public keys, so a large quantum computer running Shor's algorithm could
derive the private key from the address and move the funds ("harvest now, steal later"). The quantum vault removes that key.

## How it works

The VALK goes to a token account owned by a **program-derived address (PDA)**, not by any keypair. The PDA belongs to
[WinterWallet](https://github.com/blueshift-gg/winterwallet) by Blueshift (Dean Little's successor to the Solana Winternitz Vault,
MIT licence), deployed at the same address on devnet and mainnet: `winter5vMwvf51xrSVPTxbAAD6qiSTmPeRTSizMCQCa`.
A PDA is off the Ed25519 curve, so **no private key exists for it**. The program only moves funds when the instruction carries a
valid **Winternitz one-time signature (WOTS)**:

- SHA-256 hash chains, 22 message bytes + 2 checksum chains (w = 256), 768-byte signature, verified on-chain by the program;
- security rests only on SHA-256 preimage resistance, which quantum computers weaken only quadratically (Grover);
- every spend ("Advance") signs the wallet id, current root, **next root**, every account and the exact CPI payload, then the
  program replaces the stored root with the next one. Each WOTS key is used exactly once.

We reuse the deployed, open-source program instead of deploying our own: nothing to upgrade, and the code is public. Our side
(`app/core.js`) is a dependency-free JS implementation of WOTS key generation, signing, Merkle roots and the WinterWallet
instruction format. It is checked bit-for-bit against WinterWallet's own Rust golden fixtures (`test/pq-vault.test.js`).

### Key schedule

```
ss        = hybrid X25519 + ML-KEM-768 shared secret of the stealth cheque (same as before)
vaultSeed = HKDF-SHA256(ss, salt = E ‖ scanX25519, info = "valknet/stealth/pq/v3/wots-vault")
key(k)    : scalar_i = HMAC-SHA256(HMAC-SHA256(seed_k, "valknet/vault/v1/pos" ‖ u32 k), "valknet/wots/v1/scalar" ‖ i), i = 0..23
  k = 0   wallet id = Merkle root of key(0)          (sender signs Initialize with it)
  k = 1   claim key                                   (sender knows it too, like any stealth seed)
  k ≥ 2   owner-only: seed = HKDF(identity secret, salt = wallet id, "valknet/vault/v1/owner")
```

The first thing the recipient does ("Keep in vault" or "Withdraw") rotates the vault from key 1 to key 2. From then on only the
recipient's identity secret can derive the next key, so the sender can no longer move the money. A partial withdrawal leaves the
change inside the vault under the new key.

### Flow

1. **Sender, tx 1:** `Initialize` (WOTS #0 over `"WINTERWALLET_INITIALIZE"`) creates the vault PDA `["winterwallet", id]` and
   stores root(key 1). Sender pays the rent (≈0.00134 SOL).
2. **Sender, tx 2:** create the vault's Token-2022 account, `TransferChecked` the VALK into it, send ≈0.0021 SOL "gas" to the
   cheque's one-time Ed25519 address. The cheque (note) gets a `w` field with the vault address and travels through the PQ relay.
3. **Recipient:** `Advance` signed with WOTS #k (current root) → next root #k+1, optionally with an inner token `Transfer` to any
   destination (and `CloseAccount` of the vault token account when it is emptied, rent back to the recipient).
   The fee payer is the one-time gas key (falls back to the recipient's wallet). **The fee payer never holds the VALK.**

## Live devnet proof (2026-12-06, Asia/Vladivostok)

`node tools/pq-vault-devnet-e2e.mjs --payer <keypair>` — vault `77XLTh1nZtP1uiNjFHH4AM3TTbZ6qvHirD5qZkfkYP2y`:

| step | tx |
|---|---|
| Initialize (WOTS #0) | [66Huzuw8…uaL8UQZ](https://explorer.solana.com/tx/66Huzuw8Rqmk6FZm2WPghG7rP5pZxPnYiJRUNC73LFco3dXbPU843PW15wnVHQA2qpEwCh58syMVkEEhuuaL8UQZ?cluster=devnet) |
| deposit 1 VALK into the vault | [3J9heRS2…xMyFspUS](https://explorer.solana.com/tx/3J9heRS2meNB6rHfXtF5nb5ipParfsNsceYXX12TW86HAuMrkZPrYnTdrWR7HhY1NcQniNu7uxvYHigNxMyFspUS?cluster=devnet) |
| withdraw 0.4 VALK, WOTS #1 → root #2 (change stays) | [24DNCMB2…ECe1HyUh](https://explorer.solana.com/tx/24DNCMB2aC5Lp3vAaE67GUcnz7mFAw35osiZRGzaF6TZykbSW7fH7wGQVU4HryndDTc8cZAdK6deo2o7ECe1HyUh?cluster=devnet) |
| withdraw the rest, WOTS #2 → root #3, token account closed | [4U8VFKyD…MfGzGm](https://explorer.solana.com/tx/4U8VFKyD6XgJMiWLtWAttVeFu4tTFRwcxqdA7vAvEqbA3pjedSiWJsyLa7SiWmEpZyLsCH3TTPbc5Vw4hEMfGzGm?cluster=devnet) |

The same flow through the live app in headless Chrome (`node tools/app-vault-ui-e2e.mjs https://valknet-app.valknet.workers.dev/ <keypair>`),
vault `G7sKVZUyDVyRfZWBfhPvcwMZP5dhYXaPYZRCZdyJYCj8`: Initialize
[4f2Mt3vY…6UUri7W2](https://explorer.solana.com/tx/4f2Mt3vYzpsn1X9bfawCWxobe3R2oDVnDEePPWgpmxeW2Xf8dBUReX9fxbSpmsbWqykCRPB8FCQMsFQV6UUri7W2?cluster=devnet),
deposit [3sJEbkvq…wd3FbLT4](https://explorer.solana.com/tx/3sJEbkvqR6zJ4XHgvFfhFayXa6c3hCwTUHctpakJF7uWieX3QutL6cjJmhztWy1jhdyWDDq4Qeonxt7uwd3FbLT4?cluster=devnet),
"Keep in vault" (rotation only) [3MuaprCh…kcW1o63](https://explorer.solana.com/tx/3MuaprChLHUXJJ2JthbBT4wgPLCHXr5TXusfRPANiwir7HziQQAoCqKLUS8e3sx1LTP3o3FU77nPnZxeKkcW1o63?cluster=devnet),
"Withdraw" [5byqwESw…Z3Hkyy2](https://explorer.solana.com/tx/5byqwESwV2V4nbJ6vjaEv7LV4UtdYagM3vpmZfq7XXCtn2WyF5mrP9HTwxErGba4QEhEYFHcW6cSwzDNnZ3Hkyy2?cluster=devnet).

Measured compute: Initialize ≈ 427k CU, Advance ≈ 270k–460k CU (limit set to 1M); transactions 1045–1197 bytes (limit 1232).

## Main vault: your balance lives in the vault (default, Dec 6)

Every ValkNet wallet now keeps its money in its **own main vault**, not on the Ed25519 key.

- **Keys.** mainSeed = HKDF(identity secret, "valknet/vault/v1/main"). Every WOTS position (0 = vault id, 1, 2, …) derives from it,
  so only the owner knows any key. The PDA is a normal WinterWallet account. VALK sits in the PDA's Token-2022 account. SOL is the
  PDA's lamports above rent; it is paid out with WinterWallet `Withdraw` (CPI inside `Advance`).
- **Fee key.** The old Ed25519 wallet key only pays network fees and rent. It keeps about 0.01 practice SOL and is refilled from the
  vault (`topUpFeeKey`) when it drops below 0.006. Anything above that, and any VALK that arrives on it, is moved into the vault
  automatically (`migrateToVault`, also the one-time migration for existing wallets).
- **Vault → vault payments** (`vaultPay`). The fee key initialises a fresh stealth vault for the recipient (from their PQ meta) and
  creates its token account. The sender's main vault then signs one `Advance` with a Token-2022 `Transfer` from main-vault ATA to
  stealth-vault ATA. The change stays in the main vault under the next WOTS key. The one-time Ed25519 stealth address gets no gas
  and holds nothing.
- **Receiving** (`vaultClaim` with `dest` = own main vault). The recipient's stealth-vault `Advance` transfers everything to their
  main-vault ATA, closes the stealth token account into the main vault, and `Close`s the stealth vault itself. The rent the sender's
  fee key paid ends up as SOL in the recipient's vault.
- **Faucet / swap.** `/api/faucet` (sponsored) takes an optional `vault`, and `/api/swap` takes an optional `dest`. VALK is
  delivered to the vault's token account; the worker signs exactly the message the client rebuilds. For SOL → VALK, the SOL leg is
  signed by the fee key, so the app first withdraws that amount from the vault to the fee key. Other test tokens (tUSDT, …) are held
  on the fee key until swapped. There is no VALK → SOL path in the demo swap.
- **Withdraw to address.** This sends VALK or SOL out of the vault to an outside address, after an explicit warning that it leaves
  quantum-resistant custody.

### Never reusing a one-time key

A WOTS key must sign only one message. `vaultExec` saves the signed `Advance` (`pending`) in local storage **before** anything is
sent. If the send fails or the tab dies, the next action re-sends **exactly those bytes**: the WinterWallet preimage has no
blockhash, so the same instruction fits in a new transaction. Only after that does it sign the new action with the next key. The
position is always re-read from the on-chain root. Tests: `test/pq-main-vault.test.js` (replay is byte-identical, stale hints,
routing).

Remaining edge case: if you restore an **older backup** that predates an unsent pending spend, or run the same wallet on two devices
at once, a key could sign two different messages. That weakens WOTS for that key. The vault chain itself is fully recoverable from
the identity secret alone, because positions are found from the on-chain root. The backup file now also carries `vault`
(`pos`, `pending`) and each cheque's vault state.

### Live devnet proof: vault → vault (2026-12-06, Asia/Vladivostok)

`node tools/vault-pay-devnet-e2e.mjs --payer <keypair>`, using the same `app/core.js` as the browser:

| step | tx |
|---|---|
| old-style wallet funded (3 VALK + SOL on the Ed25519 key) | [Li3QdxXf…nGFw7tM2](https://explorer.solana.com/tx/Li3QdxXfQNaxpzCTPQUAGcpdy1cqFBH7uqgpt4zqfVcMmdfD9WmUJgbcJz1grT5uUes7DoSgbiWsDVNnGFw7tM2?cluster=devnet) |
| migration: Initialize main vault `GaSd3EtL…zd7A` | [3WK3JUhz…FJKMJdRd](https://explorer.solana.com/tx/3WK3JUhzHg3Y8W8AUsSg6Rd3qvNJhCCvJ1LmSEJ4BCRent5Sx24s8ekYY3XQpNgA24jSEXTcKVox7n14FJKMJdRd?cluster=devnet) |
| migration: VALK + SOL moved into the vault, Ed25519 token account closed | [5yFD3pdK…s6hHZGWW](https://explorer.solana.com/tx/5yFD3pdKrWiVD79djFBqZFUh2xvKBdhuigcogAnHtPy4qcdLWdUjPUGx3fmY7mp1Jxd6zbvLhxxLBRWzs6hHZGWW?cluster=devnet) |
| recipient stealth vault Initialize | [3ex6LLJq…QBcGVGHb](https://explorer.solana.com/tx/3ex6LLJqv12JrQkaktzJcjFh5bhq38a5ZVMzovk3h2ssgujrEtCp8z91crjE4m5Xjt28ZaZhh3LjrfRNQBcGVGHb?cluster=devnet) |
| **sender vault Advance: Transfer 1 VALK → recipient stealth vault** (change stays, key #1 → #2) | [3J4BtYGi…AtaYcWHG](https://explorer.solana.com/tx/3J4BtYGihfh9GkAfnx9XQvMhpMdjJKcV3fhQfnjTc4uA7JGDs9rtg59yztfTSRdosZc2ekR5fWGHQ7yJAtaYcWHG?cluster=devnet) |
| **recipient stealth vault Advance: → own main vault + close ATA + Close vault** | [4JKRQq4m…Ksfce6AG](https://explorer.solana.com/tx/4JKRQq4mNbAwajB4g7F9RnNVjXhRLrqrkoVFqzRDdEoHzH94EYBHBPMrns5uq7xCYXWhTv1KZFRd8UDoKsfce6AG?cluster=devnet) |
| fee-key refill: vault Advance → WinterWallet Withdraw SOL | [2QRFiHMP…TsDUTsKm](https://explorer.solana.com/tx/2QRFiHMPe1cTRmuzHbdfu3MVDiqA62aPPQnzhcv7ApdxaXqtMQdvV1fg75uafC1ff7eUJEbpVhVfHgf2TsDUTsKm?cluster=devnet) |
| withdraw to an external address | [4jrURdir…vDhqvrZb](https://explorer.solana.com/tx/4jrURdir2jTWx4H58WNBR4vJ2rVAhW4UPqfC7sJnEqSgbWGhw9zBi7ahn5FFaeeXcgHdpsEBsDYntRYpvDhqvrZb?cluster=devnet) |

The same flow ran through the deployed app in headless Chrome
(`node tools/app-main-vault-ui-e2e.mjs https://valknet-app.valknet.workers.dev/ <keypair> app-shots/main-vault --faucet`). It covered
automatic migration, free test VALK delivered into the vault, "Try it on myself" vault → vault
([2bGtoZeL…8rnK6Tt8](https://explorer.solana.com/tx/2bGtoZeLkETd8xB2aaGMMzoz9G2RBsET8uomGBPrjT5VXrxPpRNAy6bpabDGJXqCR7848SQwHEwsdxsg8rnK6Tt8?cluster=devnet)),
Inbox "Move to my vault"
([L8ucUZj1…P3DnHD5R](https://explorer.solana.com/tx/L8ucUZj1f47FCceTNE4umr1qKey9YPvvtFqJYfCghPASKmHWURhnU9JS7cpW95zJKWBhT9Kq77DvEZiP3DnHD5R?cluster=devnet)),
and a warned withdraw to an address
([4QQ7jrUQ…i57f5K6W](https://explorer.solana.com/tx/4QQ7jrUQULUQcSQXJAQ87P3p2qsyNMVfhuG1VBumcj6pU8MMMRgFcv4okCnLpLNfQxKctEonReHr3Yfdi57f5K6W?cluster=devnet)).
Screenshots: `app-shots/main-vault-*.png`.

Cost per private payment, paid by the sender's fee key: the rent for the stealth vault and its token account (≈0.0013 SOL at
today's devnet rent), plus about 3 transaction fees. The recipient's vault gets that rent back when they move the payment in.

## What is and isn't quantum-safe (honest)

| part | protection |
|---|---|
| Chat, cheques, onion layers | hybrid X25519 + ML-KEM-768 encryption (FIPS 203) — "store now, decrypt later" resistant |
| Link between a stealth payment and the recipient | hybrid KEM — resistant |
| **Your balance (main vault) and VALK in stealth vaults** | **Winternitz one-time signatures (SHA-256) — resistant**; no Ed25519 key controls it. Payments go vault → vault. |
| Who sent a chat message / cheque | hybrid **Ed25519 + ML-DSA-65** (FIPS 204) signature on every envelope, signing key pinned on first use and covered by safety runes v2 |
| Relay registry | hybrid Ed25519 + ML-DSA-65 signature, ML-DSA key pinned in the app |
| The fee key (≈0.01 SOL for fees), Solana consensus/validators, test tokens other than VALK before a swap, old classic (non-vault) cheques until claimed | **Ed25519 — not quantum-safe.** Solana itself only accepts Ed25519 transaction signatures. "Withdraw to address" puts money back under Ed25519 (the app warns). |
| SOL "gas" on the one-time key, rent lamports | Ed25519 / program-owned — small amounts, not protected |
| Relay delivery receipts | Ed25519 per-day keys (accounting only, no funds) |
| Token mint / program upgrade authorities | Ed25519 (VALK mint authority is disabled; WinterWallet's upgrade authority is Blueshift's) |

Other limits: devnet alpha, not audited (neither ValkNet nor WinterWallet is formally audited). The sender knows a stealth vault's keys #0–#1 until the
recipient moves it into their main vault (one tap in the Inbox), exactly like the classic stealth seed. Your main vault is one
persistent address, so on-chain observers can link your own vault's payments to each other, just as with a regular wallet. Signed chat envelopes are
larger (≈30 KB on the wire per message, ≈42 KB while the public key is still being sent) because ML-DSA-65 signatures are 3309 bytes
and everything is rune-encoded. Amounts and the sender's wallet stay visible on-chain.

Claiming: “Move to my vault” sweeps a stealth vault into your main vault, which links that payment to your vault on chain. “Keep in vault” only rotates
the stealth vault to a key only you hold (no link). “Elsewhere…” sends it to an outside Ed25519 address, after a warning. Both public relays are
currently run by the ValkNet author, so 2-hop routing does not protect against that operator. The hop wrapper is X25519 + AES-GCM (not post-quantum).
