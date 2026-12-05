# ValkNet — Reddit posts (prepare only)

**Prepared:** 5 December 2026, Asia/Vladivostok (UTC+10).  
**Status:** drafts only. **Nothing was submitted.**  
**Rules checked this turn** via `https://www.reddit.com/r/<sub>/about/rules.json` and, for r/solana, the official welcome thread (the rules.json array was empty).

Post these as **separate text posts**, not the same wall of text in the same hour. If you post r/crypto today, wait at least several hours (better: the next day) before any Solana venue.

---

## Which subreddit is the second post, and which to skip

The brief asked for r/solana plus one of r/privacy, r/crypto, or r/cryptography, whichever currently allows self-promotion of open-source tools.

| Subreddit | Verdict (5 Dec 2026) |
|---|---|
| **r/privacy** | **Do not post.** Rule R3: no self-promotion or other promotional content, including websites. “Violating this rule can result in an immediate ban without warning.” |
| **r/cryptography** | **Do not post as a project/launch piece.** “No Self-promotion” (no advertising personal websites, especially the front page). “Absolutely no AI-generated articles or self posts.” Cryptocurrency posts without a discussion of the underlying cryptography are also disallowed. |
| **r/crypto** | **Use this as the second post.** This is the cryptography sub (not a coin-trading sub). There is no blanket ban on linking your own source, but the post must be a high-quality technical write-up (threat model, algorithms, limitations, original source). All LLM use must be disclosed, with the prompt. Lead with the crypto, not the app or the token. |
| **r/solana** | Official welcome thread (https://www.reddit.com/r/solana/comments/1jmghap/welcome_to_rsolana_read_this_to_get_started/): promotional content includes websites and dApps. Quote: “If you built something on Solana, that's so great, but please keep the promotional part outside this subreddit.” In August 2026 a free open-source explorer was still removed as promotional (https://www.reddit.com/r/solana/comments/1w0q7fd/post_removed_as_promotionnal/). **Do not submit the top-level post below until moderators say yes.** Send the modmail first. Safer fallback: a short comment in the weekly discussion, plus links in your Reddit profile. |

Optional later venue, not one of the two required posts: **r/CryptoTechnology** allows announcements of crypto *tech* innovations if the post starts a real discussion, stands on its own text, does not exist to promote a coin, and discloses AI (R2, R5, R7, R8). Still not a launch-day blast.

---

## Post 1 — r/solana (only after modmail approval)

**Subreddit:** r/solana  
**Submit:** https://www.reddit.com/r/solana/submit  
**Modmail (send this first):** https://www.reddit.com/message/compose/?to=/r/solana

### Rule notes

- Welcome-thread rule against spam/promotional content explicitly lists websites and dApps.
- Mods have removed even free open-source tools as promotional (Aug 2026).
- Also disallowed: Telegram/Discord shilling, token sales, IDOs, referrals, meme coins, fee-SOL begging, duplicates.
- Do not lead with the VALK ticker or a faucet (“grab 100 test VALK”).
- If mods refuse a standalone post, use the weekly discussion thread instead and put the links on your profile.

### Suggested modmail

```
Hi mods — I'm the author of an open-source, unaudited Solana devnet prototype for post-quantum messaging and Token-2022 one-time (stealth) transfers. I'd like to post a technical write-up with the repo, a browser playground, and explorer proofs, clearly labelled devnet / not audited / not a token sale. May I submit that as a text post, or would you prefer the weekly discussion only?

Draft title: "I built a browser playground for post-quantum onion messaging + Token-2022 stealth addresses on devnet — looking for technical feedback"
```

### Title

```
I built a browser playground for post-quantum onion messaging + Token-2022 stealth addresses on devnet — looking for technical feedback
```

### Body

```
Sharing a working devnet prototype and looking for technical feedback from Solana builders. This is not a token sale and not mainnet.

ValkNet is an open-source layer for encrypted messaging and one-time (stealth) transfers. The playground runs entirely in the browser:

https://valknet-playground.valknet.workers.dev/

There is also an early PWA:

https://valknet-app.valknet.workers.dev/

What you can inspect today:

- Hybrid post-quantum key exchange: X25519 + ML-KEM-768 (FIPS 203), then HKDF-SHA256 and ChaCha20-Poly1305. Same combinator idea as TLS X25519MLKEM768. The JS ML-KEM-768 implementation is checked byte-for-byte against OpenSSL.
- 4-hop onion path with fixed packet size. Tampering with any layer byte, including the ML-KEM ciphertext, fails AEAD.
- Stealth / one-time Token-2022 transfers: the sender derives a fresh Solana address from a hybrid encapsulation to the recipient's scan key, funds it, and sends a cheque through the onion path. Only the recipient can re-derive the one-time Ed25519 key.

Honest limitations, because this is easy to oversell:

- The Solana transfer itself is public. Sender, amount, mint and the one-time address are visible on the explorer. This is not a shielded pool and not confidential transfers. It hides the link between the one-time address and the recipient's main wallet, not the amount.
- The sender also knows the one-time key (they compute the same DH) and could sweep first. Fine for a trusted payment; not fine for an untrusted one without escrow or a pool.
- Claiming to a main wallet, or paying the claim fee from that wallet, re-links the addresses. The sender should leave a little SOL for gas on the stealth address.
- Solana L1 signatures remain Ed25519. The PQ hybrid covers ValkNet's key exchange, not the on-chain signature.
- Not externally audited. Browser JS is not claimed to be constant-time. VALK is a devnet-only Token-2022 mint.

Repo: https://github.com/ekzege-tech/valknet
Devnet mint: 8LBPjSjXZ4MCRb8XsroUPsJV4r9BMcbwez9CU65ELgPq
Example stealth send: https://explorer.solana.com/tx/attPpCgpEPRHFffq3vAisPnPybA2RXJVwd8JU9vXn1ogvZrnekaBSb49si8rP29VvVNCvwLpo7ZhE3z4wFyS8yn?cluster=devnet
Example stealth claim: https://explorer.solana.com/tx/4CkKTvKU9b4UzTMeuyoSKbKKxdemWSH3DcFFVvWCKr1tQw1zt83sqw9zFMtz1G1wWiF2LMRyXXgVLGfuK1o6idsi?cluster=devnet

I would especially like critique of the stealth-cheque flow, the fee-payer linkage, and the hybrid KEM combinator. Thank you.
```

### Safer fallback — weekly discussion comment

```
Open-source devnet prototype, not a sale: hybrid X25519+ML-KEM-768 messaging and Token-2022 one-time addresses. The on-chain transfer is still public (amount/sender visible); what it hides is the recipient link. Unaudited. Playground: https://valknet-playground.valknet.workers.dev/  Repo: https://github.com/ekzege-tech/valknet
```

---

## Post 2 — r/crypto (cryptography, not currency)

**Subreddit:** r/crypto  
**Submit:** https://www.reddit.com/r/crypto/submit

### Rule notes (from rules.json, fetched 5 Dec 2026)

- Stay on cryptography, not currency news. A token pitch will be removed. The Solana settlement layer can be mentioned only as the place the one-time Ed25519 key is used.
- High quality and accuracy: include the threat model, a precise description, source, and limitations. No snake oil.
- If you ask for a review, publish the full algorithm (the repo already does).
- Link to original sources, not a marketing page alone. Prefer the repo + a technical explanation that stands on its own.
- **All use of AI / LLM must be disclosed, including the prompt.** No model is exempt. If you rewrite the body fully in your own words, say so. If you use this draft as a base, include the disclosure block at the bottom.
- Do not flood the sub with duplicates.

### Title

```
Hybrid X25519 + ML-KEM-768 (FIPS 203) onion messaging and stealth-address derivation — design critique wanted
```

### Body

```
I am looking for cryptographic critique of a construction, not for users or investors.

I implemented a 4-hop onion path and a stealth-address payment cheque in the browser with hybrid post-quantum encapsulation: X25519 + ML-KEM-768 (NIST FIPS 203), HKDF-SHA256, and ChaCha20-Poly1305. The combinator binds the shared secret to both recipient public keys, the ML-KEM ciphertext and the ephemeral X25519 public key, similar in spirit to TLS X25519MLKEM768 / X-Wing-style hybrids.

Threat model I am trying to cover:

- A network observer who records packets today and later gets a CRQC should not recover message plaintext or the one-time payment key (harvest-now, decrypt-later). Breaking either X25519 or ML-KEM-768 alone should not be enough.
- Intermediate relays should see neither the plaintext nor the sender (sealed sender, fixed packet size).
- A later break of Ed25519 should not automatically sweep a reused recipient wallet, because each payment lands on a freshly derived Solana address.

Threat model I am explicitly not covering, and want called out if I understated it:

- Sender authentication in the packet is still a static X25519 DH. Confidentiality is hybrid; impersonation in real time still depends on classical DH until I replace that too.
- The on-chain transfer is public: sender, amount, mint and the one-time address are visible. This is not a shielded pool and not confidential transfers. It only hides the link from that one-time address to the recipient's published meta-address, and only until a claim or fee-payer transaction re-links them.
- The sender also derives the one-time Ed25519 key (same encapsulation), so they can sweep first. I do not claim a "recipient-only" key in this version.
- A 4-hop demo network does not hide metadata the way a large mixnet would.
- The JS implementation is not claimed to be constant-time and has not had an external audit. Solana L1 signatures remain Ed25519.

The playground runs locally in the browser (pure-JS ML-KEM-768, checked byte-for-byte against OpenSSL on KeyGen, Encaps/Decaps and implicit rejection):

https://valknet-playground.valknet.workers.dev/

Source (combinator, packet formats, stealth derivation): https://github.com/ekzege-tech/valknet
Write-up: https://github.com/ekzege-tech/valknet/blob/main/POST_QUANTUM.md
Stealth model and limitations: https://github.com/ekzege-tech/valknet/blob/main/STEALTH.md

I would especially like comments on the hybrid KEM combinator and key schedule, on whether the stealth-address derivation has obvious linkage bugs, and on the decision to keep sender auth classical. Thank you.

---

Disclosure (required by r/crypto): this post was drafted with assistance from an AI writing tool from a fact sheet I provided (protocol: X25519 + ML-KEM-768, HKDF-SHA256, ChaCha20-Poly1305, Token-2022 one-time addresses on Solana devnet, plus the limitations above). I reviewed the technical claims against the source. If the mods prefer a fully hand-written version, I can rewrite and resubmit.
```

If you rewrite the body yourself before posting, replace the disclosure with one line: “Written by me; an earlier outline existed, but this text is my own.” Do not hide the tool use if any of the posted sentences still come from the draft.

---

## What not to do

- Do not post to r/privacy or r/cryptography with these texts.
- Do not call VALK an investment, mention yield, or imply a mainnet launch date.
- Do not cross-post the identical body to several subs in one sitting.
