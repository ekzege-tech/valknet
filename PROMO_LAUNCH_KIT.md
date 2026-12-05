# ValkNet — Promo Launch & Outreach Kit

**Prepared:** 4 December 2026, Asia/Vladivostok (UTC+10)  
**Status:** preparation only. **Nothing in this file has been posted, sent, or submitted.**  
**Rule:** every outgoing post, listing, or grant form goes out only after Nikolay reviews the text and presses Publish / Submit himself.

This kit is built so a launch pass can be done in minutes: copy, attach the banner or demo video, click the verified URL, paste, publish.

---

## 0. Morning checklist (suggested order)

Do these first; they create the public trail everything else can link to.

1. **X thread from `@nikynik6`** — Post 1 is 273 characters (under the 280 limit). Attach the official banner and demo video v3 to Post 1.
2. **Hacker News — Show HN** — title + first comment below.
3. **Solana Forum → Research** — technical showcase (not a SIMD/sRFC).
4. **Directories that take a form, not a feed post:** Alchemy Dapp Store, RootData (create project), DevHunt, then Product Hunt (best Tue–Thu, ~00:01 Pacific).
5. **Reddit** — start with `r/solana`. Wait at least a few hours (better: the next day) before `r/cryptography` and `r/CryptoTechnology`, so it does not look like a blast.
6. **Russian venues** — Bits.media «Разработка», then a hand-rewritten Habr sandbox article, then VC.ru Tribuna.
7. **Grants** — only if the Solana Foundation form has not already been sent; then Giveth; NLnet only with eyes open (deadline 3 January 2027, 12:00 CET).

Do **not** mass-message Telegram groups or Bitcointalk Altcoin Announcements. That reads as a token shill and gets the project banned or ignored.

---

## 1. Canonical facts (do not invent or inflate)

Use only these numbers and links. The crypto is **unaudited**. VALK is a **Solana devnet** Token-2022 mint, not a mainnet asset. Do not promise returns, a TGE, or “unbreakable” security.

| Item | Value |
|------|--------|
| Live Interactive Playground | https://valknet-playground.valknet.workers.dev/ |
| Public repo | https://github.com/ekzege-tech/valknet |
| Technical proposal | https://github.com/ekzege-tech/valknet/blob/main/SOLANA_FOUNDATION_DEVELOPER_TOOLING_PROPOSAL.md |
| Core crypto | Hybrid post-quantum: `X25519 + ML-KEM-768` (FIPS 203) + `HKDF-SHA256` + `ChaCha20-Poly1305` |
| Routing | 4-hop Norse onion routing `Odin → Heimdall → Loki → Freya` (relay rewards; `−10 VALK` tamper slashing) |
| Payments | Anonymous stealth cheques on Solana devnet |
| Engineering | Zero runtime dependencies; **78/78** tests passing; runs 100% locally in the browser; auto-translate in the playground |
| Devnet VALK mint | `8LBPjSjXZ4MCRb8XsroUPsJV4r9BMcbwez9CU65ELgPq` |
| Verified stealth send | https://explorer.solana.com/tx/attPpCgpEPRHFffq3vAisPnPybA2RXJVwd8JU9vXn1ogvZrnekaBSb49si8rP29VvVNCvwLpo7ZhE3z4wFyS8yn?cluster=devnet |
| Verified stealth claim | https://explorer.solana.com/tx/4CkKTvKU9b4UzTMeuyoSKbKKxdemWSH3DcFFVvWCKr1tQw1zt83sqw9zFMtz1G1wWiF2LMRyXXgVLGfuK1o6idsi?cluster=devnet |
| Roadmap | ValkNet Private Messenger (anonymous post-quantum chat, no phone/email); ValkNet Non-Custodial Stealth Wallet (Solana & VALK, one-tap runic payment cheques in chat); incentivized relays and mainnet |

**Local assets to attach**

- Official banner (Valknut + “ANONYMITY · PRIVATE PAYMENTS”): `/cursor/stores/user/grok-bot/agents/f2d6c2e7-b842-477a-aa4f-77f4be02208a/assets/b818e90a798224949918b5756318c10625b8fd49dc7b298d6713c606acb66713.jpg`
- Demo video v3 (cyber-nordic score): `/workspace/valknet/demo-valknet-v3.mp4`

Solana Explorer links were rate-limited (HTTP 429) from this environment on 4 Dec 2026; they are the project’s previously recorded official devnet transaction URLs, not 404s.

---

## 2. X (Twitter) launch thread — 3 posts, English

Account: `@nikynik6`. Builder tone, not memecoin hype.  
Character counts use X’s rule that each `http(s)` URL counts as **23** characters. Media attachments do not consume the 280-character budget.

**Attach to Post 1:** official banner + `demo-valknet-v3.mp4`.

### Post 1 (273 / 280 characters) — paste this first

```
ValkNet is live in the browser: post-quantum anonymous messaging and stealth payments on Solana.

X25519 + ML-KEM-768 · 4-hop onion routing · Token-2022 stealth cheques on devnet · 78/78 tests · zero runtime deps.

https://valknet-playground.valknet.workers.dev/

@solana @SolanaFndn @SuperteamDAO
```

### Post 2 (280 / 280 characters) — reply to Post 1

```
How it works, all in the browser:

• Hybrid PQ encryption: X25519 + ML-KEM-768 (FIPS 203) + HKDF-SHA256 + ChaCha20-Poly1305
• 4-hop onion routing: Odin → Heimdall → Loki → Freya (relay rewards, −10 VALK slash)
• 78/78 tests, zero runtime deps

Open source: https://github.com/ekzege-tech/valknet
```

### Post 3 (270 / 280 characters) — reply to Post 2

```
Next: a private PQ messenger (no phone/email) and a non-custodial stealth wallet — one-tap runic cheques in chat, then relays + mainnet.

Devnet VALK mint: 8LBPjSjXZ4MCRb8XsroUPsJV4r9BMcbwez9CU65ELgPq

Stealth send: https://explorer.solana.com/tx/attPpCgpEPRHFffq3vAisPnPybA2RXJVwd8JU9vXn1ogvZrnekaBSb49si8rP29VvVNCvwLpo7ZhE3z4wFyS8yn?cluster=devnet
Claim: https://explorer.solana.com/tx/4CkKTvKU9b4UzTMeuyoSKbKKxdemWSH3DcFFVvWCKr1tQw1zt83sqw9zFMtz1G1wWiF2LMRyXXgVLGfuK1o6idsi?cluster=devnet
```

Optional fourth reply (only if someone asks for the write-up): the technical proposal URL.

---

## 3. English forums and developer boards

### 3.1 Solana Forum — technical showcase

- **Home (HTTP 200):** https://forum.solana.com/
- **Best section:** Research (`/c/research/9`) — live discussions of Solana research and tooling. Do **not** post this as a SIMD, sRFC, or Governance topic.
- **New topic (HTTP 200):** https://forum.solana.com/new-topic?category=research
- **Why it fits:** builders, core-adjacent readers, grant reviewers. Low consumer traffic, high signal. The forum is now mostly protocol/research (the old “Developers” category redirects to sRFC).
- **Audience:** Solana builders and researchers, not retail investors.

**Title**

```
ValkNet: browser-native post-quantum onion messaging and Token-2022 stealth cheques (devnet)
```

**Body**

```
I am sharing a working prototype, not a token sale.

ValkNet is an open-source private messaging and stealth-payments layer on Solana. The interactive playground runs entirely in the browser (auto-translate included):

https://valknet-playground.valknet.workers.dev/

What is implemented today:
- Hybrid post-quantum encryption: X25519 + ML-KEM-768 (FIPS 203), HKDF-SHA256, ChaCha20-Poly1305
- 4-hop onion routing (Odin → Heimdall → Loki → Freya), with relay rewards and −10 VALK slashing for tampering
- Anonymous Token-2022 stealth cheques on Solana devnet
- Zero runtime dependencies, 78/78 tests passing

Source: https://github.com/ekzege-tech/valknet
Technical proposal: https://github.com/ekzege-tech/valknet/blob/main/SOLANA_FOUNDATION_DEVELOPER_TOOLING_PROPOSAL.md

Devnet VALK mint: 8LBPjSjXZ4MCRb8XsroUPsJV4r9BMcbwez9CU65ELgPq
Verified stealth send: https://explorer.solana.com/tx/attPpCgpEPRHFffq3vAisPnPybA2RXJVwd8JU9vXn1ogvZrnekaBSb49si8rP29VvVNCvwLpo7ZhE3z4wFyS8yn?cluster=devnet
Verified stealth claim: https://explorer.solana.com/tx/4CkKTvKU9b4UzTMeuyoSKbKKxdemWSH3DcFFVvWCKr1tQw1zt83sqw9zFMtz1G1wWiF2LMRyXXgVLGfuK1o6idsi?cluster=devnet

Honest limitations: the JS crypto has not had an external audit, it is not claimed to be constant-time, and VALK is devnet-only. Roadmap is a private messenger (no phone/email) and a non-custodial stealth wallet with one-tap runic cheques in chat, then incentivized relays and mainnet.

I would value technical critique — especially on the hybrid KEM construction, the stealth-cheque flow, and the relay incentive/slashing model.
```

### 3.2 Hacker News — Show HN

- **Submit (GET HTTP 200; HEAD is 405, which is normal for HN):** https://news.ycombinator.com/submit
- **Show HN guidelines (GET HTTP 200):** https://news.ycombinator.com/showhn.html
- **Why it fits:** developers and early technical angels. HN punishes hype and “web3 marketing.” Lead with the working demo and the constraints.
- **Audience:** builders, security-curious readers, occasional investors who lurk.

**Title**

```
Show HN: ValkNet – post-quantum onion messaging and stealth payments on Solana
```

**URL field**

```
https://valknet-playground.valknet.workers.dev/
```

**First comment (post immediately after the story appears)**

```
I built ValkNet as a browser-native prototype for anonymous messaging and stealth payments on Solana.

You can try it locally in the browser (no install): https://valknet-playground.valknet.workers.dev/

Implementation today:
- Hybrid post-quantum encryption: X25519 + ML-KEM-768 (FIPS 203), plus HKDF-SHA256 and ChaCha20-Poly1305
- 4-hop onion routing with relay rewards and slashing for tampered packets
- Token-2022 stealth cheques on Solana devnet (send + claim txs are in the repo / playground)
- Zero runtime dependencies, 78/78 tests

Source: https://github.com/ekzege-tech/valknet

This is not audited and not mainnet. I am looking for critique of the hybrid KEM design, the stealth-cheque flow, and whether the relay incentive model is coherent. Happy to answer questions.
```

### 3.3 Reddit — `r/solana`, `r/cryptography`, `r/CryptoTechnology`

Submission URLs (all HTTP 200):

- https://www.reddit.com/r/solana/submit
- https://www.reddit.com/r/cryptography/submit
- https://www.reddit.com/r/CryptoTechnology/submit

Subreddit homes (HTTP 200): https://www.reddit.com/r/solana/ · https://www.reddit.com/r/cryptography/ · https://www.reddit.com/r/CryptoTechnology/

**Culture notes**

- `r/solana` — Solana builders and users. Showcase a working demo; do not lead with a token ticker or roadmap promises.
- `r/cryptography` — academic/engineering crypto. Talk primitives, threat model, and limitations. A token pitch will be removed.
- `r/CryptoTechnology` — applied crypto/blockchain engineering. Protocol and implementation, not price.

Post as a text post (or link + a substantial first comment). Stagger subreddits. Do not cross-post the identical wall of text in the same hour.

**`r/solana` title**

```
I built a browser playground for post-quantum onion messaging + Token-2022 stealth cheques on devnet
```

**`r/solana` body**

```
Sharing a working prototype, looking for technical feedback from Solana builders.

ValkNet is an open-source layer for anonymous messaging and stealth payments. The playground runs 100% in the browser:

https://valknet-playground.valknet.workers.dev/

What you can try today:
- Hybrid PQ encryption (X25519 + ML-KEM-768, FIPS 203) with HKDF-SHA256 and ChaCha20-Poly1305
- 4-hop onion routing (Odin → Heimdall → Loki → Freya), relay rewards and −10 VALK slashing for tampering
- Anonymous stealth cheques on Solana devnet (Token-2022)
- 78/78 tests, zero runtime dependencies

Repo: https://github.com/ekzege-tech/valknet
Devnet mint: 8LBPjSjXZ4MCRb8XsroUPsJV4r9BMcbwez9CU65ELgPq
Stealth send: https://explorer.solana.com/tx/attPpCgpEPRHFffq3vAisPnPybA2RXJVwd8JU9vXn1ogvZrnekaBSb49si8rP29VvVNCvwLpo7ZhE3z4wFyS8yn?cluster=devnet
Stealth claim: https://explorer.solana.com/tx/4CkKTvKU9b4UzTMeuyoSKbKKxdemWSH3DcFFVvWCKr1tQw1zt83sqw9zFMtz1G1wWiF2LMRyXXgVLGfuK1o6idsi?cluster=devnet

VALK is devnet-only. The implementation has not been externally audited. Next builds are a private messenger (no phone/email) and a non-custodial stealth wallet. Critique welcome — especially of the stealth-cheque flow and the relay incentive model.
```

**`r/cryptography` title**

```
Hybrid X25519 + ML-KEM-768 (FIPS 203) onion routing in a zero-dependency JS playground — design critique wanted
```

**`r/cryptography` body**

```
I am looking for cryptographic critique, not users.

I implemented a 4-hop onion path in the browser with hybrid post-quantum encapsulation: X25519 + ML-KEM-768 (FIPS 203), HKDF-SHA256, and ChaCha20-Poly1305. Packets are encoded as Elder Futhark / Futhorc runes (lossless camouflage, not a substitute for the crypto). There is also a Solana devnet stealth-cheque flow that carries claim data inside the onion packet.

Playground (runs locally in the browser): https://valknet-playground.valknet.workers.dev/
Source: https://github.com/ekzege-tech/valknet
78/78 tests, zero runtime dependencies.

Known limitations I want called out:
- The JS implementation has not had an external audit
- I do not claim constant-time behaviour in the browser
- Stealth payments are on Solana devnet only

I would especially like comments on the hybrid KEM composition, key schedule, and whether the stealth-address / cheque design has obvious linkage bugs. Thank you.
```

**`r/CryptoTechnology` title**

```
Open-source post-quantum onion messaging + Solana Token-2022 stealth cheques (browser playground, 78/78 tests)
```

**`r/CryptoTechnology` body** — use the `r/solana` body, but lead with the protocol (hybrid KEM, onion hops, stealth cheques) and mention Solana only as the settlement layer. Same links and the same audit/devnet caveats.

`r/privacy` (https://www.reddit.com/r/privacy/ , HTTP 200) is a weak fit for a project launch: self-promo rules are strict. Skip unless someone there asks for tools.

### 3.4 Bitcointalk

Verified boards (all HTTP 200):

| Board | URL | Use? |
|-------|-----|------|
| **Project Development** (best first post) | https://bitcointalk.org/index.php?board=12.0 | Yes — early-stage builders, feedback, collaborators |
| New topic in Project Development | https://bitcointalk.org/index.php?action=post;board=12.0 | Yes |
| Altcoin Discussion | https://bitcointalk.org/index.php?board=67.0 | Optional later, technical discussion only |
| Announcements (Altcoins) | https://bitcointalk.org/index.php?board=159.0 | **No** — this is ANN/ICO territory and will look like a shill while VALK is devnet-only |
| Tokens (Altcoins) | https://bitcointalk.org/index.php?board=240.0 | **No** for now |

- **Why it fits:** long-memory crypto builders and some angel lurkers. High scam density; a calm, sourced technical post stands out.
- **Audience:** mixed — developers first, investors second. Earn the second group by being precise, not loud.

**Subject**

```
[Project] ValkNet — post-quantum onion messaging + Solana stealth cheques (working browser demo, devnet)
```

**Body**

```
This is a development update, not a token announcement. VALK exists only on Solana devnet.

ValkNet is an open-source prototype for anonymous messaging and stealth payments. You can run it in the browser:

https://valknet-playground.valknet.workers.dev/
Source: https://github.com/ekzege-tech/valknet

Implemented:
- Hybrid post-quantum encryption: X25519 + ML-KEM-768 (FIPS 203), HKDF-SHA256, ChaCha20-Poly1305
- 4-hop onion routing (Odin → Heimdall → Loki → Freya) with relay rewards and −10 VALK slashing for tampering
- Anonymous Token-2022 stealth cheques on Solana devnet
- Zero runtime dependencies, 78/78 tests

Devnet mint: 8LBPjSjXZ4MCRb8XsroUPsJV4r9BMcbwez9CU65ELgPq
Stealth send: https://explorer.solana.com/tx/attPpCgpEPRHFffq3vAisPnPybA2RXJVwd8JU9vXn1ogvZrnekaBSb49si8rP29VvVNCvwLpo7ZhE3z4wFyS8yn?cluster=devnet
Stealth claim: https://explorer.solana.com/tx/4CkKTvKU9b4UzTMeuyoSKbKKxdemWSH3DcFFVvWCKr1tQw1zt83sqw9zFMtz1G1wWiF2LMRyXXgVLGfuK1o6idsi?cluster=devnet

Limitations: no external audit, no constant-time claim, no mainnet token. Roadmap is a private messenger (no phone/email) and a non-custodial stealth wallet.

I am here for technical feedback and serious collaborators, not for a presale discussion.
```

### 3.5 EthResearch — weak fit, usually skip

- **Home (HTTP 200):** https://ethresear.ch/
- **New topic (HTTP 200):** https://ethresear.ch/new-topic
- The old “Privacy” category now resolves to Cryptography: https://ethresear.ch/c/privacy/28 → https://ethresear.ch/c/cryptography/28 (HTTP 200)

This is an **Ethereum** research venue. A Solana product showcase will be off-topic. Only consider a narrowly scoped research note (hybrid PQ KEM composition or stealth-address design) with no launch pitch. Default: **do not post**.

### 3.6 Lobste.rs

- **Home (HTTP 200):** https://lobste.rs/
- **About (HTTP 200):** https://lobste.rs/about
- **New story:** https://lobste.rs/stories/new (HTTP 200, redirects to login)

Invite-only. Do not create an account to spam. If Nikolay already has an invite, submit the playground with tags such as `cryptography` and `distributed`, and write a short, factual comment (same tone as Show HN). Otherwise skip.

### 3.7 Dev.to — technical article

- **Home (HTTP 200):** https://dev.to/
- **Editor (HTTP 200):** https://dev.to/new
- **Why it fits:** long-lived SEO and developer discovery. Good companion to the HN/X launch.
- **Audience:** developers.

**Title**

```
ValkNet: a zero-dependency browser playground for hybrid post-quantum onion messaging on Solana
```

**Tags:** `cryptography`, `solana`, `webdev`, `security`

**Opening (then expand with architecture, threat model, and limitations)**

```
ValkNet is an open-source prototype for anonymous messaging and stealth payments. The whole demo runs in the browser — no install, no runtime dependencies, 78/78 tests.

Try it: https://valknet-playground.valknet.workers.dev/
Source: https://github.com/ekzege-tech/valknet

This post walks through the hybrid post-quantum construction (X25519 + ML-KEM-768 / FIPS 203, HKDF-SHA256, ChaCha20-Poly1305), the 4-hop onion path, and how stealth cheques settle on Solana devnet. It is not audited and not mainnet. I will be explicit about those limits.
```

---

## 4. Russian-language crypto and tech venues

### 4.1 Bits.media forum

- **Home (HTTP 200):** https://forum.bits.media/
- **Best section — Разработка (HTTP 200):** https://forum.bits.media/index.php?/forum/55-%D1%80%D0%B0%D0%B7%D1%80%D0%B0%D0%B1%D0%BE%D1%82%D0%BA%D0%B0/
- **Optional second angle — Безопасность (HTTP 200):** https://forum.bits.media/index.php?/forum/39-%D0%B1%D0%B5%D0%B7%D0%BE%D0%BF%D0%B0%D1%81%D0%BD%D0%BE%D1%81%D1%82%D1%8C/ (only if framed as a crypto/privacy implementation review, not a launch ad)
- **Avoid as the first post:** «Форки биткоина, альткоины» and «DeFi, токены» — those read as a coin listing.

- **Why it fits:** the main serious Russian crypto-technical forum. Investors and builders both read «Разработка», but they reward substance.
- **Audience:** RU crypto engineers first, investors second.

**Title**

```
ValkNet: постквантовое луковое шифрование (X25519 + ML-KEM-768) и стелс-чеки Token-2022 в браузере (Solana devnet)
```

**Body**

```
Это не анонс токена и не пресейл. VALK сейчас существует только в Solana devnet.

Собрал открытый прототип приватных сообщений и стелс-платежей. Плейграунд целиком работает в браузере:

https://valknet-playground.valknet.workers.dev/
Репозиторий: https://github.com/ekzege-tech/valknet

Что уже можно потрогать:
- гибридное постквантовое шифрование X25519 + ML-KEM-768 (FIPS 203), HKDF-SHA256, ChaCha20-Poly1305
- 4-hop луковая маршрутизация Odin → Heimdall → Loki → Freya, награды релеерам и слэшинг −10 VALK за подмену пакета
- анонимные стелс-чеки Token-2022 в Solana devnet
- ноль runtime-зависимостей, 78/78 тестов

Mint (devnet): 8LBPjSjXZ4MCRb8XsroUPsJV4r9BMcbwez9CU65ELgPq
Send: https://explorer.solana.com/tx/attPpCgpEPRHFffq3vAisPnPybA2RXJVwd8JU9vXn1ogvZrnekaBSb49si8rP29VvVNCvwLpo7ZhE3z4wFyS8yn?cluster=devnet
Claim: https://explorer.solana.com/tx/4CkKTvKU9b4UzTMeuyoSKbKKxdemWSH3DcFFVvWCKr1tQw1zt83sqw9zFMtz1G1wWiF2LMRyXXgVLGfuK1o6idsi?cluster=devnet

Ограничения, о которых честно: внешнего аудита криптографии ещё не было, constant-time в JS я не заявляю, сети mainnet нет. Дальше по плану — приватный мессенджер (без телефона и почты) и некастодиальный стелс-кошелёк с руническими чеками в чате.

Буду рад технической критике гибридного KEM, стелс-схемы и модели стимулов релееров.
```

### 4.2 Habr — technical deep-dive (sandbox first)

- **Sandbox intro (HTTP 200):** https://habr.com/ru/sandbox/start/
- **Write a publication / editor (HTTP 200):** https://habr.com/ru/sandbox/new/
- **Help: publications (HTTP 200):** https://habr.com/ru/docs/help/publications/
- **Help: sandbox (HTTP 200):** https://habr.com/ru/docs/help/sandbox/

**Critical rule:** Habr’s 2026 rules reject texts written or edited with generative AI, even if the ideas are the author’s. **Do not paste this draft as-is.** Use it as a fact sheet and rewrite the article in Nikolay’s own words in the editor. First posts go to the Sandbox.

- **Why it fits:** the strongest RU technical audience for an ML-KEM-768 + Solana stealth-cheque write-up. Good for long-term search and credibility.
- **Audience:** engineers, security readers, some crypto-native investors.
- **Hubs to consider:** Информационная безопасность, Криптография, Блокчейн, JavaScript / Web.

**Suggested title (rewrite it)**

```
Как я собрал в браузере луковую сеть с гибридом X25519 + ML-KEM-768 и стелс-чеками в Solana
```

**Outline to write from (facts only)**

1. Problem: encrypted messengers hide content, not metadata; public-chain payments leak the sender–receiver link.
2. What ships today: browser playground, zero runtime deps, 78/78 tests, auto-translate.
3. Hybrid PQ construction: X25519 + ML-KEM-768 (FIPS 203), HKDF-SHA256, ChaCha20-Poly1305 — and what is *not* claimed (no audit, no constant-time).
4. 4-hop path Odin → Heimdall → Loki → Freya, relay rewards, −10 VALK slash.
5. Stealth cheques on Token-2022 (devnet mint + the two explorer proofs).
6. Runic encoding as camouflage, not cryptography.
7. Roadmap: private messenger, non-custodial stealth wallet, relays, mainnet.
8. Links: playground, GitHub, proposal.

### 4.3 VC.ru — Tribuna / builder showcase

- **Tribuna (HTTP 200):** https://vc.ru/tribuna
- **New post (HTTP 200):** https://vc.ru/new
- **Editor:** https://vc.ru/editor (HTTP 200; redirects to login, then the editor)

- **Why it fits:** RU startup / indie-builder audience. Case-study tone (“what I shipped, what works, what is not ready”), not a token pitch.
- **Audience:** founders, operators, some angels. Weaker for protocol critique than Habr.

**Title**

```
Собрал в браузере постквантовый мессенджер и стелс-платежи на Solana. Что уже работает, а что ещё нет
```

**Lead + body**

```
Я собрал открытый прототип ValkNet: анонимные сообщения и скрытые платежи, которые можно потрогать в браузере без установки.

Плейграунд: https://valknet-playground.valknet.workers.dev/
Код: https://github.com/ekzege-tech/valknet

Что уже есть, а не «скоро»:
- гибридное постквантовое шифрование X25519 + ML-KEM-768 (FIPS 203)
- 4-hop луковая маршрутизация с наградами релеерам и штрафом за подмену пакета
- стелс-чеки Token-2022 в Solana devnet — send и claim уже есть в explorer
- 78/78 тестов и ноль runtime-зависимостей

Чего нет, и это важно сказать сразу: внешнего аудита, mainnet-токена и готового мобильного приложения. VALK живёт только в devnet. Дальше делаю приватный мессенджер без телефона и почты и некастодиальный стелс-кошелёк, в котором платёжный чек отправляется из чата.

Если вы собираете инфраструктуру или кошельки на Solana — буду рад разбору и вопросам по модели, а не по «когда листинг».
```

---

## 5. Web3 / Solana ecosystem and investor directories

Only platforms with a **reachable, real submission path** are listed as “submit now.” Others are flagged so time is not wasted on dead or unconfirmed forms.

### 5.1 Superteam

- **Home (HTTP 200):** https://superteam.fun/
- **Earn (HTTP 200):** https://superteam.fun/earn
- **Grants index (HTTP 200):** https://superteam.fun/earn/grants

- **Why it fits:** the talent and grant layer of Solana; program scouts and builders actually look here.
- **Reality check (from `/workspace/valknet/GRANTS_AND_SUBMISSIONS.md`, still accurate on 4 Dec 2026):** regional “Solana Foundation XX Grants” are country-locked (none for Russia). Several Instagrant-style listings have been paused. There is **no verified general “add your project to a Superteam directory” form**. The actionable move is: create/update an Earn profile, then apply only to a listing that is actually open and eligible. Do not invent a directory submission.

**Profile / listing blurb (≤ a short paragraph)**

```
ValkNet is an open-source, browser-native prototype for post-quantum anonymous messaging and stealth payments on Solana: X25519 + ML-KEM-768, 4-hop onion routing, and Token-2022 stealth cheques on devnet. 78/78 tests, zero runtime dependencies. Live playground: https://valknet-playground.valknet.workers.dev/ — repo: https://github.com/ekzege-tech/valknet
```

### 5.2 Official Solana ecosystem pages — not a confirmed open form

`https://solana.com/ecosystem` and `https://solana.com/ecosystem/submit-project` returned **HTTP 429** from this environment (rate limit, not a proven 404). A fetch of `/ecosystem/submit-project` rendered a general ecosystem resource hub (network, events, categories), not a clear public “submit your project” form. The old `solana-labs/ecosystem` GitHub repo is deprecated. **Do not treat this as a guaranteed listing form** until Nikolay opens the page in a browser and sees an actual form.

### 5.3 Alchemy Dapp Store — open submit form (use this)

- **Catalog (HTTP 200):** https://www.alchemy.com/dapps
- **Submit (HTTP 200):** https://www.alchemy.com/dapps/submit
- **Why it fits:** developer/dapp discovery; reviewers look for a live URL and a clear category.
- **Audience:** builders and some ecosystem scouts.

Form notes from the live page: summary **50–100 characters**; longer description **50–100 words**; logo **400×400 PNG**.

**Summary (85 characters)**

```
Post-quantum anonymous messaging and stealth payments on Solana, live in the browser.
```

**Description (~90 words)**

```
ValkNet is an open-source playground for anonymous messaging and stealth payments on Solana. It runs entirely in the browser, with zero runtime dependencies and 78/78 tests passing. Messages use hybrid post-quantum encryption (X25519 + ML-KEM-768, FIPS 203) with HKDF-SHA256 and ChaCha20-Poly1305, then travel a 4-hop onion path. Users can also issue anonymous Token-2022 stealth cheques on Solana devnet. The cryptography has not been externally audited, and the token is devnet-only. Next: a private messenger and a non-custodial stealth wallet. Playground: https://valknet-playground.valknet.workers.dev/ Repo: https://github.com/ekzege-tech/valknet
```

Suggested categories/chains if the form asks: messaging / privacy / payments; chain = Solana. Website = the playground. Attach the official banner (export a 400×400 crop from the Valknut if a square logo is required).

### 5.4 DappRadar — submit via Developer Dashboard, not a public /submit-dapp URL

- **Home (HTTP 200):** https://dappradar.com/
- **Official how-to (HTTP 200, updated 8 Apr 2026):** https://dappradar.com/blog/how-to-list-your-dapps-on-dappradar-for-free

The old paths `https://dappradar.com/submit-dapp` (HTTP 404) and unauthenticated `https://dappradar.com/developers` / `https://dappradar.com/dashboard/submit-dapp` currently redirect to the homepage. The documented flow is: open the how-to → create a Developer Dashboard account → “Submit project.” Because VALK and the programs are **devnet**, say the dapp is a prototype / not fully released if the form asks, and provide the playground + mint + explorer proofs. Do not claim mainnet contracts.

**Short description to paste after login**

```
Browser-native post-quantum messaging and Solana stealth payments: X25519 + ML-KEM-768, 4-hop onion routing, Token-2022 stealth cheques on devnet. Open source, 78/78 tests, zero runtime deps. https://valknet-playground.valknet.workers.dev/
```

### 5.5 Product Hunt

- **New post:** https://www.producthunt.com/posts/new (official composer; unauthenticated traffic is sent to login. This environment sometimes receives HTTP 403 from bot protection; the path is the standard PH create-post URL and previously resolved to `https://www.producthunt.com/login?origin=%2Fposts%2Fnew` with HTTP 200.)
- **Why it fits:** product-aware early adopters and some angels. Launch mid-week, around 00:01 Pacific, with a real demo, not a token story.
- **Audience:** makers, general tech, a few crypto investors.

**Name:** ValkNet  
**Tagline (51 / 60 characters):**

```
Post-quantum anonymous messaging & stealth payments
```

**Short description**

```
ValkNet is a browser playground for anonymous, post-quantum messaging and stealth payments on Solana. It uses X25519 + ML-KEM-768, 4-hop onion routing, and Token-2022 stealth cheques on devnet. Open source, 78/78 tests, zero runtime dependencies. Not audited, not mainnet. Try it at https://valknet-playground.valknet.workers.dev/
```

**First comment** — same spirit as the Show HN comment: what works, what does not, links to repo and explorer txs. Attach the official banner and demo video.

### 5.6 Indie Hackers

- **Home (HTTP 200):** https://www.indiehackers.com/
- **New community post:** https://www.indiehackers.com/new-post (HTTP 200, redirects to sign-in)
- **New product page:** https://www.indiehackers.com/products/new (HTTP 200, redirects to sign-in)

- **Why it fits:** indie builders and a few angels. Build-in-public tone, no crypto-Twitter hype.
- **Audience:** makers.

**Product one-liner**

```
Post-quantum anonymous messaging and stealth payments you can try in the browser.
```

**Community post**

```
I shipped a browser playground for a problem I care about: private messages and private payments that a stranger can actually try in 30 seconds.

ValkNet: https://valknet-playground.valknet.workers.dev/
Code: https://github.com/ekzege-tech/valknet

It uses hybrid post-quantum encryption (X25519 + ML-KEM-768), 4-hop onion routing, and Solana Token-2022 stealth cheques on devnet. 78/78 tests, zero runtime dependencies. It is not audited and not on mainnet.

I am building a private messenger (no phone/email) and a non-custodial stealth wallet next. If you have shipped a privacy or wallet product, I would love critique of the onboarding and the honesty of the limitations.
```

### 5.7 RootData — open, documented investor-directory form

- **Home (HTTP 200):** https://www.rootdata.com/
- **Create project (HTTP 200; requires login):** https://www.rootdata.com/projects/submit?ft=create
- **How to submit (HTTP 200, 10 Nov 2026):** https://www.rootdata.com/blog/article/project-entry
- **Docs: Get Listed (HTTP 200):** https://docs.rootdata.com/feedback/get-listed

- **Why it fits:** this is the directory actual funds, exchanges, and research desks scrape. Worth doing once, with conservative facts only (no fake funding round, no mainnet market cap).
- **Audience:** investors, exchanges, data platforms.

**Description to paste**

```
ValkNet is an open-source privacy protocol for anonymous messaging and stealth payments on Solana. The live browser playground implements hybrid post-quantum encryption (X25519 + ML-KEM-768, FIPS 203), 4-hop onion routing, and Token-2022 stealth cheques on Solana devnet. 78/78 tests, zero runtime dependencies. The implementation is not externally audited; the VALK token is devnet-only and has no mainnet market cap. Official site: https://valknet-playground.valknet.workers.dev/ Source: https://github.com/ekzege-tech/valknet
```

Mark **TGE / mainnet token: no**. Category suggestions: Privacy / Infrastructure / Solana. Website = playground. Logo = official Valknut banner (square crop).

### 5.8 CryptoRank — site is live, no verified open submit form

The CryptoRank homepage is a live market-data site (confirmed by a browser-class fetch on 4 Dec 2026). Direct curl from this environment received **HTTP 403**, and no official public “submit/list your project” URL could be verified. **Do not submit through a guessed path.** Prefer RootData, which has a documented create form. If Nikolay later finds a List/Submit control while signed in, use the same conservative description as RootData.

### 5.9 DevHunt (bonus, verified)

- **Home (HTTP 200):** https://devhunt.org/
- **Submit (HTTP 200):** https://devhunt.org/submit → https://devhunt.org/account/tools/new

A smaller Product Hunt-style directory for developer tools. Same one-liner as Indie Hackers; link the playground and repo.

---

## 6. Telegram — short authentic posts, no blast

Do **not** scrape or spam random “crypto investor” chats. Post only in groups Nikolay already belongs to, or in a clearly on-topic Solana / cryptography / web3-builders group, **one group at a time**, after reading the rules. Never send the same message to many groups in one sitting.

### English

```
Hey — I just open-sourced ValkNet, a browser playground for post-quantum anonymous messaging and stealth payments on Solana.

You can try it without installing anything: https://valknet-playground.valknet.workers.dev/

It uses X25519 + ML-KEM-768, 4-hop onion routing, and Token-2022 stealth cheques on devnet (78/78 tests, no runtime deps). Not audited, not mainnet. Repo: https://github.com/ekzege-tech/valknet

Happy to answer technical questions or take critique. Not a token sale.
```

### Russian

```
Привет. Выложил открытый плейграунд ValkNet — постквантовые анонимные сообщения и стелс-платежи на Solana, всё крутится в браузере:

https://valknet-playground.valknet.workers.dev/

Внутри X25519 + ML-KEM-768, 4-hop луковая маршрутизация и стелс-чеки Token-2022 в devnet. 78/78 тестов, без runtime-зависимостей. Аудита и mainnet пока нет. Код: https://github.com/ekzege-tech/valknet

Это не пресейл. Если интересна криптография или Solana-инфра — буду рад вопросам и критике.
```

---

## 7. Next grant / accelerator targets

Source: `/workspace/valknet/GRANTS_AND_SUBMISSIONS.md` (research dated 3 Dec 2026), URLs re-checked 4 Dec 2026. Applicant profile in that file: individual developer, resident in Russia. Colosseum and Superteam regional Foundation grants remain the wrong door (geography or theme). Details and legal flags stay in that file; this is only the short actionable list.

If the Solana Foundation HubSpot form was already sent, **do not submit it twice**. Confirm first, then move to #2.

### 1) Solana Foundation Grants — still the best formal fit

- Program page (HTTP 200): https://solana.org/grants-funding
- Application form (HTTP 200): https://share.hsforms.com/1GE1hYdApQGaDiCgaiWMXHA5lohw
- Rolling. Review ~1 week, decision ~3 weeks. No published Russia ban in public terms; KYC / sanctions review can still block payout. Use the already written proposal: https://github.com/ekzege-tech/valknet/blob/main/SOLANA_FOUNDATION_DEVELOPER_TOOLING_PROPOSAL.md
- Ask range discussed in the grants kit: $5k–15k, milestone-based, public-good framing. Do not claim an official average as a promise.

### 2) Giveth — low-effort public-good page

- Create project (HTTP 200): https://www.giveth.io/create/project  (https://giveth.io/create redirects here)
- Verification docs (HTTP 200): https://docs.giveth.io/projectverification
- Rolling donations / occasional QF, not a fixed cheque. Wallet sign-in; confirm Solana support on the form before spending time on verification. Frame as an open-source public good, not a token sale.

### 3) NLnet “Restack” — real money, long odds, hard deadline

- Program (HTTP 200): https://nlnet.nl/restack/
- Eligibility (HTTP 200): https://nlnet.nl/restack/eligibility/
- Propose form (HTTP 200): https://nlnet.nl/propose/
- First-grant range in the grants kit: €5,000–€50,000. **Deadline: 3 January 2027, 12:00 CET.**
- Requires a strong European dimension (≥60% of funds to Horizon-Europe-eligible countries). Russia is not eligible, so this is a long shot. NLnet also requires honest AI-authorship disclosure; that likely hurts the odds. EUR bank payout from Russia is hard. Only apply if Nikolay accepts those constraints.

Ready English blurbs for these forms already live in `GRANTS_AND_SUBMISSIONS.md` section D. Update any stale test counts there to **78/78** and include the two explorer links before sending.

---

## 8. What not to do

- Do not promise VALK yield, a listing, a TGE, or “unbreakable” / “military-grade audited” crypto.
- Do not post in Bitcointalk Altcoin Announcements, random Telegram investor chats, or EthResearch as a product launch.
- Do not paste the Habr draft through an AI writer into the Sandbox.
- Do not submit guessed CryptoRank or Solana ecosystem URLs until a real form is visible in the browser.
- Do not blast the same text to every subreddit and group in one hour.

---

## 9. URL verification log (4 Dec 2026, this environment)

| URL | Result | Notes |
|-----|--------|-------|
| https://forum.solana.com/ | 200 | |
| https://forum.solana.com/c/research/9 | 200 | |
| https://forum.solana.com/new-topic?category=research | 200 | |
| https://news.ycombinator.com/submit | GET 200 | HEAD 405 is normal |
| https://news.ycombinator.com/showhn.html | GET 200 | |
| https://www.reddit.com/r/solana/submit | 200 | |
| https://www.reddit.com/r/cryptography/submit | 200 | |
| https://www.reddit.com/r/CryptoTechnology/submit | 200 | |
| https://bitcointalk.org/index.php?board=12.0 | 200 | Project Development |
| https://bitcointalk.org/index.php?action=post;board=12.0 | 200 | |
| https://bitcointalk.org/index.php?board=67.0 | 200 | Altcoin Discussion |
| https://ethresear.ch/ | 200 | Weak fit — usually skip |
| https://lobste.rs/ | 200 | Invite-only |
| https://dev.to/new | 200 | |
| https://forum.bits.media/ | 200 | |
| https://forum.bits.media/index.php?/forum/55-разработка/ | 200 | |
| https://habr.com/ru/sandbox/start/ | 200 | |
| https://habr.com/ru/sandbox/new/ | 200 | |
| https://vc.ru/tribuna | 200 | |
| https://vc.ru/new | 200 | |
| https://superteam.fun/earn | 200 | |
| https://www.alchemy.com/dapps/submit | 200 | |
| https://dappradar.com/blog/how-to-list-your-dapps-on-dappradar-for-free | 200 | Use this, not /submit-dapp (404) |
| https://www.producthunt.com/posts/new | login wall | Official composer; bot 403 possible |
| https://www.indiehackers.com/new-post | 200 | Redirects to sign-in |
| https://www.indiehackers.com/products/new | 200 | Redirects to sign-in |
| https://www.rootdata.com/projects/submit?ft=create | 200 | Redirects to login, then form |
| https://devhunt.org/submit | 200 | → /account/tools/new |
| https://solana.org/grants-funding | 200 | |
| https://share.hsforms.com/1GE1hYdApQGaDiCgaiWMXHA5lohw | 200 | |
| https://www.giveth.io/create/project | 200 | |
| https://nlnet.nl/propose/ | 200 | |
| https://valknet-playground.valknet.workers.dev/ | 200 | |
| https://github.com/ekzege-tech/valknet | 200 | |
| Solana Explorer tx links | 429 here | Rate limit, not 404 |
| https://solana.com/ecosystem/submit-project | 429 here | Not confirmed as an open form |
| CryptoRank submit paths | 403 / unverified | Do not guess; use RootData |
| https://dappradar.com/submit-dapp | 404 | Do not use |
| https://sol.directory/ | 402 here | Not included |

---

*End of kit. No posts, forms, or messages were sent while this file was prepared.*
