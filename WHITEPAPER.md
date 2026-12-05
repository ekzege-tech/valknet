# ValkNet Whitepaper

**Anonymous, post-quantum messaging and private payments on Solana**

Version 0.1.1 · 5 December 2026 · Draft for public review · Author: Nikolay (nikynik6), an individual independent developer
Code: <https://github.com/ekzege-tech/valknet> · Site: <https://valknet-playground.valknet.workers.dev/> · App (devnet alpha): <https://valknet-app.valknet.workers.dev/> · Telegram: <https://t.me/valknet>

> **Status in one paragraph.** ValkNet is a working **research prototype and devnet alpha**. The cryptography, the 4-hop onion demo, the stealth-payment flow and a chat + wallet web app run today on Solana **devnet**, with worthless test tokens. It is **unaudited**. The app now uses an **open relay network**: each message goes to several relays and anyone can run one. Today, however, both listed relays are **run by the author**, and the registry is signed by one maintainer key. That is still a centralization and trust point, and we describe it plainly below. There is no mainnet token, no sale, no price and no listing. Everything in the "Planned" column is a plan, not a delivered product.

---

## 1. Summary

ValkNet is a protocol and app for two things people increasingly cannot get without handing over an identity:

1. **Private messaging** with no phone number, no email, no account. Messages are encrypted end to end with a **hybrid X25519 + ML-KEM-768** key exchange so that traffic recorded today cannot be read by a future quantum computer, wrapped in a **fixed-size onion** across several relays, with **sealed-sender** authentication so relays learn neither text nor sender.
2. **Private payments** on Solana using **stealth addresses**: the sender derives a fresh one-time Solana address that only the recipient can spend from, and delivers the payment note over the same encrypted onion network. Payments are ordinary **Token-2022** transfers, so they work with the existing wallet and explorer ecosystem.

**VALK**, a fixed-supply Token-2022 token, is designed as the unit that prices relay postage and backs relay operators' bonds. It is a utility mechanism for a service, not an investment product.

What is real today, in order of maturity:

| Layer | Status |
|---|---|
| Hybrid X25519 + ML-KEM-768 packets, 4-layer PQ onion, sealed sender, fixed-size padding | **Implemented, tested** (91 automated tests; ML-KEM-768 pure-JS implementation cross-checked byte-for-byte against OpenSSL) |
| Stealth VALK / SOL / Token-2022 transfers with PQ-protected cheques | **Implemented, proven on devnet** (funding and claim transactions on the public explorer) |
| Chat + wallet PWA over ciphertext-only relays (multi-relay fan-out, failover) | **Devnet alpha**, live |
| Self-hostable relay (Cloudflare Worker template, Node/Docker), signed relay registry, delivery receipts + epoch tally | **Devnet**, live (2 relays, both run by the author; no payouts) |
| VALK on devnet, fixed supply, authorities revoked, faucet | **Live (test tokens)** |
| Voucher payments, relay stake, slashing | **Local simulation only** (not on-chain) |
| Decentralized relay network, audit, bug bounty, mainnet | **Planned, gated** |

## 2. The problem

**Messaging today is built on identity.** The popular "private" messengers require a phone number or an account bound to one. Their encryption is strong, but metadata (who, when, with which identifier) is stored somewhere and can be compelled, bought or leaked. Meanwhile, adversaries can already **harvest now, decrypt later**: record encrypted traffic today and decrypt it once a large quantum computer exists. Anything that must stay secret for years is exposed to that today.

**Payments on public blockchains are public by default.** Every transfer on Solana links sender, receiver and amount permanently. For a person, a small business or a donor, this means anyone who learns one of your addresses can read your whole financial history. Existing privacy tools tend to be mixers or pooled-shielded systems that attract heavy regulatory pressure and require users to trust a pool or a circuit they cannot inspect.

**The gap.** There is no simple, open, account-less tool that combines (a) post-quantum-safe messaging, (b) unlinkable receiving addresses on a fast, cheap chain, and (c) a delivery layer that hides who talks to whom from any single operator. ValkNet is an attempt to build that, step by step, and to be honest about each limitation along the way.

## 3. Design goals and non-goals

**Goals**

* No phone, email or account. Identity is a key pair generated on the device and never leaves it.
* Confidentiality that survives future quantum attackers (hybrid key exchange).
* No single relay should see both ends of a conversation or its content.
* Receiving payments to addresses that cannot be linked to the recipient's main wallet by an outside observer.
* Zero or minimal third-party dependencies in the core, small enough to audit.
* Honest documentation: every claim paired with its limit.

**Non-goals**

* Hiding that Solana transfers happened, or their amount, from public view (stealth addresses hide the *link to the recipient*, not the transfer itself).
* Defending against a global passive adversary watching the entire internet (as with every low-latency onion network).
* Being a pooled mixer or shielded pool. ValkNet does not custody or pool anyone's funds.
* Anonymity for users who reveal themselves, for example by claiming stealth funds straight into their main wallet.

## 4. Architecture

### 4.1 Identity and addresses
A user generates a seed on the device. From it come an X25519 key, an ML-KEM-768 key and a Solana (Ed25519) wallet key. Addresses are encoded as **runes**: a 32-symbol alphabet (24 Elder Futhark plus 8 Anglo-Saxon runes), exactly 5 bits per symbol, a lossless, padding-free Base32. The runic encoding is cosmetic and doubles as a typo-catching checksum; **security comes from the AEAD, not the encoding.** The visible address types are `valk:` (classical), `valk-pq:` (hybrid, 1,962 runes), `valk-stealth-pq:` (payment meta-address).

### 4.2 Hybrid post-quantum encryption
Every message uses a **hybrid** key agreement:

* a fresh **X25519** ephemeral Diffie-Hellman, **and**
* an **ML-KEM-768** (NIST FIPS 203) encapsulation to the recipient's public KEM key,

combined through **HKDF-SHA256** into the AEAD key for **ChaCha20-Poly1305**. An attacker must break **both** X25519 and ML-KEM-768 to read a message. If ML-KEM were found weak, X25519 still protects against today's attackers; if X25519 falls to a quantum computer, ML-KEM still protects the recorded traffic.

**Sealed sender (two AEAD layers).** The inner layer authenticates the sender to the recipient using a static Diffie-Hellman; the outer layer hides the sender identity from everyone else. The associated data binds the packet to the intended recipient, so retargeting a packet breaks the tag.

**Fixed-size padding.** Plaintexts are padded to buckets so that packet lengths do not leak message length.

**Honest limit.** Confidentiality is post-quantum. **Sender authentication still rests on classical static DH**, so a future quantum attacker could not read recorded messages but could, in principle, forge messages from a known sender at that time. Solana's own signatures (Ed25519) are classical as well (§7).

### 4.3 Onion routing
A message is wrapped in **four layers** (Odin → Heimdall → Loki → Freya in the demo). Each layer carries its own hybrid encapsulation, so every hop is post-quantum protected independently. Each hop peels exactly one layer, learns only the next hop, and emits a packet of **identical size** (7,661 bytes for the PQ onion) filled with random bytes where layers were removed. A relay therefore cannot tell from size how far a packet has travelled. A relay sees ciphertext and a neighbour, never the plaintext and, with sealed sender, never the true sender.

Tampering with any byte of a layer, including the ML-KEM ciphertext, makes the AEAD fail (ML-KEM implicit rejection yields a different secret). The next hop rejects the packet and can flag the neighbour that forwarded it; this is the trigger for the slashing concept in §6.

### 4.4 Stealth payments on Solana
Based on the dual-key stealth address idea, adapted to Solana and Token-2022:

1. The recipient publishes a **meta-address** containing a scan public key (X25519 + ML-KEM-768) and a routing key.
2. The sender performs a hybrid encapsulation to the scan key, derives a seed with HKDF, and turns that seed into a **fresh Ed25519 key pair**. Its public key is a normal Solana address, the **one-time address**.
3. The sender transfers VALK (or any Token-2022 asset or SOL) to that address using a standard `transferChecked`, together with a little SOL "for gas" so the recipient can claim without an external fee payer.
4. The sender seals a **cheque** (ephemeral key, ML-KEM ciphertext, address, mint, amount, memo, transaction signature) in a PQ packet and sends it through the onion network. The cheque has fixed size, so every payment looks identical on the wire.
5. The recipient scans incoming mail, re-derives the same seed, recovers the one-time private key, checks it matches the address, and **sweeps** the funds to a wallet of their choice.

**What is hidden:** the connection between the one-time address and the recipient's identity or main wallet; the memo and note contents; the route.
**What is not hidden, and why it matters:**

* The **transfer itself is public**: sender wallet, one-time address, mint and amount are visible in any explorer. ValkNet hides the *recipient link*, not the existence of payments. Hiding the sender and the amount needs different cryptography (§10).
* **The sender can derive the same one-time key** (they computed the same shared secret) and could technically sweep the funds before the recipient. This is the usual trade-off of simple stealth schemes. Payments should be treated as "trust the sender not to claw back", or a future version should add a recipient-only key split.
* **Claiming into a main wallet re-links the funds publicly.** Use a fresh wallet or intermediate hops.
* **Network metadata** (who talks to whom through which relays) is outside the model of a network with few relays.

### 4.5 Components and code
`src/crypto.js`, `src/pq.js`, `src/mlkem768.js` (own FIPS 203 implementation, pure JavaScript, ~300 lines, runs in the browser), `src/onion.js`, `src/stealth.js`, `src/solana-stealth.js`, `src/token.js` (prototype economy), `app/` (PWA and Cloudflare Worker relay). The core has **zero third-party dependencies** (Node `crypto` and `fetch`), by design: less code to audit, nothing to supply-chain.

### 4.6 The app (devnet alpha)
A PWA you install from the web: it creates a vault in your browser, shows a Solana wallet, sends and receives PQ-encrypted chat, and sends and claims stealth payments. A **test-VALK faucet** gives new users 100 test VALK; it is rate-limited and fee-sponsored so a brand-new user needs no SOL. You can share a receive address or a pay-by-link as a **QR code**, and **scan or paste** a QR (or the link text) to pay or add a friend. Chats have an optional **disappearing-messages** timer (off / 1 hour / 24 hours / 7 days): expired messages are deleted on the device and dropped by the relay; without a timer the relay still keeps ciphertext at most 14 days. Each chat also shows a **safety-rune fingerprint** (20 Elder Futhark runes, ≈91.7 bits) derived symmetrically from both parties' X25519 and ML-KEM-768 public keys — a Signal-style safety number, display only; the encryption is unchanged. Compare the runes in person or over another channel; if they match, nobody is in the middle. A contact can be marked as verified on the device. The relay stores **ciphertext only** in per-mailbox Durable Objects and accepts only well-formed rune packets.

**Open relay network (devnet).** The app sends each sealed packet to *N* relays (default 3, settable 2–4). It ranks them per recipient mailbox: the home relay first, for backward compatibility with older clients, then the others by rendezvous hashing `SHA-256(mailbox ‖ relay)`. If a relay fails, it falls over to the next. It polls every known relay (up to 8), merges the results and removes duplicates by ciphertext hash. Relays come from a **signed registry** (`/relays.json`, Ed25519, key built into the app) plus any custom relay URL the user adds; the app shows each relay's health. Anyone can run a relay with the Cloudflare Worker template (`npx wrangler deploy`) or the dependency-free Node/Docker server. Each relay sets its operator's Solana reward address. Recipients sign per-relay **delivery receipts** with a daily key derived from their ValkNet secret, not their wallet. A public tally script turns the receipts into a devnet reward table (§6, RUN_A_RELAY.md); **no tokens are paid**. Today both listed relays (`valknet-app` and `valknet-relay-2`) run on the author's Cloudflare account. They are separate deployments with separate storage, but not yet separate operators.

**Swap to VALK and fees in VALK (devnet demo).** The app has a Swap screen: practice **SOL** (native System transfer to the treasury, no wrap) and free **test** tokens named tUSDT, tBTC, tETH and tXRP (Token-2022, no value, claimable once per address per day) can be swapped for test VALK at a fixed, made-up demo rate from a single config (`SWAP_CONFIG` in `app/core.js`; 1 SOL = 500 VALK on the demo). Devnet SOL is free from public faucets, so it is not claimed from ours; the same per-address and global VALK caps still apply. Settlement needs no new on-chain program: one atomic transaction in which the user sends the asset to the treasury and the treasury sends VALK back; the relay rebuilds and co-signs exactly that message, so it cannot be tricked into paying without receiving. A SOL System transfer is accepted only in that swap message, never on the VALK fee-payer path. Separately, a regular VALK transfer can **pay its network fee in VALK**: the relay is the fee payer and co-signs only a message that passes a strict server-side check (VALK transfers from the user's own account only, at most one token-account creation, and a VALK fee of at least 0.05 VALK to the treasury inside the same transaction), with per-address, per-network and daily limits. Everything is labelled "Test network, demo rate, not real money"; nothing can be bought or sold for money.

**Confidential amounts are not in the app yet.** Solana Token-2022 Confidential Balances (which encrypt amounts and balances, not addresses) are enabled on Solana devnet and mainnet — the ZK ElGamal Proof program `ZkE1Gama1Proof11111111111111111111111111111` is a native program on both. Generating the equality, validity and range proofs needs a large client library. Because keys must not leave the device, the app will not generate those proofs on the server. The current VALK mint cannot add the extension (it has to be set at mint creation). Until a future mint and in-app proofs exist, stealth payments still hide only the recipient link; amounts stay visible on the explorer.

## 5. Threat model

| Adversary | What they see | Outcome |
|---|---|---|
| Passive eavesdropper on one link | Fixed-size encrypted packets | Cannot read; learns that *someone* talks to the relay |
| Harvest-now-decrypt-later (quantum) | Recorded packets | Cannot decrypt: needs both X25519 and ML-KEM-768 |
| A single malicious relay | Ciphertext, next hop, timing | Cannot read; can drop or delay; tampering is detected and attributable in the prototype |
| A relay operator (today: the author runs both listed relays) | Ciphertext and connection metadata for every mailbox polled through that relay | Sees mailbox IDs, timing and IP/connection metadata; cannot read content. Multi-relay delivery removes a single point of *failure*, but while one operator runs every relay it is still a single point of *metadata*. **This is the largest trust gap today** |
| Chain analyst | Every Solana transfer | Sees payments; cannot link a one-time address to the recipient without the scan key |
| Malicious sender in a payment | Knows the one-time key | Can race the recipient to the funds |
| Global passive observer | Entry and exit timing | Can correlate by traffic analysis (not defeated, as with any low-latency onion network) |
| Compromised device | Everything the device knows | Out of scope; keys never leave the device but a rooted device is a lost device |
| Malicious web server | Delivers modified app code | The PWA is served from one origin; **a compromised host could ship bad code**. Mitigation (planned): reproducible builds, signed releases, an installable verified package |

## 6. VALK: utility inside the network

Full detail in [TOKENOMICS.md](TOKENOMICS.md). Short version:

**Roles (each marked by maturity):**

| Role | What it does | Status |
|---|---|---|
| Relay postage | One voucher of VALK per hop pays the relays that carry a message | Prototype (local ledger, 1 VALK/hop placeholder) |
| Blind vouchers | Chaum blind signatures so postage cannot be traced to a buyer | Prototype (single issuer) |
| Relay bond + slashing | A relay locks VALK; provable tampering burns part of it | Prototype (−10 VALK; trusted report) |
| Relay rewards | Operators paid per proven delivery, from fees plus a declining bootstrap pool | Planned |
| Anti-spam mailbox postage | Writing to a mailbox costs a voucher; free tier stays rate-limited | Planned |
| Governance of parameters | Multisig first, bounded on-chain voting later | Planned |

**What VALK is not:** a share, a claim on revenue, a staking-yield instrument for passive holders, or a store of promised value. Rewards go only to people who run honest relays and only out of fees that users paid, plus a capped bootstrap pool.

**Honesty about the prototype economy.** In the demo, voucher issuance, stake and slashing run in a **single simulated ledger**: no real token moves and the slashing is decided by a trusted report. Making that trustless is the hardest open part of the design (see §10).

## 7. Current limitations (read before trusting anything)

1. **Unaudited.** No third-party review of the cryptography, the app or any code has happened. Do not protect anything of real value with it.
2. **Many relays, one operator (so far).** The app sends through several relays, and anyone can run one, but both listed relays are run by the author, and the registry is signed by one maintainer key. Delivery receipts can be inflated by anyone who creates mailboxes (no sybil resistance yet), and no reward is paid. Until independent operators run relays, ValkNet is **a client-side encrypted mailbox with an onion demo, not a decentralized anonymity network.**
3. **Solana L1 signatures are classical** (Ed25519) and transfers are public. The post-quantum protection covers messages and stealth cheques, **not** the on-chain signature. A quantum attacker could forge a signature for an address whose public key is exposed; one-time addresses limit but do not remove this.
4. **Sender can race the recipient** on a stealth payment (§4.4).
5. **Web app delivery trust.** Users trust the origin that serves the PWA each time (until verified builds ship).
6. **Pure-JS ML-KEM is not constant-time.** Fine for a prototype; real deployments need a hardened or native implementation.
7. **Traffic analysis.** Four hops over few operators gives weak resistance against a well-positioned observer. Cover traffic and mixing delays are not implemented.
8. **Faucet and devnet.** Test VALK has no value; the faucet is rate-limited and can run out.
9. **Economy not on-chain.** Postage, bonds and slashing are simulated.
10. **No formal security proofs** of the composed protocol; we rely on standard, well-reviewed primitives composed carefully, which is not the same as a proof.

## 8. ValkNet and Monero

ValkNet is not a replacement for Monero, and it is not "more private" as a currency. Monero is a battle-tested private digital cash system. ValkNet is a young, unaudited research prototype that combines a post-quantum encrypted messenger with stealth payments on Solana. They overlap on "private payments" and diverge almost everywhere else. This comparison is as of 5 December 2026.

### What ValkNet does today that Monero does not

* **Post-quantum confidentiality for messages.** ValkNet messages, onion layers and stealth *cheques* use a hybrid of X25519 and ML-KEM-768 (NIST FIPS 203), so traffic recorded today should remain unreadable if a large quantum computer appears later. Monero's live protocol uses classical elliptic-curve cryptography (ring signatures / CLSAG, stealth addresses, RingCT). A proposed upgrade, **FCMP++** with the **Carrot** addressing scheme, is in public *beta stressnet* testing as of late 2026, with **no mainnet activation date**; it would enlarge the anonymity set and add some forward secrecy, but spend authorization would still be elliptic-curve, so it is not a post-quantum signature scheme. A later research design, **Jamtis-PQ**, aims at post-quantum *payment privacy* and explicitly does not provide post-quantum *soundness* (it would not stop a quantum attacker from forging spends). ValkNet is not fully post-quantum either: Solana's own signatures are classical Ed25519, and ValkNet's sender authentication still uses classical static Diffie-Hellman (§4.2).
* **A messenger and a wallet in one app.** The ValkNet PWA is an end-to-end encrypted chat and a non-custodial stealth wallet, with invite links, pay-by-link, and a fee-sponsored faucet so a new user can try it without already holding SOL. Monero is a currency and a family of wallets; it is not a built-in encrypted messenger.
* **Speed and fees.** Payments settle on Solana (seconds, typically very low fees). Monero targets a new block about every two minutes.
* **No mining of VALK.** There is no ValkNet proof-of-work. Monero is secured by RandomX mining and a tail emission. ValkNet payments inherit Solana's validator security — a different trust model, not "no consensus."
* **Installable from the browser.** The app is a PWA you can put on a phone home screen.

### Where Monero is clearly stronger

This is the more important column if the question is "which is better private money *today*?"

* **On-chain privacy by default.** Every Monero transaction uses stealth addresses, ring signatures and RingCT, so the recipient, the signer (among a ring of possible signers) and the amount are hidden on the ledger. ValkNet stealth addresses hide only the *link between a one-time address and the recipient's identity*. The sender's wallet, the amount and the mint remain visible on Solana. That is a smaller privacy guarantee, and we state it as such.
* **A decentralized, battle-tested network.** Monero has run since 2014, with many protocol reviews and a global peer-to-peer network. ValkNet's live app uses **two relays, both run by the author** (the network is open to other operators but has none yet), the code is **unaudited**, and it runs on **Solana devnet** with test tokens. It is not a production currency.

### Looking ahead

Two items on the ValkNet roadmap close *part* of the payment-privacy gap, without claiming Monero's model:

1. **Confidential amounts.** Solana Token-2022 *Confidential Balances* can encrypt transfer amounts and balances. Official program status is that the extension is deployed on all clusters, including mainnet (re-enabled on 17 June 2026 after a 2025 proof-system bug took it offline for about a year). **Account addresses stay public.** The extension has to be enabled when a mint is created and cannot be added to the current devnet VALK mint, so this waits for a future mint.
2. **Sender privacy**, as research: hiding who paid, not only who was paid. No design is chosen yet.

Sources: [getmonero.org — About Monero](https://www.getmonero.org/resources/about/) (RingCT, stealth addresses, ring signatures, RandomX, ~2-minute blocks); Monero CLI v0.18.5.4 (16 October 2026) is the current production release, with no network upgrade in that notes; FCMP++ / Carrot beta stressnet (v3.1, October 2026) and Monero Research Lab notes of 2 December 2026 (audit underway, no mainnet date); [Solana Token-2022 project status](https://www.solana-program.com/docs/token-2022/status) and the [Confidential Balances documentation](https://solana.com/developers/docs/tokens/extensions/confidential-transfer).

## 9. Tokenomics (summary)

**Total supply 100,000,000 VALK. Fixed. No emission ever.** The devnet mint already has its mint authority disabled and no freeze authority; mainnet, if it happens, uses a **new** mint with the same properties, plus no transfer-fee, permanent-delegate or transfer-hook extensions.

| Bucket | % | VALK | Release |
|---|---:|---:|---|
| Relay Rewards | 40% | 40,000,000 | Protocol-released per proven delivery; yearly cap falls 20% a year (Y1 8.0 M, Y2 6.4 M, Y3 5.12 M …) |
| Community & Ecosystem | 20% | 20,000,000 | Multisig grants, bounties, hackathons; ≤ 2 M per quarter |
| Liquidity | 15% | 15,000,000 | Up to 5 M at the earliest, only after the mainnet gates; LP locked or burned |
| Treasury | 15% | 15,000,000 | 36-month linear vesting; 2-of-3 multisig; audits, infrastructure, legal |
| Founder | 10% | 10,000,000 | 12-month cliff + 24-month linear vesting, on-chain |

Insiders (founder + treasury) hold at most 25%. No presale, no private round, no sale by the author. **No promise of price, yield, liquidity or exchange listing.** Devnet balances carry no entitlement to mainnet.

## 10. Roadmap

The order matters: trust first, token last.

| Phase | Deliverable | Status |
|---|---|---|
| **0 · Research prototype** | PQ hybrid crypto, PQ onion, stealth flow, 4-node demo, tests, browser playground | **Done** |
| **1 · Devnet app (alpha)** | Chat + wallet PWA, ciphertext-only relay, test faucet, onboarding, invite links, pay-by-link | **Live (alpha)** |
| **2 · Transparency and review** | Public code mirror(s), this whitepaper and tokenomics, public bug bounty paid from the community pool, third-party code review | In progress |
| **3 · Decentralized relay network** | **Done on devnet:** relay software anyone can run (Cloudflare Worker template, Node/Docker), signed relay registry with health checks, multi-relay fan-out/failover in the app, recipient-signed delivery receipts and an epoch tally script. **Planned:** independent operators, on-chain relay registry, bond and fee escrow program, sybil-resistant receipts tied to postage, per-link forwarding receipts, decentralized voucher issuance, actual reward payouts | In progress |
| **4 · Hardening** | Independent security audit of crypto and programs; cover traffic and mixing delays; verified/reproducible app builds; trustless fault proofs for slashing | Planned |
| **5 · Chat and wallet products** | Polished native or installable chat app and wallet on ValkNet; contact discovery without phone numbers; group chats; recurring and invoice payments | Planned |
| **6 · Confidential amounts** | Solana Token-2022 Confidential Balances (live on Solana mainnet since 17 June 2026; addresses remain public). Must be enabled at mint creation, so it waits for a future VALK mint, not the current devnet mint. | Planned |
| **5b · Swaps and fee payer (mainnet, conditional)** | On devnet, swaps and VALK-denominated fees are a demo with test tokens and a treasury. On a future mainnet the same Swap screen would route through an existing DEX aggregator (**Jupiter**) against a real VALK/USDC or VALK/SOL pool, swapping SOL (via wrapped SOL / Jupiter wrap-and-unwrap), USDC, USDT and wrapped BTC and ETH; switching is a configuration change (`SWAP_CONFIG.active`, the mainnet VALK mint). **XRP has no native Solana version, so it is out of scope.** A VALK-for-fees relay would then need real liquidity and abuse limits. No real-money exchange, fiat or custody is offered by ValkNet. | Planned, gated like phase 8 |
| **7 · Sender privacy** | Research into hiding the sender and the payment graph (today ValkNet stealth hides only the recipient link), plus recipient-only key splitting. No design is chosen yet. | Research |
| **8 · Mainnet, conditionally** | New mint, vesting contracts, a minimal liquidity pool. Only if every gate in TOKENOMICS §7 holds. **Possibly never.** | Gated |

**Mainnet gates (all required):** hundreds of real weekly devnet users; independent relay operators; published independent review and a running bug bounty; no single voucher issuer; legal review; a multisig with three independent signers.

## 11. Open problems we are working on

* **Trustless slashing.** In onion routing, the node that receives a corrupted packet cannot always prove which neighbour corrupted it without revealing keys. Candidate design: signed per-link forwarding receipts plus an accuser bond and dispute window. Needs peer review.
* **Decentralized blind-voucher issuance.** Threshold blind signing among bonded operators so no one party can censor or deanonymize buyers.
* **Metadata resistance.** Cover traffic, batching and delays without ruining latency for chat.
* **Recipient-only stealth keys** to remove the sender race.
* **Confidential amounts and sender privacy** on Solana, as in §8 and §10 — Token-2022 Confidential Balances hide amounts but not addresses; hiding the sender is still an open design problem.
* **Post-quantum on-chain signatures** depend on Solana's own roadmap; ValkNet will adopt whatever the chain provides.

## 12. Team and governance

ValkNet is built by one independent developer, **Nikolay (nikynik6)**, as an individual. There is no company, foundation or DAO today, no employees and no investors. All published code and claims are the author's responsibility. The planned governance (multisig, then bounded on-chain voting) is described in TOKENOMICS §2.8. Treasury control is honest only if there are three independent signers; until then the treasury bucket is not a spendable fund.

## 13. Risks, legal notice and disclaimers

**Not an offer.** This document is for information and technical discussion. It is **not** an offer to sell, a solicitation, a prospectus or investment, legal, tax or financial advice, and it must not be read as a promise that any token will exist, be listed, have value or be redeemable. The author is not selling VALK. In any jurisdiction where describing or distributing it would be an offer of securities, this document does not make one.

**VALK is described only as a utility mechanism** for pricing a relay service and securing its operators. It confers **no** ownership, profit share, revenue right, dividend, voting right in a company, or claim against the author. There is **no yield** for holding.

**Risks of using ValkNet.**

* *Software risk.* Unaudited code can contain fatal bugs: loss of funds, loss of privacy, loss of messages.
* *Cryptographic risk.* ML-KEM-768 and the protocol are new; a break or an implementation flaw could expose traffic.
* *Operational risk.* The relay or the faucet can go down, change or disappear. Mailbox messages are kept for at most 14 days (and at most 200 per mailbox).
* *Privacy risk.* Misuse (claiming to a main wallet, reusing addresses, sharing identifiers in chat) deanonymizes users. Metadata may leak through relays, all of which are run by the author today.
* *Chain risk.* Solana outages, upgrades, or the classical Ed25519 signature scheme being broken by quantum computers.
* *Token risk (if a token ever exists).* Total loss of value is possible; markets may be illiquid, volatile or manipulated; no market maker or listing is promised.
* *Key loss.* There are no accounts and no recovery. Lose the seed, lose the funds and identity.

**Regulatory and legal risk specific to privacy tools.** Privacy-enhancing technology and tokens are the subject of active regulation and enforcement in many countries. Laws can treat tools that obscure payment links as high-risk, require identification or licensing of operators or issuers, restrict public offers of tokens, or impose sanctions-related liability. Public cases involving privacy protocols show that authors and operators can be the target of legal action even when they never custody funds. The author is a private individual, not a registered company, and the rules on digital assets, token issuance and promotion where the author lives are restrictive and still evolving. ValkNet is designed **not to custody or pool funds** and **not to sell tokens**, but no design guarantees legal treatment.

**Your responsibility.** Users are responsible for obeying the laws that apply to them, including those on sanctions, tax and the use of cryptography. Do not use ValkNet for unlawful purposes. Do not rely on it for protection where an error can endanger life, liberty or significant property.

**Forward-looking statements.** The roadmap and parameters are intentions that can change or be abandoned. Updates will be recorded in the public repository history.

**No warranty.** The software is provided "as is".

## 14. Verification and links

* Repository: <https://github.com/ekzege-tech/valknet>
* Official Telegram channel: <https://t.me/valknet>
* Run a relay (operator guide): <https://valknet-playground.valknet.workers.dev/run-a-relay> · signed relay registry: <https://valknet-playground.valknet.workers.dev/relays.json> · second relay: <https://valknet-relay-2.valknet.workers.dev/>
* VALK devnet mint (Token-2022): `8LBPjSjXZ4MCRb8XsroUPsJV4r9BMcbwez9CU65ELgPq` · supply 100,000,000 · 9 decimals · mint authority: none · freeze authority: none (verifiable on any devnet explorer; test token only)
* Playground (runs in the browser, no server): <https://valknet-playground.valknet.workers.dev/>
* App (devnet alpha): <https://valknet-app.valknet.workers.dev/>
* Technical notes in the repo: `POST_QUANTUM.md` (hybrid crypto, ML-KEM-768), `STEALTH.md` (stealth payments, devnet proofs), `app/DEVNET_E2E.md` (app end-to-end runs), `TOKENOMICS.md`
* To reproduce the tests: `npm test`, and `VALKNET_MLKEM=js npm test` for the pure-JS ML-KEM-768 backend.

Security reports and critique are welcome and will be credited. Peer review is the point of publishing this draft.
