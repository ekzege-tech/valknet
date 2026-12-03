# ValkNet — Solana Foundation Developer Tooling Grant Proposal

**Applicant:** Nikolay Ruban (individual / solo developer)  
**Project:** ValkNet  
**Category:** Developer Tooling  
**Amount requested:** $12,000 (milestone-based standard grant)  
**Country:** Russia  
**Email:** Ekzege@icloud.com  
**Website / source:** https://bitbucket.org/nikynik6/valknet  
**Live playground:** https://valknet-playground.valknet.workers.dev/  
**VALK Token-2022 (Solana devnet):** `8LBPjSjXZ4MCRb8XsroUPsJV4r9BMcbwez9CU65ELgPq`  
**Phantom / project wallet:** `Cb6Fj9CXnnLoXbkSwb35s7iweHM33n5KfXq1JxiD7dW8`

**Live proof (Solana devnet, both transactions finalized):**
- Stealth send: https://explorer.solana.com/tx/attPpCgpEPRHFffq3vAisPnPybA2RXJVwd8JU9vXn1ogvZrnekaBSb49si8rP29VvVNCvwLpo7ZhE3z4wFyS8yn?cluster=devnet
- Stealth claim: https://explorer.solana.com/tx/4CkKTvKU9b4UzTMeuyoSKbKKxdemWSH3DcFFVvWCKr1tQw1zt83sqw9zFMtz1G1wWiF2LMRyXXgVLGfuK1o6idsi?cluster=devnet

A 46-second English product demo (private messaging, onion slashing, and private VALK payments) is available and can be provided to reviewers on request.

---

## 1. Project / idea overview

ValkNet is an open-source developer toolkit for private communication and private payments on Solana.

Encrypted messengers hide message *content*, but they usually still leak that two parties are talking, and they give relays little reason to stay online. Public-chain payments leak the sender–receiver link in a block explorer. ValkNet combines three layers so developers can ship both private messaging and private value transfer in one inspectable stack:

1. **Runic onion messaging.** Each message is wrapped in four encryption hops (Odin → Heimdall → Loki → Freya) using X25519 key agreement, HKDF-SHA256, and ChaCha20-Poly1305 AEAD. The final packet is encoded in a lossless 32-rune Nordic alphabet. The runes are camouflage for the ciphertext, not a substitute for the cryptography. Packets are fixed-size (padding), so short and long messages are indistinguishable on the wire.
2. **Relay incentive and slashing.** Relays earn VALK, a Solana Token-2022 token, for forwarding honest packets (1 VALK per hop in the current model) and are slashed (−10 VALK) if they tamper. The mint `8LBPjSjXZ4MCRb8XsroUPsJV4r9BMcbwez9CU65ELgPq` is live on Solana devnet; mint authority is disabled.
3. **Anonymous stealth payments.** A sender derives a one-time Solana stealth address for the recipient and transfers funds to it. The payment cheque (ephemeral key, amount, memo such as an invoice id) travels *inside* the runic onion packet, so a chain observer does not see a public link between the recipient’s main wallet and the payment. The recipient opens the cheque and claims the funds. A live send and claim were confirmed finalized on devnet.

The core is written with **zero runtime dependencies** (Node.js built-ins and Web Crypto only) so it is small enough to audit. The public repository currently has **53/53 unit tests passing**, a standalone browser playground, and CLI helpers for stealth transfers.

I am applying because the prototype works, but it is not yet a public good that other Solana developers can run in production: onion routing still uses simulated/local nodes, relay accounting is off-chain, the token is devnet-only, and the code has not been independently audited. This grant would fund exactly those gaps — a written protocol spec, an on-chain stake-and-slash program, a real multi-machine testnet, and a permanent SDK, docs, and playground.

**Honest limitations today.** This is an educational prototype, not a production or audited privacy system. The current stealth-cheque design is a trust-based cheque: the sender who creates the one-time key can also sweep first. Full sender privacy on Solana still needs a relayer or pool, which is in the later roadmap. I will not market ValkNet as a way to evade law; it is a privacy-by-design public-good toolkit.

---

## 2. Funding amount

I am requesting **$12,000** as a milestone-based standard grant (not a convertible grant). The project is a public good with no commercial raise attached. The amount is sized to four verifiable engineering milestones over about 20 weeks, not to general runway. A lean $5,000 option (hardening + registry/staking only) and a $15,000 option (adding a third-party audit) are available if the Foundation prefers a different ticket size.

---

## 3. Milestone budget

Payments should be contingent on the deliverables below being published in the public repository and, where relevant, deployed to Solana devnet.

**Milestone 1 — Protocol hardening — $3,000 — 4 weeks**
- Written protocol specification for the onion packet format, rune encoding, stealth-cheque note, and threat model (what is hidden vs. what remains visible on-chain).
- Fuzz and property tests added to the existing 53-test suite; results published.
- Independent peer review of the onion + stealth design, with fixes published in the repo.

*Measurable result:* a public spec and a green, expanded test suite that a third-party reviewer can re-run.

**Milestone 2 — On-chain relay economy — $3,500 — 6 weeks**
- Anchor program on Solana devnet: relay registry, stake, reward, and slashing against Token-2022 VALK.
- Program tests, interface docs, and a devnet deployment address.

*Measurable result:* a verified devnet program and transactions showing a honest relay reward and a slashing event.

**Milestone 3 — Real network and SDK — $3,000 — 6 weeks**
- Real transport (WebSocket and/or QUIC) so relays run on separate machines, not in one process.
- Public testnet with at least 20 volunteer relays.
- TypeScript SDK and CLI so other developers can send runic messages and stealth cheques without forking the core.

*Measurable result:* public testnet endpoints, ≥20 registered relays, and an SDK that builds from the docs in one sitting.

**Milestone 4 — Pilot and public good packaging — $2,500 — 4 weeks**
- Permanent public playground and documentation site (replacing the current temporary playground host).
- Security policy, example integrations, and a mainnet-beta readiness report (explicitly stating remaining risks; no “production-ready” claim until an audit exists).

*Measurable result:* a stable public URL, docs, and a written readiness report.

**Total: $12,000 over ~20 weeks.**

---

## 4. Why this applicant

I am Nikolay Ruban, a solo developer. I designed and shipped ValkNet end to end: the cryptography core (X25519, HKDF-SHA256, ChaCha20-Poly1305), the fixed-size runic codec, 4-hop onion routing with a simulated relay ledger and slashing, the Solana Token-2022 VALK mint on devnet, stealth-cheque derivation and claim flow, a zero-server playground, and the 53-test suite.

I also recently built and submitted Chalkwall, an on-chain project for the Gnome Tavern hackathon on Gno.land, so I am used to shipping a complete, reviewable artifact under a deadline rather than a slide deck. ValkNet is the project I want to take from a working prototype to a public Solana developer tool.

My edge is not a large team or prior Foundation grant. It is a small, inspectable codebase with live devnet evidence and a 20-week plan whose milestones can be checked in a block explorer and a public git history. I will remain the sole implementer for this grant, which keeps communication and delivery ownership clear.

---

## 5. Competitive advantages and competitors

ValkNet sits at the intersection of private messaging, anonymity networks, and private payments on Solana. The closest reference points are:

- **Content-private messengers** such as Signal, Session, and SimpleX, which hide message bodies well but are not Solana-native payment rails and typically do not give relays an on-chain stake-and-slash incentive.
- **Anonymity networks** such as Tor, I2P, and Nym, which provide strong routing privacy. They are general-purpose overlay networks; they are not a Solana Token-2022 toolkit, and volunteer relay incentives are a long-standing weakness that ValkNet tries to address with VALK rewards and slashing.
- **Solana privacy and payments work** such as confidential transfers, ZK/shielded pools, and stealth-address or mixer-style designs. These improve payment privacy on-chain, but they do not carry the payment memo through a 4-hop onion message, and they are usually separate from a messaging stack.

ValkNet’s differentiators are practical rather than academic: one open, zero-dependency core that a developer can read in an afternoon; Nordic-rune camouflage and fixed-size packets on top of standard AEAD (not instead of it); a relay economy denominated in a live Token-2022 mint; and stealth cheques whose notification travels inside the onion packet. Competitors are generally stronger in production hardening and formal audit. I am not claiming that ValkNet is stronger than Tor or a production ZK pool today. I am claiming it is a missing *developer-facing combination* on Solana, with a working devnet prototype and a grant plan that closes the production gaps instead of papering over them.

---

## 6. Public-good statement

ValkNet is intended as a public good for the Solana developer community, not as a closed commercial product. The source is already public. The protocol specification, Anchor program, SDK, tests, and playground funded by this grant will stay open so anyone can run a relay, integrate stealth cheques, or fork the design.

It qualifies as a public good in the Foundation’s sense: it is in active development, it is open source, and it has a free community offering (the playground, the SDK, and the spec). Success is measured by public artifacts other people can use — published review notes, a runnable testnet, third-party integrations, and documented limitations — not by a token listing or a private customer pipeline.

If funded, I will keep the work inspectable at each milestone (repo commits, devnet program ids, and explorer links) so the Foundation and other builders can learn from both the design and the mistakes.

