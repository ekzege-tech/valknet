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
