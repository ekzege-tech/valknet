# VALK Utility & Tokenomics

**Version 0.1 · 5 December 2026 · Draft for public discussion**
Companion to the [ValkNet Whitepaper](WHITEPAPER.md). Canonical English version; it supersedes the older Russian draft in [`token/TOKENOMICS.md`](token/TOKENOMICS.md) wherever they differ.

> **Read this first.** VALK is a *utility* token for paying for and securing a private relay network. It is not an investment, it carries no right to profit, revenue, dividends or governance over a company, and nothing here is a promise of price, yield, liquidity, or exchange listing. Today VALK exists only as a **worthless test token on Solana devnet**. Mainnet launch is conditional on the gates in §7 and may never happen. This is not legal or financial advice.

## 1. Status at a glance — what exists and what does not

| Capability | Status | Where |
|---|---|---|
| Fixed-supply Token-2022 mint on devnet (100,000,000 VALK, 9 decimals, mint authority **disabled**, freeze authority **none**) | **Live on devnet** | mint `8LBPjSjXZ4MCRb8XsroUPsJV4r9BMcbwez9CU65ELgPq` |
| Test-VALK faucet (100 VALK per claim, fee-sponsored, rate-limited) | **Live on devnet** | the ValkNet app |
| Stealth VALK transfers (one-time Solana addresses, Token-2022 `transferChecked`) | **Live on devnet** | `src/solana-stealth.js`, the app wallet |
| Open relay network: self-hostable relays, signed registry, recipient-signed delivery receipts, epoch reward tally | **Devnet; accounting only, no payouts** | `relay/`, `tools/relay-tally.mjs`, [`RUN_A_RELAY.md`](RUN_A_RELAY.md) |
| Relay fee vouchers (Chaum blind signatures), per-hop reward on proven delivery, expiry-burn, stake, slashing (−10 VALK), 1 VALK/hop | **Local prototype only** — a single-process simulated ledger; **not on-chain, no real tokens move** | `src/token.js`, 4-node demo |
| On-chain relay registry, bonds, fee escrow and slashing program | **Planned** | roadmap phase 3 |
| Decentralized blind-voucher issuance (no single issuer) | **Planned / research** | phase 3–4 |
| Trustless fault proofs for slashing | **Open research problem** | phase 4 |
| Governance (parameters, community pool) | **Planned**, multisig first, on-chain voting later | phase 4+ |
| Mainnet token, liquidity, vesting contracts | **Not started. Gated.** | §7 |

The current production-like relay is **one Cloudflare Worker operated by the author**. No user pays VALK for anything today, and no node operator earns anything today.

## 2. Utility: concrete roles inside ValkNet

VALK has exactly one job: to be the unit in which the network prices scarce resources (relay bandwidth, mailbox storage, operator accountability). Holding VALK does **not** pay anyone a return. Only people who *do work for the network* (run honest relays) are paid, and only out of fees that users actually paid.

### 2.1 Relay postage (per-hop fee)
Each message or stealth-payment note travelling through the onion route carries one **postage voucher per hop**. A hop that forwards the packet and is later shown to have delivered earns the hop fee.

* **Prototype value:** 1 VALK per hop (a placeholder to make the demo legible, *not* a price).
* **Mainnet value:** a governance-adjustable parameter in the program, calibrated on devnet from real relay costs (bandwidth, storage, SOL fees) and so that sending a message stays cheap for the sender and covers the operator's costs. No target price of VALK is assumed or implied.
* **Fee split of every paid hop (proposed):** 80% to the relay that forwarded, 10% burned, 10% to the protocol treasury (§4). Unclaimed or undelivered postage expires and is burned.

### 2.2 Anonymous payment of the fee — blind vouchers
A sender spends VALK to buy vouchers. The issuer signs them **blindly** (Chaum RSA blind signatures, already implemented in `src/token.js`), so when a relay later redeems a voucher the issuer cannot link it to the buyer. Postage therefore does not become a tracking identifier.

* **Now:** a single local issuer in the prototype.
* **Planned:** vouchers bought in fixed denominations from an on-chain escrow program; issuance split across several independent operators (threshold blind signing) so no single party can censor or deanonymize buyers. Until then, voucher issuance is a trusted component and must be described as such.

### 2.3 Relay bond (stake) and slashing
To earn rewards a relay locks a **bond** in VALK in an on-chain registry. The bond exists to make misbehavior costly, not to pay yield.

* Prototype: 50 VALK bond, −10 VALK for tampering (the slashed amount goes to the treasury).
* Mainnet: parameters set by the program; minimum bond high enough that a Sybil flood of fake relays is uneconomic, low enough that a hobbyist can run a node. Unbonding delay (proposed 14 days) so a node cannot misbehave and exit in the same breath.
* **Slashable faults (planned):** tampering with or dropping packets in a provable way, double-claiming vouchers, publishing a registry entry with a false endpoint.
* **Honest limit:** *trustless* proof of tampering is an unsolved design problem for onion routing (the node that detects corruption cannot always prove which neighbor caused it without revealing keys). The prototype slashes on a trusted-ledger report. The mainnet design must add signed per-link forwarding receipts, an accuser bond to deter false reports, and a dispute window, and it must be reviewed before any real value is at stake.

### 2.4 Relay rewards
Relay income has two parts:

1. **User fees** (§2.1) — the sustainable part. This is the only part that exists once the pool in §3 runs down.
2. **Bootstrap rewards** from the Relay Rewards pool — a capped, declining subsidy paid by the protocol per *proven delivery* (not per uptime, not per stake) so that early operators are compensated before traffic exists.

Rewards are paid for verified work. There is **no passive staking yield** for holders who do not run a relay.

*Devnet status (5 December 2026):* proof of delivery is prototyped as recipient-signed **delivery receipts**, and `tools/relay-tally.mjs` splits a daily epoch budget (year-1 cap ÷ 365 ≈ 21,918 VALK) pro rata to valid receipts. It is **accounting only**: no VALK is distributed, and receipts are not yet sybil-resistant. See [`RUN_A_RELAY.md`](RUN_A_RELAY.md).

### 2.5 Anti-spam mailbox postage
The relay mailbox currently accepts only well-formed ValkNet rune packets under a size cap, free of charge, and is rate-limited by the operator. Planned: a mailbox write requires a postage voucher; an unpaid free tier remains, rate-limited, so new users can try the app. Postage makes flooding someone's mailbox cost real value.

### 2.6 Stealth payments
Sending VALK (or any Token-2022 asset) as a stealth payment costs the Solana network fee in SOL. ValkNet adds **no protocol fee** on payment value. The VALK role here is only the optional relay postage for delivering the encrypted payment note (§2.1).

### 2.7 Premium features (planned, optional)
More hops, offline message retention at relays beyond the default window, and public rune channels may be priced in postage multiples. These are product options, not value-capture promises.

### 2.8 Governance (planned, deliberately minimal)
Phase 1: parameters (hop fee, bond, slash size, fee split, pool disbursements) are controlled by a **2-of-3 multisig** with a published change log and a delay. Phase 2: bonded relays and holders vote on-chain on bounded parameter ranges. Governance can never mint new VALK (the mint authority is gone), freeze accounts, or move user funds.

## 3. Supply and allocation

**Total supply: 100,000,000 VALK. Fixed. Emission: none.** The mint authority is revoked at creation; nobody, including the author, can ever create more.

| Bucket | % | VALK | Purpose | Release |
|---|---:|---:|---|---|
| Relay Rewards | 40% | 40,000,000 | Bootstrap rewards to operators for proven deliveries | Protocol-released only, yearly cap falls 20% per year: Y1 8.0 M, Y2 6.4 M, Y3 5.12 M, … (≈35.7 M in 10 years, remainder as a long tail) |
| Community & Ecosystem | 20% | 20,000,000 | Developer grants, bug bounties, audit follow-ups, hackathons, integrations | By multisig decision, public ledger, ≤ 2,000,000 per quarter (≥ 10 quarters) |
| Liquidity | 15% | 15,000,000 | Seeding open DEX liquidity so the token is usable for postage | Up to 5,000,000 at the earliest, only after the §7 gates; the rest in later tranches; LP tokens locked or burned |
| Treasury | 15% | 15,000,000 | Audits, infrastructure for bootstrap relays, legal and compliance costs | 36-month linear vesting in an on-chain vesting contract; 2-of-3 multisig control |
| Founder | 10% | 10,000,000 | Long-term alignment of the author | 12-month cliff, then 24-month linear (36 months total), on-chain locked, publicly verifiable |

* **Insiders hold at most 25%** (founder 10% + treasury 15%), and none of it is liquid in the first 12 months for the founder.
* **No private round, no presale, no discount allocation, no public sale by the author.** VALK is distributed by relay work, grants and bounties, and market liquidity.
* **No retroactive promise.** Devnet test VALK has no value and carries **no entitlement** to mainnet VALK. Early testers may be considered for bounties at the multisig's discretion, nothing more.

### 3.1 Illustrative maximum unlocked supply (not circulating supply)
The most that *could* have left lock or been released by each date, counted from mainnet launch. Actual circulation is lower because relay rewards need real traffic and grants are discretionary.

| Month | Relay (cap) | Community (cap) | Liquidity (deployed ≤) | Treasury vested | Founder vested | Max unlocked | % of supply |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 0 | 0.00 M | 0.00 M | 5.00 M | 0.00 M | 0.00 M | 5.00 M | 5.0% |
| 12 | 8.00 M | 8.00 M | 15.00 M | 5.00 M | 0.00 M | 36.00 M | 36.0% |
| 24 | 14.40 M | 16.00 M | 15.00 M | 10.00 M | 5.00 M | 60.40 M | 60.4% |
| 36 | 19.52 M | 20.00 M | 15.00 M | 15.00 M | 10.00 M | 79.52 M | 79.5% |
| 48 | 23.62 M | 20.00 M | 15.00 M | 15.00 M | 10.00 M | 83.62 M | 83.6% |

Liquidity is counted as unlocked once deployed to a pool even though LP tokens stay locked.

## 4. Sinks, sources and the fee loop

```
User buys VALK on the open market (or earns it for relay work / a bounty)
        │ buys vouchers in fixed denominations (blind-signed → unlinkable)
        ▼
Message / stealth note travels N hops, one voucher per hop
        │ recipient proves delivery with a receipt
        ▼
 80% → forwarding relay      10% → burned (permanent supply reduction)      10% → treasury
 Undelivered / expired postage → burned
 Proven tampering → slashed bond → treasury (and partly to a valid accuser)
```

Supply can only fall (burn). It can never rise. Because burn is a small fraction of fees, any deflation is a by-product, not a goal, and **no effect on price is claimed**.

## 5. Liquidity plan

* **No exchange listing is promised.** No market maker, CEX, or "listing partner" has been engaged.
* If and when §7 is satisfied, up to 5,000,000 VALK from the Liquidity bucket may be paired with SOL or USDC in a public concentrated-liquidity pool on a Solana DEX. The LP position is **locked or burned** and the lock address published.
* The author does **not** set or defend a price. The opening ratio is whatever the liquidity provider chooses; the project makes no statement about what it "should" be. Pool depth will be thin and volatile; expect high slippage.
* Remaining liquidity tranches are released only against measured relay usage, never on a calendar alone.
* No buy-back, no price support, no wash trading, no paid shilling.

## 6. Mainnet token design (checklist)

When — and only when — the gates are met:

1. Create a **new Token-2022 mint** (devnet VALK is *not* migrated or bridged; it is test-only).
2. 9 decimals, supply 100,000,000 minted once to a distribution wallet in the same transaction batch in which the **mint authority is set to none**.
3. **Freeze authority: none.** **No** transfer-fee, permanent-delegate, transfer-hook, mint-close-authority or default-frozen extensions. Metadata pointer/metadata only, with the metadata update authority revoked once the metadata is final.
4. Immediately distribute to the five buckets: on-chain vesting contracts for founder and treasury, a rewards-vault program for Relay Rewards, multisig-controlled Community pool, Liquidity held for the pool.
5. Publish the mint address, all bucket addresses, vesting contract addresses and a one-page *verification guide* (how anyone can check authorities are null and balances match this table) in the repo, on the site and in the whitepaper before any liquidity is deployed.
6. Source code of every on-chain program public and verifiable (verified build), after an independent audit.

*Observation on today's devnet mint:* mint authority and freeze authority are already null; the metadata update authority is still held by the author's key and the metadata URI points to a file in the repository. This is acceptable for devnet and must be hardened on mainnet (revoke update authority, host metadata at a permanent address).

## 7. Mainnet gates (all must hold)

| Gate | Why |
|---|---|
| Hundreds of distinct real people using the devnet app weekly | The token has no purpose without users |
| Relay network of independent operators (not only the author) | Otherwise "decentralized relay" is false |
| Published independent security review of the crypto, the stealth flow and every on-chain program; public bug-bounty running | Real value must not ride on unreviewed code |
| Voucher issuance no longer a single trusted party | Otherwise postage is a deanonymization risk |
| Legal review in the author's jurisdiction and in the main user jurisdictions | See the legal section of the whitepaper |
| Multisig with at least three independent signers | A 2-of-3 with one person is not a multisig |

If the gates are not met, the correct outcome is that **no mainnet token is issued**.

## 8. What this document does not say

* It does not say VALK will have, keep, or gain any value, or can be sold.
* It does not offer, solicit or promote the purchase of any security or financial instrument. VALK is described only as a means of paying for a service and securing it.
* It does not describe any revenue share, buy-back, staking yield for passive holders, or profit to any person.
* The author is an individual, not a company, foundation or DAO, and offers no warranty. Parameters in this draft will change; changes are recorded in git history.
