# Contributing to ValkNet

Thank you for taking a look. ValkNet is a public **Solana devnet alpha**: post-quantum chat and stealth payments. Coins in the app are test tokens and have no money value. There is no mainnet product and no audit yet.

## Ways to help

1. Try the app and report what was confusing or broken: https://valknet-app.valknet.workers.dev/
2. Pick an issue labeled [`good first issue`](https://github.com/ekzege-tech/valknet/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22) or [`help wanted`](https://github.com/ekzege-tech/valknet/issues?q=is%3Aissue+is%3Aopen+label%3A%22help+wanted%22).
3. Send technical review of the crypto, the stealth derivation, or the relay design. Honest criticism is more useful than praise.

Please do not open issues or pull requests that are only about token price, marketing, or getting listed somewhere.

## Development

You need Node.js ≥ 20 (tested on 20 and 24).

```bash
git clone https://github.com/ekzege-tech/valknet.git
cd valknet
npm test                      # unit + integration tests
VALKNET_MLKEM=js npm test     # same tests on the pure-JS ML-KEM-768
node bin/valknet.js demo      # local 4-node dashboard → http://localhost:7742
npm run app:local             # PWA against an in-memory relay
```

The live app and playground are built with `npm run app:build` and `npm run playground:build`. Please do not commit build artifacts unless a change requires them.

## Pull requests

- Keep the change focused. One problem per PR.
- Add or update tests when you change protocol, crypto, or relay behaviour.
- Run `npm test` (and `VALKNET_MLKEM=js npm test` if you touch `src/mlkem768.js` or PQ packets).
- Be honest in docs: this is devnet, amounts are not hidden, Solana signatures are still Ed25519, the code is not audited.
- New contributors: a short note in the PR about how you tested the change is enough.

If you are unsure where to start, comment on a `good first issue` and we will help you scope it.

## Code of Conduct

Please read and follow our [Code of Conduct](CODE_OF_CONDUCT.md) in all community spaces.

