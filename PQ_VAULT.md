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

## What is and isn't quantum-safe (honest)

| part | protection |
|---|---|
| Chat, cheques, onion layers | hybrid X25519 + ML-KEM-768 encryption (FIPS 203) — "store now, decrypt later" resistant |
| Link between a stealth payment and the recipient | hybrid KEM — resistant |
| **VALK inside a quantum vault** | **Winternitz one-time signatures (SHA-256) — resistant**; no Ed25519 key controls it |
| Who sent a chat message / cheque | hybrid **Ed25519 + ML-DSA-65** (FIPS 204) signature on every envelope, signing key pinned on first use and covered by safety runes v2 |
| Relay registry | hybrid Ed25519 + ML-DSA-65 signature, ML-DSA key pinned in the app |
| Your regular ValkNet wallet, the fee payer, classic (non-vault) stealth payments | **Ed25519 — not quantum-safe.** Solana itself only verifies Ed25519 transaction signatures. Withdrawing from the vault to your wallet puts the money back under Ed25519. |
| SOL "gas" on the one-time key, rent lamports | Ed25519 / program-owned — small amounts, not protected |
| Relay delivery receipts | Ed25519 per-day keys (accounting only, no funds) |
| Token mint / program upgrade authorities | Ed25519 (VALK mint authority is disabled; WinterWallet's upgrade authority is Blueshift's) |

Other limits: devnet alpha, not audited (neither ValkNet nor WinterWallet is formally audited). The sender knows keys #0–#1 until the
recipient's first rotation, exactly like the classic stealth seed, so claim or "Keep in vault" soon. Signed chat envelopes are
larger (≈30 KB on the wire per message, ≈42 KB while the public key is still being sent) because ML-DSA-65 signatures are 3309 bytes
and everything is rune-encoded. Amounts and the sender's wallet stay visible on-chain.
