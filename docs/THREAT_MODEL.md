# ValkNet threat model (v0.1, December 2026)

Status: **devnet alpha, unaudited.** This document is an internal review by the maintainer, written to make an independent audit cheaper and to be honest about what is and is not protected. It is not a security guarantee.

## 1. System in one page

| Component | What it does | Where |
|---|---|---|
| Hybrid KEM | X25519 + ML-KEM-768 → HKDF-SHA256 combiner (X-Wing-style: binds the ML-KEM ciphertext, the ephemeral X25519 key, the recipient key and SHA3-256(ek)) | `src/pq.js`, `app/core.js` |
| Packets | Sealed sender, two nested ChaCha20-Poly1305 layers, padded to 512-byte buckets, per-message key and nonce from HKDF | `src/crypto.js`, `src/pq.js` |
| Identity signatures | Hybrid Ed25519 + ML-DSA-65; both must verify. Every chat/cheque envelope is signed; keys are pinned per contact (TOFU + safety runes) | `app/core.js` |
| Stealth payments | Hybrid stealth addresses (X25519 + ML-KEM-768) on Solana devnet, VALK Token-2022 | `src/stealth.js`, `app/core.js` |
| PQ vault | Funds land in a WinterWallet (Winternitz one-time signature) PDA; withdrawal to the user's own wallet | `app/core.js` |
| Relays | Store opaque ciphertext under 128-bit mailbox ids, 14-day TTL; two-hop routing (entry relay forwards an X25519 + AES-256-GCM blob to the exit relay); signed relay registry (Ed25519 + ML-DSA-65) | `relay/` |
| Key storage | Browser `localStorage`; optional password (PBKDF2-SHA256, 600k → AES-256-GCM), lock screen, encrypted backups | `app/ui.js`, `app/core.js` |

Crypto libraries: browser app uses vendored **@noble/post-quantum 0.7.1** (ML-KEM-768, ML-DSA-65), **@noble/curves 2.4.0** (X25519, Ed25519 signing) and **@noble/hashes 2.4.0** (SHA3), plus WebCrypto (PBKDF2, AES-GCM, hop-layer X25519 on relays) and a hand-written SHA-256 / HMAC / HKDF / ChaCha20-Poly1305 / Ed25519-*verify*. The Node reference uses `node:crypto` (OpenSSL), with native ML-KEM-768 on Node ≥ 24 and a pure-JS fallback (`src/mlkem768.js`) otherwise. Note: `@noble/curves` has public third-party audits; **`@noble/post-quantum` has not been independently audited** (its maintainer self-audited v0.6.1).

## 2. Assets

1. The user's identity secret (`valk-sk:…`) — derives X25519, ML-KEM, Ed25519 and ML-DSA keys.
2. Message confidentiality and authenticity; the social graph (who talks to whom).
3. Funds in vaults / stealth addresses (devnet test tokens today).
4. Availability of mailboxes and relays.

## 3. Adversaries

| Adversary | Can | Cannot |
|---|---|---|
| Passive network observer, today or "harvest now, decrypt later" | record all traffic | read messages later with a quantum computer (hybrid KEM) |
| Malicious or curious relay | see ciphertext, sizes, timing, mailbox ids, poll patterns, IPs of directly connected clients; drop or delay | read messages; forge sender (AEAD + hybrid signatures) |
| Colluding entry + exit relay | correlate by timing to link client IP to mailbox | — (not a mixnet; two hops give weak unlinkability only) |
| Active network attacker (MITM) | replay old relay registries (no rollback counter persisted), block traffic | forge a registry (hybrid signature, PQ key pinned by hash) |
| Contact who knows your public contact card | compute your mailbox id and flood it | read it |
| Future quantum adversary | break X25519, Ed25519 | break ML-KEM-768 / ML-DSA-65 / hash-based Winternitz vault (if the parameter sets hold) |
| Local attacker with device access | read `localStorage` if no password is set | decrypt it if a strong password is set (offline brute force of PBKDF2 is possible) |
| Malicious web page / XSS | would own the keys (same origin) | — |

## 4. Security properties we claim (and tests that exist)

- Hybrid KEM: shared secret depends on both X25519 and ML-KEM-768; tampering with `ct` gives an unrelated key (implicit rejection) → `test/pq.test.js`, `test/mlkem768.test.js`, `test/app-noble.test.js`.
- Browser ML-KEM-768 and X25519 agree with OpenSSL / Node byte-for-byte; non-canonical ML-KEM keys and low-order X25519 points are rejected.
- AEAD nonces: 96-bit nonces are derived with the key from HKDF per message (fresh ephemeral key per message) → no key/nonce reuse.
- Hybrid signatures: valid only if both Ed25519 and ML-DSA-65 verify; envelope signature covers sender key, recipient key, body hash, signer id.
- Vault: a Winternitz key never signs two messages — failed spends are persisted and replayed byte-for-byte (`test/pq-main-vault.test.js`).
- Password lock: AES-256-GCM with PBKDF2-SHA256 600,000 rounds, tag bound as AAD; wrong password, tampering and silly KDF parameters are rejected.

## 5. Findings from the internal review (December 2026)

Severity is the maintainer's own estimate. "Fixed" = in the repository; the live deployment is updated separately.

| # | Severity | Finding | Status |
|---|---|---|---|
| 1 | High | The browser app used **hand-written, non-constant-time** X25519, Ed25519 signing (BigInt, secret-dependent branches) and ML-KEM-768. | **Fixed:** replaced by vendored `@noble/curves` / `@noble/post-quantum`; cross-checked against OpenSSL. Hand-written SHA-256 / HKDF / ChaCha20-Poly1305 / Ed25519-verify remain (public-data or ARX; still to be replaced by noble or WebCrypto). |
| 2 | Medium | Mailbox id = hash of the **public** route key → anyone with your contact card can compute it, flood it (200-item cap evicts real messages) and relays can link mailbox ↔ key. | Open. Needs per-mailbox post capability or sender tokens. |
| 3 | Medium | Two-hop privacy leak: the client fetches the exit relay's hop key **directly** from the exit (`/api/hop-key`), revealing the client IP to it. | Open. Fix: publish hop keys in the signed registry. |
| 4 | Medium | Keys in `localStorage` are plaintext unless the user sets a password (optional). PBKDF2 is not memory-hard. | Open (documented). Consider Argon2id and a default prompt. |
| 5 | Medium | `/api/hop` forwarded to any https host (SSRF / open proxy for self-hosted relays). | **Fixed:** internal/private hosts refused when the relay runs on https; redirects not followed. |
| 6 | Low | No CSP / framing protection on the app HTML. | **Fixed:** `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'none'`, `X-Frame-Options: DENY`. A full script CSP needs the inline bundle split out (open). |
| 7 | Low | Relay registry has a `seq` but clients keep no high-water mark → rollback to an older signed registry is possible. | Open. |
| 8 | Low | The ML-KEM-768 pure-JS fallback in `src/mlkem768.js` (Node < 24 and the public playground) is a reference implementation, not constant-time. | Open; documented in the file. Prefer native or noble. |
| 9 | Low | Sender authentication of the sealed-sender chat layer uses static X25519 DH (not PQ; vulnerable to key-compromise impersonation). The signed envelope (hybrid) partly mitigates in the app. | Open (design). |
| 10 | Low | Hop-layer request replay is not rejected (entry relay can replay a `post`). | Open. |
| 11 | Info | One flaky test (tampering a base64 tail) made deterministic. | Fixed. |
| 12 | Info | `npm audit`: 0 vulnerabilities; the only runtime dependency is `@noble/post-quantum`. | OK |

No forward secrecy against compromise of the recipient's long-term secret: the recipient key is static (stated limitation).

## 6. Not reviewed / out of scope for this review

- WinterWallet program and the Winternitz signing client beyond its integration tests.
- Solana RPC trust (the app trusts the configured RPC for balances).
- Side channels on the user's device, browser extensions, OS-level malware.
- Formal verification of the protocol (none exists; a Tamarin/ProVerif model would be valuable).
- Traffic analysis resistance (not a goal of the current design).

## 7. What we would like an independent auditor to cover (suggested scope)

1. `src/crypto.js`, `src/pq.js` — hybrid KEM combiner, KDF labels, packet format, sealed sender.
2. `app/core.js` — everything outside the vendored noble bundle: remaining hand-written primitives, hybrid signatures, envelope signing/pinning, lock/backup code, stealth derivation, vault client.
3. `relay/relay-core.mjs` — hop layer, mailbox ops, receipts, registry verification.
4. Architecture review: mailbox addressing, relay trust, key lifecycle.

Last reviewed: 7 December 2026 (commit that added this file).
