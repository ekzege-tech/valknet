# Run a ValkNet relay

**Open relay network on Solana devnet · operator guide · v1.0 (5 December 2026)**

> **Status in one paragraph.** ValkNet no longer relies on one relay. The app now sends each message to several relays (default 3), polls every known relay, removes duplicates, and switches to another relay when one is down. Anyone can run a relay with one command. Relays are listed in a **signed registry** (curated by the maintainer today), and recipients sign **delivery receipts** that a public tally script turns into a devnet reward table. **No VALK is paid out yet**: rewards are accounting only on devnet, and the open problems are listed at the end of this page.

## 1. What a relay does — and what it cannot do

A relay is a small mailbox server. It accepts **only ValkNet rune packets** (`ᛩᚹᚨᛚᚲ…` / `ᚹᚨᛚᚲ…`), keeps them under a 128-bit mailbox id for **at most 14 days** (or less with disappearing messages), and returns them to whoever polls that mailbox.

* It **never** sees keys or plaintext. Every packet is sealed end to end with hybrid `X25519 + ML-KEM-768` before it leaves the sender's device, with sealed sender and padding.
* It **does** see connection metadata: IP addresses, timing, packet sizes and which mailbox id is polled. Do not log more than you need. ValkNet's relay code keeps no access logs of its own.
* It can drop or delay messages. That is why clients send every message to several relays.
* It has **no faucet** and holds **no funds**. Only the official app Worker runs the devnet test-VALK faucet.

## 2. Option A — Cloudflare Workers (one command, free plan works)

```
git clone https://github.com/ekzege-tech/valknet && cd valknet/relay/cloudflare
# edit wrangler.toml: name, RELAY_NAME, REWARD_ADDRESS (your Solana address), OPERATOR_CONTACT
npx wrangler deploy
```

Your relay is live at `https://<name>.<your-subdomain>.workers.dev`. It uses SQLite-backed Durable Objects (one per mailbox), which are available on the Workers free plan.

## 3. Option B — Node.js or Docker (any VPS or home server)

No dependencies, Node ≥ 20:

```
REWARD_ADDRESS=<your Solana address> RELAY_NAME="My relay" PORT=8790 node relay/node/server.mjs
```

Docker:

```
docker build -t valknet-relay relay/
docker run -d --name valknet-relay -p 8790:8790 -v valknet-relay:/data \
  -e REWARD_ADDRESS=<your Solana address> -e RELAY_NAME="My relay" \
  -e PUBLIC_URL=https://relay.example.org valknet-relay
```

Put it behind HTTPS (Caddy, nginx or a tunnel); browsers will not use a plain-HTTP relay from the HTTPS app. Set `PUBLIC_URL` to the exact address clients use, because delivery receipts are bound to it. Data is one JSON file in `DATA_DIR`, ciphertext only. The Node relay is covered by the automated tests. The Dockerfile is provided as-is and has not been run in our CI yet.

## 4. Configuration

| Variable | Meaning |
|---|---|
| `REWARD_ADDRESS` | Your Solana address (base58) for relay rewards. On devnet this only appears in the tally table. |
| `RELAY_NAME` | Public name shown in the app's relay list. |
| `OPERATOR_CONTACT` | Optional public contact for the registry (Telegram handle, email). |
| `PUBLIC_URL` | Node only: the HTTPS origin clients use. |
| `PORT`, `HOST`, `DATA_DIR` | Node only. |

Check it: `curl https://<your relay>/api/health` and `/api/info`.

## 5. Get listed in the registry

```
node tools/relay-register.mjs https://<your relay>
```

The tool checks health, CORS and a full ciphertext round trip with a throwaway packet that expires in two minutes. It then prints your registry entry and a link to a prefilled GitHub issue. The maintainer adds the entry to `relays/registry.json`, signs it (`node tools/registry-sign.mjs`) and redeploys. The app and the site serve the signed list at `/relays.json`. The app accepts it only if the Ed25519 signature matches the registry key built into the app.

Until you are listed, people can still use your relay: in the app, open **Backup → Relays → Add your own relay** and paste your URL.

Health of all listed relays: `node tools/relay-health.mjs`.

## 6. How clients use several relays

* **Sending:** the app ranks relays for each recipient mailbox: the home relay first (so older app versions still receive), then the others by `SHA-256(mailbox ‖ relay)` (rendezvous hashing). It posts the same sealed packet to the top *N* (default 3, settable 2–4). If a relay fails, it tries the next one.
* **Receiving:** the app polls every known relay (up to 8), merges the results and removes duplicates by the ciphertext hash. It keeps a cursor per relay.
* **Your own relay:** a custom relay is used for your sending and polling. Friends receive through it only if they add it too. Advertising your relays in your contact card is planned.

## 7. Delivery receipts and the reward tally (devnet, accounting only)

After the app opens a message, it signs a **receipt** for each relay that delivered it:

```
valknet-receipt/v1 | <relay origin> | <epoch (UTC day)> | SHA-256(ciphertext)
```

The signature uses an Ed25519 key derived each day from the recipient's ValkNet secret. That key is not the wallet, and it changes daily. The relay checks the signature, that the receipt names this relay and the current or previous epoch, and that it really holds that ciphertext in that mailbox. It then publishes `{h, pk, sig}` at `/api/receipts?epoch=N`, without the mailbox id. Users can switch receipts off in the app.

```
node tools/relay-tally.mjs --epoch <N>
```

The tally downloads every registry relay's receipts and verifies each signature. It drops duplicates and caps receipts at 500 per signing key per relay. It then splits the epoch budget pro rata. The budget is the year-1 cap of the Relay Rewards pool (40% of supply, 8,000,000 VALK in year 1, see TOKENOMICS) divided by 365 days, so about 21,918 VALK per daily epoch. A relay without a reward address leaves its share in the pool. **The script prints a table. It never sends tokens.**

## 8. What is planned, not built

* **Payouts.** No VALK distribution is executed. A mainnet distribution would come from an on-chain rewards-vault program, and only after the mainnet gates in TOKENOMICS §7.
* **Sybil resistance for receipts.** Today anyone can create mailboxes and receipt keys, so an operator could inflate their own count. The tally caps per key, but that does not solve the problem. Planned: receipts count only for messages that carried sender-paid postage (the Chaum blind vouchers prototyped in `src/token.js`), plus operator bonds and slashing.
* **Decentralized registry.** The list is curated and signed by one maintainer key. Planned: an on-chain devnet registry program with operator bonds, so listing does not depend on one person.
* **Onion routing in the app.** The 4-hop post-quantum onion exists in the protocol code and demo. The app talks to relays directly.
* **Relay hints in contact cards**, so a friend's custom relays are used automatically.
