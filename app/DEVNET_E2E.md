# ValkNet App — live devnet end-to-end (5 Dec 2026, ~11:08 Asia/Vladivostok)

Command: `node tools/app-devnet-e2e.mjs --payer <devnet payer> --mint AgbUnR8vHeT9qMHNYBGdgHpVUTiWQoCXmhFFYkZfH9M9`
Same `app/core.js` as the browser, live relay https://valknet-app.valknet.workers.dev, public devnet RPC.

Mint: `AgbUnR8vHeT9qMHNYBGdgHpVUTiWQoCXmhFFYkZfH9M9` — a **test Token-2022 mint** (9 decimals) held by the project devnet payer.
The real VALK supply (`8LBPjSjXZ4MCRb8XsroUPsJV4r9BMcbwez9CU65ELgPq`) sits in the owner's Phantom wallet; the app code path is identical (mint is a parameter, Token-2022 both).

```
mint AgbUnR8vHeT9qMHNYBGdgHpVUTiWQoCXmhFFYkZfH9M9 (test Token-2022)
Alice wallet AuXR1qG49LPFpffMkPKSX2zNtZQ3Knh2YVXWxmAghmfp 
Bob wallet   FJxfhUQmUrYznRctr9GUytW4HnpN85ohynkdHx98RmCK
app airdrop unavailable (RPC requestAirdrop: HTTP 410) → funding from devnet payer
fund SOL 4ABBgGsB1yLFfU2X5c15z2rRp3UsvSrVoUsdEFiKLsVvcAvqgYAte5A6xEqtJRXMwJ2uvDFVXbi4frT15TPVK3z7
fund VALK (public, from project payer) 3r1r1pYCr18vMVhGodr8Ap8itb7pfziwWuFzTTnth97zN9XQapobcDWgPVAa2Emyq9vQHSw9NfrNjNdLgR9Gj9JK
Alice balances {"lamports":"60000000","valk":"10000000000","decimals":9}
dir Alice true dir Bob true
STEALTH funding tx 5dhBUwNhokPqBufeXcEKTm8msmWUSmRPsbtat943pBMkiv7MMucv2fUQK9VPRKaBQyMXeWUQjNz33v2tqz9ikedg → one-time GrkTc3uibEKKZyXZHnfb5t3dcrfJ63FarLadDbGnJenc pq true
Bob mailbox items 2 sizes 5186,2729
 · cheque sender verified: true 
 · msg sender verified: true "Hail, Bob! ᚠ Check your private inbox."
Bob derived one-time key for GrkTc3uibEKKZyXZHnfb5t3dcrfJ63FarLadDbGnJenc memo "skål from Alice" matches true
one-time balance 2000000000 VALK base, 3000000 lamports gas
CLAIM token 4MFqnFHRP5KfkoTHM23saM2Da8HcCr59TT26BQz3RVezC9zUwsGRaM9wLiNq4J1P5p7jGZomkvR92iF41UUUuKY3
CLAIM sol 3bngykBecRWKLFC13Dc4nFX2jUAHUvqtNWFr7Yn5YtPxZ923xah1kZxAk3VeJYUccegnCfWSRSnVs2rE66D4LuQM
Alice got reply "Got it, thanks! ᛟ" verified true
PUBLIC VALK tx 4abitmWejLyskkzBc1LU9nmS5NsGrx7D41qa15xQ2pwmbwh3nGpE2y8aNDDZT151SULhCWaccwQ2iemz2rvAubfE
Bob final 3000000000 VALK base, 2990000 lamports
✔ devnet e2e OK
```

Explorer (devnet):
- stealth funding: https://explorer.solana.com/tx/5dhBUwNhokPqBufeXcEKTm8msmWUSmRPsbtat943pBMkiv7MMucv2fUQK9VPRKaBQyMXeWUQjNz33v2tqz9ikedg?cluster=devnet
- claim (token): https://explorer.solana.com/tx/4MFqnFHRP5KfkoTHM23saM2Da8HcCr59TT26BQz3RVezC9zUwsGRaM9wLiNq4J1P5p7jGZomkvR92iF41UUUuKY3?cluster=devnet
- claim (SOL): https://explorer.solana.com/tx/3bngykBecRWKLFC13Dc4nFX2jUAHUvqtNWFr7Yn5YtPxZ923xah1kZxAk3VeJYUccegnCfWSRSnVs2rE66D4LuQM?cluster=devnet
- public transfer: https://explorer.solana.com/tx/4abitmWejLyskkzBc1LU9nmS5NsGrx7D41qa15xQ2pwmbwh3nGpE2y8aNDDZT151SULhCWaccwQ2iemz2rvAubfE?cluster=devnet

## Real UI (headless Chrome, mobile) ↔ Node peer, live relay — `node tools/app-ui-e2e.mjs --payer … --mint AgbUn…`
The browser vault is created by clicking "Create my vault"; the chat reply is typed into the UI and the stealth cheque is claimed with the UI "Claim" button.

```
UI vault: wallet 96xrHSJNpqK8bd4cGfnwmazDmWXoc1q3BvJoGeYCcs2P contact 0d389fea661924518311c870e3085897
Bob received from UI: "Yes — X25519 + ML-KEM-768, sealed sender. ᛟ" sender verified true
screenshot /workspace/valknet/app-shots/app-chat.png
fund Bob SOL FDAm7zXVtwYe5shbVNPaSuDZXiJhsRmzz8bJUhovxpxbX2qA5AvCxEmAxRLmvZahL6LSXtduT7rEq5P5mdVquJP
fund Bob token VXny7hYS4G5Sqi6i9tthNDPjnoYBq5DLNnS8L4Y8YseNec5nYj7dmrCSCXFs57VKPWj6g9cpXZipLdbG5cr7jMw
STEALTH funding tx 2sphbAeEMA5aMkjYvJqHptsFeSudAd3nTFfq1GVXt2a48ULwTiuTH35dFQF4XFazTMAQfVKyxqNE7J5Btbr2sx92 → one-time FWffWgPNySnLhVPoypSoyHR9Ztdj4G1hozP581ja4sph
screenshot /workspace/valknet/app-shots/app-private.png
UI CLAIM token 5kt7AdY5jQvmTH3mZpA3r6QwNiNMP56ukhv8nnJ1YM8MmwiZoJbKdaXDuWsvynxwUA3MfK7ApJ1UYZhTHFCffwHS
UI CLAIM sol 2aWpMF8qb7rdLzdzJEehtuU5ULevLB9DViV3BwJ6zyh5ZGH5eqqL1sNFiyw8AHq7PMgpwZMR7FPERNCdiw6BvMmu
UI wallet after claim: 4200000000 token base units, 2990000 lamports
screenshot /workspace/valknet/app-shots/app-wallet.png
screenshot /workspace/valknet/app-shots/app-chat-list.png
JS errors []
```

## Test VALK faucet (`/api/faucet`)
Faucet address `CkRJovMNvH1YE9JDQNTFrzvoc5gHy4q8gCLwSoyR7Yxe` (key = Worker secret FAUCET_SEED). The user's wallet pays the fee and ATA rent; the Worker only rate-limits
(1 per address / 24 h, 3 per IP / 24 h, 500 per day) and co-signs. A live co-signed transaction passed `simulateTransaction` with `sigVerify: true`
(only failed on the empty test wallet's fee: `InvalidAccountForFee`). **It hands out VALK only after the faucet address is funded with VALK.**

## UX v2 live e2e (Dec 5, 2026, headless Chrome 390px, `node tools/app-ux-e2e.mjs`)
- Fresh wallet with **0 SOL / 0 VALK** → "Get free test tokens" → on-chain 100 VALK + 0.0055 SOL, user signed/paid nothing (faucet = fee payer, single signature, message rebuilt by the client).
- "Try it on myself" private payment (1 VALK, one-time address funded with gas) → Inbox → Claim (token + SOL sweep txs confirmed) → self chat delivered → checklist 4/4.
- Friend opens `#c=<id>&n=Odin` with no vault → "Join ValkNet": vault + 100 VALK (0 SOL start) + chat opened; message sent and received by the inviter.
- `#pay=<id>&a=2.5&m=…` shows "Odin asks for 2.5 VALK" and prefills the send form. JS errors: none.
- Sponsor budget: ≈0.0081 SOL per claim (ATA rent + drip + fee). Faucet had 0.22 SOL → ~25 claims; capped at 25 sponsored claims/day.

## Swap to VALK + network fee in VALK (Dec 6, 2026, live, `node tools/swap-live-e2e.mjs --symbol tXRP`)
Fresh wallet with **0 SOL** → free tXRP → free test VALK → swap 50 tXRP → 250 VALK (demo rate 1 tXRP = 5 VALK) → send 1 VALK paying the fee in VALK. All devnet, test tokens with no value.
Test mints (Token-2022, metadata, mint authority = project devnet payer): tUSDT `88kiNoZ6Radn1Txw9ovvwywExRGcjfQ25CYHdunr96Bf`, tBTC `5FKfuhhikqi8ZzsJQ3QJZptRen3GLCL34ihbWsGsWG9k`, tETH `5B2NtcpUGKadQcepkB5XEWJ3sQL9ycZmbzoHZbwo2Ggu`, tXRP `J3Wj2eYfhab9amsqDdQvKko32hjTa4AT6gRu5Y1kqMqP`.
- claim tXRP: 3LZMg6q5E1aLiKL7JPvmpTZ13tNZMvkG5LHzTfX2UqFtKLSAYzjhsjKkbwmfcLKJ7bLZi29SjFUHGoekdrFte6V6
- swap 50 tXRP → 250 VALK: 2ChXZN4cQA7DqkJNMZDPAmqkeGZ1vZDBz6HdGsjXJpUmY4HdSYECrXHDVohn2K9XDFsqpygT2fFLk6VvczqTrNcQ
- send paying fee in VALK (0.25 VALK, new recipient account): BDdvF7agGuBFn53EgtBXLs4P1G7jeRZxwaBZ8z3bVWEBUTjLoGEwK6wt6ngGWBWbBhvVbt561h9jurdUAWYRQAx
Earlier run (tUSDT): swap 5 tUSDT → 50 VALK 2KJENgFJY3cBs8myKYCRBPMZysPHZG4B88VRxESYPd1Ymcq2S3M8eb1bWR7uNCazt3PFKS4bCvHhc4baN9UUhq9Z.

## Native SOL → VALK swap (Dec 6, 2026, live, `node tools/swap-sol-live-e2e.mjs`)
Fresh wallet funded with 0.015 practice SOL → swap 0.01 SOL → 5 VALK at the demo rate (1 SOL = 500 VALK). Native System transfer to the treasury in the same co-signed transaction (no wrap). Devnet only, not real money.
- fund: U3h3DYUk62QA4aT3cAnnZXifPPyKssSDCmCgZvrhm2wsNprhvHuYkpUoFfSF9P14ySXDgdmakBAJsa29s4b7VHD
- swap 0.01 SOL → 5 VALK: 5rCrwk7YmoNAK32sEPLcwDHm1izMdHHThVjthGA8PfkK8vdqTs47jUPVW4U1KcmFMYHUC9Rf9FnP9sSGDrEyCbCn
Explorer (devnet): https://explorer.solana.com/tx/5rCrwk7YmoNAK32sEPLcwDHm1izMdHHThVjthGA8PfkK8vdqTs47jUPVW4U1KcmFMYHUC9Rf9FnP9sSGDrEyCbCn?cluster=devnet
