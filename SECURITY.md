# Security policy

## Status — please read first

ValkNet is a **Solana devnet alpha and research prototype. It has not been independently audited.** Coins in the app are test tokens with no monetary value. Do not protect anything of real value with it.

What we have done so far: an internal review (see [`docs/THREAT_MODEL.md`](docs/THREAT_MODEL.md)), 168 automated tests, cross-checks of the browser crypto against OpenSSL / Node, and `npm audit` (0 known vulnerabilities in dependencies). That is **not** an audit. We are looking for an independent review and say so openly.

## Reporting a vulnerability

Please report privately and give us time to fix before you publish:

- **Preferred:** GitHub private vulnerability reporting — <https://github.com/ekzege-tech/valknet/security/advisories/new>
- If that is not possible, open a public issue titled "Security: please contact me" **without technical details**, or write to the Telegram channel <https://t.me/valknet> and ask for a private contact. We will move the conversation to a private channel.

Please include: affected file / version (commit hash), what an attacker can do, and a minimal reproduction if you have one. Reports in English or Russian are fine.

### What to expect

- Acknowledgement within about 7 days (this is a small, individually run project — we cannot promise faster).
- We aim to fix confirmed issues and publish an advisory within 90 days, sooner for critical ones. We will credit you if you want to be credited.
- We will not take legal action against good-faith research that follows this policy.

### Rewards

**There is no bug bounty and no cash reward.** We cannot promise payment. We can give public credit, and we will say thank you.

## Scope

In scope (this repository, `ekzege-tech/valknet`):

- `src/` — Node reference crypto: hybrid X25519 + ML-KEM-768 KEM, HKDF-SHA256, ChaCha20-Poly1305 packets, stealth payments, onion layer
- `app/` — the browser app (`app/core.js`, `app/ui.js`), including key storage, lock screen, encrypted backups, hybrid Ed25519 + ML-DSA-65 envelope signatures, the PQ vault client code
- `relay/` — the relay (Cloudflare Worker, Node, Docker) and the two-hop routing layer
- The deployed app and relays at `*.valknet.workers.dev` (non-destructive testing only; no denial of service, no spam against shared relays, no access to other users' data)

Out of scope:

- Third-party code we depend on: WinterWallet vault program, Solana, SPL Token, `@noble/*` libraries — report those to their maintainers (tell us too if it affects ValkNet)
- Known and documented limitations (see below and [`docs/THREAT_MODEL.md`](docs/THREAT_MODEL.md))
- Social engineering, physical attacks, attacks needing a compromised device or browser extension
- Findings that only apply to forks or modified deployments
- Scam / phishing sites pretending to be ValkNet — please tell us the URL anyway

## Known limitations (not vulnerabilities)

- Devnet only; unaudited; no mainnet deployment and no real-money token sale.
- Keys live in the browser's `localStorage`; password encryption is **optional**.
- Chat sender authentication is hybrid (Ed25519 + ML-DSA-65) but the sealed-sender DH uses X25519 only.
- Relays can see timing, packet sizes and which mailbox ids are polled; mailbox ids are derived from public contact keys.
- Payment amounts are visible on-chain; the Solana network itself still verifies ordinary wallets with Ed25519 (not quantum-safe).
- The relay network is currently operated by a single party.

## Supported versions

Only the latest commit on `main` and the currently deployed app.
