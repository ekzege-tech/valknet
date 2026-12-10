# ValkNet — security-audit applications (ready to paste)

Updated 10 December 2026 (Asia/Vladivostok). Applicant: **Nikolay Ruban**, individual developer in Russia. Contact: **Ekzege@bk.ru** · GitHub **ekzege-tech** · X **@nikynik6** · Telegram **@nikynik92**.

**Nothing here has been submitted, no account has been created, and no email has been sent.** Nikolay opens each form himself, pastes the answers and presses submit.

Code to cite: commit `29dfa48` on https://github.com/ekzege-tech/valknet (`main`; deployed as worker version 60f44f6b6114). Live app: https://valknet-app.valknet.workers.dev/.
Status stated in every answer: **Solana devnet, unaudited, solo developer, no funding, no token, no token sale.**

---

## 1. OTF Security Lab

### How to apply (checked 10 Dec 2026)

| Step | URL | Notes |
|---|---|---|
| Program page | https://www.opentech.fund/labs/security-lab/ | "Apply Now" → the online application form |
| **Application form** | **https://apply.opentech.fund/security-lab/** | Behind login: visiting it redirects to the OTF "Log in or signup" page |
| Log in / sign up | https://apply.opentech.fund/auth/?next=/security-lab/ | Enter **Ekzege@bk.ru** and press **Next** (OTF emails a login link), or use **Log in with password** / **Log in with passkey** / **Google**. Platform mail comes from `app@apply.opentech.fund`. |
| Set a password (optional) | https://apply.opentech.fund/account/password/reset/ | |

- **Account needed: yes** (an OTF application-platform account; the email-link login confirms the address).
- Use **Save draft** first; **Submit for review** only after Nikolay's OK. **Copy questions to clipboard** gives the exact question wording.
- Do not email `security_lab@opentech.fund`: that address is for recommending someone else's project and for vendor RFPs.

### Eligibility (Russia)

- Program page: open to tools that "contribute to internet freedom anywhere in the world"; individuals must be 18 or older.
- OTF applicant guidebook FAQ: "Individuals ages 18+ or organizations … irrespective of nationality, creed, or sex are eligible to apply."
- No public OTF text excludes Russia-based applicants, and the Security Lab publishes audits of Russia-related surveillance. Residual risk: OTF is funded by the US Congress, so if ValkNet is selected there may be a legal/sanctions check before a contract with an auditor. Nothing public says that blocks an individual in Russia. **No stated blocker.**

### Form questions

The Security Lab form is behind the login, so its exact question labels and limits could not be read. The blocks below are written by topic. After signing in, use **Copy questions to clipboard** and paste each block into the matching question. If a question has a word limit, shorten the block; nothing below is longer than about 350 words.

**Profile (if asked)**

| Field | Answer |
|---|---|
| Full name | Nikolay Ruban |
| Email | Ekzege@bk.ru |
| Organization | Individual (no company) |
| Country | Russia (only if asked) |
| 18 or older | Yes |

**Project title**

```
ValkNet — post-quantum private messenger and stealth payments (Solana devnet alpha)
```

**Website / demo**

```
https://valknet-app.valknet.workers.dev/
```

**Source code**

```
https://github.com/ekzege-tech/valknet (MIT)
Commit for review: 29dfa48
SECURITY.md: https://github.com/ekzege-tech/valknet/blob/main/SECURITY.md
Threat model: https://github.com/ekzege-tech/valknet/blob/main/docs/THREAT_MODEL.md
```

**Short summary**

```
ValkNet is an open-source browser app for end-to-end encrypted chat and stealth payments without a phone number or email. Messages use a hybrid of X25519 and ML-KEM-768 (FIPS 203) and are signed with Ed25519 + ML-DSA-65 (FIPS 204); they travel through ciphertext-only relays. Recent additions: ephemeral sessions with a per-message ratchet and a burn button, and Quantum Legacy, a dead man's switch for heirs. It is a Solana devnet alpha, MIT-licensed, built by one developer, and has not been independently audited.
```

**Type of support** (check all that apply)

```
Cryptographic design review
Software security / code review
Security architecture review (relay, mailbox and legacy design)
```

**What the project is / approach**

```
ValkNet is a working research prototype and Solana devnet alpha: a private messenger plus stealth payments that runs in a browser, with no phone number or email.

A user generates keys on the device. Chat is sealed with a hybrid KEM (X25519 + ML-KEM-768, FIPS 203, combined with HKDF-SHA256 in an X-Wing-style binder) and signed with a hybrid of Ed25519 and ML-DSA-65 (FIPS 204); both signatures must verify. Messages go through ciphertext-only relays over two hops, so that no single relay is supposed to see both who you are and whom you talk to. Payments use hybrid stealth addresses on Solana devnet and land in a WinterWallet Winternitz (hash-based, quantum-resistant) vault; the user can withdraw to their own wallet.

New since early December 2026:
- Ephemeral sessions: a fresh hybrid X25519 + ML-KEM-768 handshake per chat, an HKDF key schedule and a symmetric hash ratchet, so every message has its own key that is deleted after use. Keys rotate on demand and automatically every 50 sent messages. Both screens show 6 runes derived from the session transcript as a quick MITM check. A Burn button (and an optional auto-burn timer: 1 h / 24 h / 7 d) wipes the session keys and that chat's session messages.
- Quantum Legacy (dead man's switch): the owner picks 1–3 heirs, an inactivity period (7/30/90/180 days) and an optional final message. The app seals one envelope per heir to that heir's hybrid X25519 + ML-KEM-768 key, signed with Ed25519 + ML-DSA-65. A relay Durable Object keeps a signed heartbeat from the owner's device; it warns the owner 7 days and 1 day before the deadline and then posts each heir's ciphertext to that heir's mailbox.

I live in Russia, where mainstream messengers are repeatedly restricted. The point of the project is private communication that does not depend on one company, one phone number, or classical cryptography alone, against an adversary that can record traffic today ("harvest now, decrypt later"). Anyone can run a relay; the code is MIT.

This is not a replacement for Signal, and it is not production-ready. We say that in the app and in the docs.
```

**Why internet freedom / who it is for**

```
People who need private communication and private payments under censorship or pervasive collection, including in countries that block or surveil mainstream messengers. The design avoids phone-number or email signup, keeps keys on the device, and uses post-quantum algorithms so that recorded ciphertext should stay confidential even if large quantum computers arrive. Ephemeral sessions add forward secrecy inside a chat and a way to wipe it; Quantum Legacy lets someone pass access to trusted heirs if they disappear.

I am an individual developer in Russia. I am not claiming that ValkNet is already a widely used circumvention tool — it is early, with few testers — but that is the problem it is built to address, and it will not be safe to recommend until it has been independently reviewed.
```

**Scope we ask the lab to review**

```
A cryptographic design review plus a code review of:

1. src/crypto.js and src/pq.js — hybrid X25519 + ML-KEM-768 KEM, HKDF combiner, sealed-sender ChaCha20-Poly1305 packets
2. app/core.js outside the vendored @noble bundle — remaining hand-written SHA-256 / HKDF / ChaCha20-Poly1305 / Ed25519-verify, hybrid signatures and key pinning, password lock and encrypted backup, stealth derivation, vault client, ephemeral-session handshake/ratchet/rotation/burn, Quantum Legacy client envelopes
3. relay/relay-core.mjs — two-hop routing, mailboxes, receipts, signed registry
4. relay/legacy-core.mjs — Quantum Legacy Durable Object: signed heartbeat/edit/cancel, alarm-based warnings and release, replay/rate/size limits
5. Architecture: mailbox addressing, relay trust, key lifecycle, legacy release trust

About 2,800 lines of first-party JavaScript in that scope (the vendored @noble libraries, UI and translations excluded). 184 automated tests pass; npm audit reports 0 vulnerabilities. Language: JavaScript (Node and browser). Licence: MIT. Please pin the review to commit 29dfa48.

Please also do a fix-verification round after we patch. We agree to publication of the report after a responsible-disclosure period.
```

**Current security status (honest)**

```
Unaudited. We have published an internal review (docs/THREAT_MODEL.md) with 12 findings. Fixed in 8d2243e: browser X25519 / Ed25519 signing / ML-KEM-768 now go through vendored @noble/curves and @noble/post-quantum; hop-layer SSRF guard; framing/CSP headers. Open issues from that review:
- mailbox ids are derived from public contact keys (flooding and linkability);
- the client fetches the exit relay's hop key directly (the exit can see the client IP);
- keys in browser localStorage, password optional (PBKDF2, not memory-hard);
- the signed relay registry has no client-side rollback protection;
- the pure-JS ML-KEM fallback (Node < 24, playground) is not constant-time;
- sealed-sender authentication uses static X25519 DH (not PQ);
- hop-layer request replay is not rejected.
Relays are currently operated by one party. @noble/post-quantum itself has not had an independent third-party audit (the author self-audited v0.6.1).

Known limits of the new features: ephemeral sessions give ephemerality, not anonymity — relays still see which mailboxes exchange packets and when; a burn cannot force a modified or offline peer to delete anything; 6 runes (~27 bits) are a quick check, the 20-rune contact fingerprint stays the strong check. Quantum Legacy depends on the relay being up, and the relay operator (currently me) could release early or never, though cannot read the package; heirs must open the app within 14 days of release; "vault access" hands the heir a copy of the owner's ValkNet secret; the vault snapshot can go stale.

Devnet only; test tokens have no monetary value. Do not protect anything of real value with it today.
```

**Team / applicant**

```
Sole developer: Nikolay Ruban (individual, 18+).
Email: Ekzege@bk.ru
GitHub: https://github.com/ekzege-tech
X: @nikynik6
Telegram: @nikynik92
No company, no investors, no funding, no paid staff, no token. I can respond to auditors and ship fixes.
```

**Previous audits**

```
None by a third party. Only my internal review linked above.
```

---

## 2. Zealynx Audit Grants

### How to apply (checked 10 Dec 2026)

| Step | URL | Notes |
|---|---|---|
| Old program home | https://grants.zealynx.io/ | **Redirects to https://partners.zealynx.io/** — "Zealynx Partners … Formerly Zealynx Audit Grants". Partners says it passes on "Free audit requests with no proposed contribution" and asks for shared cost, equity or revenue share. |
| Program page (still up) | https://grants.zealynx.io/grants | Old Audit Grants description |
| **Create account** | **https://grants.zealynx.io/auth** | Sign up with email + password (then **confirm the email** via the link they send), or **Continue with GitHub** |
| **Application form** | **https://grants.zealynx.io/apply** | Requires sign-in. Drafts save automatically; **after Submit the application cannot be edited.** |
| Season 2 results | https://grants.zealynx.io/rounds/season-2-results | Season 2 closed 4 Oct 2026. Says "Create an account — you will hear about Season 3 first". No Season 3 dates published. |

**Blockers**
1. **No open season found.** The form only accepts applications when a season is `open` or `upcoming`; otherwise it shows "No active grant season". Season 3 is announced but not dated. Save a draft if the form lets you; otherwise wait.
2. **Program moving to a paid/partnership model.** The root domain now points to Zealynx Partners, which wants a contribution. ValkNet has no money, no token and no revenue, so we do not offer equity or revenue share there.
3. **Scope fit.** Terms §2: "Open to Web3 protocols or projects with written smart contract code". The GitHub field helper says "Must contain smart contract code". ValkNet has no own on-chain program (the WinterWallet vault program is third-party). Zealynx does list dApp/frontend and wallet-security reviews, but a grant aimed at smart contracts may rank a client-crypto project low.
4. **Russia.** FAQ: "no geographic, nationality, or residency restrictions, subject to applicable sanctions law." Terms §14: applicants warrant they are not on OFAC SDN / EU / UK / UN lists; comprehensive-sanctions exclusions are Cuba, Iran, DPRK, Syria, Crimea, DNR/LNR, plus "Russian Federation sectoral acknowledgement"; Zealynx may screen and terminate. **Not a stated ban on a Russian individual, but a screening risk.**

### Account sign-up fields (`/auth`)

| Field (exact label) | Required? | Answer |
|---|---|---|
| How did you hear about Zealynx Audit Grants? | **Yes** | AI / LLM (ChatGPT, Claude, etc.) |
| Telegram handle | Optional | @nikynik92 |
| GitHub repository | Optional | https://github.com/ekzege-tech/valknet |
| This repository is private (checkbox shown after a repo is entered) | Optional | Leave unticked (public repo) |
| Email | **Yes** | Ekzege@bk.ru |
| Password | **Yes** | Nikolay chooses it himself; not written here |
| Continue with GitHub | alternative | Optional alternative to email sign-up |
| Terms of use / privacy policy | by continuing | https://grants.zealynx.io/terms-of-use · https://grants.zealynx.io/privacy-policy |

### Application form — field by field

Four steps: **Protocol → Team → Scoring Tasks → Review**.

#### Step 1 — Protocol

| Field (exact label) | Required? | Limits / options | Answer |
|---|---|---|---|
| Protocol or project name | **Yes** | text | `ValkNet` |
| Project website | Optional | URL | `https://valknet-app.valknet.workers.dev/` |
| Brief description of what your protocol does | **Yes** | **max 500 characters** | Box A |
| GitHub repository URL | **Yes** | URL; helper: "Must contain smart contract code." | `https://github.com/ekzege-tech/valknet` |
| This repository is private | Optional switch | | **Off** |
| Target chains | **Yes** (≥1) | Ethereum, Arbitrum, Optimism, Base, Polygon, BSC, **Solana**, StarkNet, Fuel, Avalanche, Other | **Solana** |
| Primary smart contract language | **Yes** | Solidity / Rust (Solana) / Cairo (StarkNet) / Sway (Fuel) / **TypeScript** / Multiple languages / Other | **TypeScript** (the code is JavaScript; there is no own on-chain program) |
| Development stage | **Yes** | Development / **Testnet** / Mainnet / Preparing Launch | **Testnet** (Solana devnet) |
| Estimated lines of code | Optional | helper: "Smart contract code only." | **Leave blank** (no first-party on-chain code; the ~2,800-line JS scope is in Box B) |
| Previously audited | Switch | | **Off** |

**Box A — Brief description (472 characters, limit 500):**

```
ValkNet is an open-source (MIT) browser app for post-quantum encrypted chat and stealth payments on Solana devnet, with no phone number or email. Messages use a hybrid X25519 + ML-KEM-768 KEM and hybrid Ed25519 + ML-DSA-65 signatures, and travel through ciphertext-only two-hop relays on Cloudflare Workers. New: ephemeral sessions (per-message ratchet, 6-rune MITM check, burn) and Quantum Legacy (dead man's switch for heirs). No own on-chain program. Devnet, unaudited.
```

There is no commit-hash field; the hash is in Box B.

#### Step 2 — Team

| Field (exact label) | Required? | Limits | Answer |
|---|---|---|---|
| Your full name | **Yes** | | `Nikolay Ruban` |
| Your role | **Yes** | | `Founder and sole developer` |
| Contact email | **Yes** | email | `Ekzege@bk.ru` |
| Telegram handle | Optional | | `@nikynik92` |
| X (Twitter) handle | Optional | | `@nikynik6` |
| Why should your protocol receive this grant? | **Yes** | **max 200 words** | Box B |
| Expected mainnet launch date or timeline | Optional | free text | `No mainnet until after an independent audit. The devnet app is live. Timeline depends on the audit and on fixing its findings.` |
| Solo founder, or a team of 2–3 with no priced equity round (9 pts) | Optional switch | | **On** (true: solo, no funding round) |
| Your team is choosing the auditor — not your investors and not a chain ecosystem audit-grants program (6 pts) | Optional switch | | **On** (true: no investors) |
| Accelerator, incubator, or hackathon affiliation | Optional | | Leave blank |

**Box B — Why should your protocol receive this grant? (190 words, limit 200):**

```
ValkNet is a working, open-source (MIT) JavaScript client for hybrid post-quantum chat and stealth payments on Solana, built by one developer. Messages are sealed with X25519 + ML-KEM-768 (FIPS 203) and signed with Ed25519 + ML-DSA-65 (FIPS 204). It adds ephemeral sessions with a per-message hash ratchet, key rotation every 50 messages, a burn button and a 6-rune session check, plus Quantum Legacy, a dead man's switch that delivers per-heir hybrid-encrypted packages through a relay alarm. The live app is on Solana devnet: https://valknet-app.valknet.workers.dev/.

Users may rely on it under censorship. I have no investors, no funding, no token and no token sale. I want ValkNet to be among the first independently reviewed post-quantum messengers on Solana.

I ask for a review of the client crypto and relay logic, not an on-chain program: src/crypto.js, src/pq.js, src/stealth.js, src/solana-stealth.js, relay/relay-core.mjs, relay/legacy-core.mjs and app/core.js outside the vendored @noble bundle (about 2,800 lines). Commit 29dfa48. 184 automated tests, a published threat model and SECURITY.md. I list our open findings openly (mailbox ids from public keys, client IP visible to the exit relay, optional password on local keys) and will fix what the review finds.
```

#### Step 3 — Scoring Tasks (all optional)

| Field | Answer |
|---|---|
| Krait Claude Skill Report URL (10 pts) | Leave blank |
| Krait Platform Assessment Link (10 pts) | Leave blank |
| Complete 3 eMBA Modules (10 pts) | Not done (auto-detected) |
| Complete 1 Shadow Audit (10 pts) | Not done (auto-detected) |

#### Step 4 — Review

- Check the preview.
- **I have read and agree to the Grant Terms and Conditions.** — tick only after reading https://grants.zealynx.io/terms (note §14 sanctions clause).
- **Submit Application** only when a season is open **and** Nikolay says to submit.

---

## 3. Other options (unchanged)

Solana Audit Subsidy (Areta, up to 30%, next cohort closes 7 Jan 2027) needs a budget for the remaining ~70%. OSTIF remains a possibility. Not drafted here.
