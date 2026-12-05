# Confidential amounts — status (5 December 2026)

ValkNet’s **Private amount** option in the app is a status notice, not a working transfer path. Existing **stealth (private recipient)** transfers are unchanged.

## What is true on Solana today

- Token-2022 **Confidential Balances** encrypt transfer amounts and account balances. **Token account addresses stay public.**
- The extension must be enabled **when the mint is created** and cannot be added later. The live devnet VALK mint `8LBPjSjXZ4MCRb8XsroUPsJV4r9BMcbwez9CU65ELgPq` therefore cannot gain it.
- The **ZK ElGamal Proof program** (`ZkE1Gama1Proof11111111111111111111111111111`) is a native executable program on **devnet and mainnet** (verified 5 December 2026 via `getAccountInfo`). Official docs also state the program is enabled on both clusters. Local `solana-test-validator` ships Token-2022 *without* confidential-transfer support.
- JS tooling exists (`@solana-program/token-2022/confidential`, `@solana-program/zk-elgamal-proof`, and third-party SDKs such as `@softseco/confidential-transfers`). Proof generation (equality, ciphertext validity, range) is heavy and intended to run on the client.

## Why it is not in the ValkNet app yet

The app is a zero-dependency browser bundle that never sends keys off the device. Bundling a ZK-proof stack and a new confidential mint, plus a faucet for that mint, is a separate body of work. **Server-assisted proofs were rejected**: they would require the user’s ElGamal/AES secrets to leave the device.

Next steps, when we take this on: a new devnet mint with the Confidential Balances extension (no auditor key), in-app proof generation, deposit / apply / withdraw / confidential transfer, and a faucet of that test token. Until then, use **Private recipient** (stealth) payments.

Sources: [Token-2022 project status](https://www.solana-program.com/docs/token-2022/status), [Confidential Balances](https://solana.com/developers/docs/tokens/extensions/confidential-transfer), [core programs](https://solana.com/developers/docs/core/programs/builtin-programs).
