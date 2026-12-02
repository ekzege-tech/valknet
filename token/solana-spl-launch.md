# Выпуск VALK на Solana (Token-2022)

Готовый скрипт: [`create-valk-solana.sh`](create-valk-solana.sh). **По умолчанию dry-run** — только печатает команды. Реальное исполнение — флаг `--execute`; для mainnet дополнительно нужно ввести `YES-MAINNET`.

## Что получится
- Минт Token-2022 с **встроенными метаданными** (имя `ValkNet`, тикер `VALK`, ссылка на JSON с логотипом) — Phantom и обозреватели показывают их сразу.
- **100 000 000 VALK**, decimals 9, вся эмиссия переводится в Phantom Николая: `Cb6Fj9CXnnLoXbkSwb35s7iweHM33n5KfXq1JxiD7dW8`.
- **Mint authority отключена** (больше выпустить нельзя), freeze authority не создаётся.

## Подготовка (один раз)
1. Установить Solana CLI: `sh -c "$(curl -sSfL https://release.anza.xyz/stable/install)"` (включает `solana`, `spl-token`).
2. Кошелёк-плательщик для CLI: `solana-keygen new` → `~/.config/solana/id.json`.
   Отправить на него из Phantom **0.02–0.03 SOL** (mainnet). Для devnet — `solana airdrop 1`.
   > Импортировать сид-фразу Phantom в терминал не нужно и небезопасно: CLI-кошелёк только платит комиссии, а все токены уходят в Phantom.
3. Залить `token/valk-metadata.json` и логотип (`valk-logo.svg` → PNG 512×512) на постоянный URL (GitHub raw, Arweave, IPFS) и подставить в `--uri`.

## Команды (что делает скрипт)
```bash
solana config set --url https://api.devnet.solana.com          # или mainnet-beta
solana-keygen new -o valk-mint-keypair.json                      # адрес минта
spl-token create-token --program-id TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb \
  --enable-metadata --decimals 9 valk-mint-keypair.json
spl-token initialize-metadata <MINT> "ValkNet" "VALK" <URI_JSON>
spl-token create-account <MINT>
spl-token mint <MINT> 100000000
spl-token transfer <MINT> 100000000 Cb6Fj9CXnnLoXbkSwb35s7iweHM33n5KfXq1JxiD7dW8 --fund-recipient --allow-unfunded-recipient
spl-token authorize <MINT> mint --disable                        # фиксированная эмиссия
spl-token display <MINT>
```
Запуск: `./create-valk-solana.sh` (dry-run) → `./create-valk-solana.sh --network devnet --execute --uri <URI>` → после проверки — `--network mainnet --execute`.

## Стоимость (mainnet)
Аренда Solana = (байты + 128) × 6 960 лампортов. Проверить можно командой `solana rent <байты>`.

| Что | Байт | SOL |
|---|---|---|
| Минт Token-2022 + MetadataPointer + метаданные (имя/тикер/URI ~70 симв.) | ~400 | ≈ 0.0037 |
| Токен-счёт плательщика | 170 | ≈ 0.0021 (можно вернуть: `spl-token close` после перевода) |
| Токен-счёт Phantom (`--fund-recipient`) | 170 | ≈ 0.0021 |
| Комиссии ~7 транзакций × 5 000 лампортов (+ приоритетная комиссия при нагрузке) | — | ≈ 0.00004–0.001 |
| **Итого** | | **≈ 0.008–0.01 SOL** |

Держите на CLI-кошельке **0.02–0.03 SOL** с запасом. Devnet — бесплатно.
Альтернатива — классический SPL Token + Metaplex Token Metadata: ≈ 0.015–0.02 SOL (аккаунт метаданных ~0.0056 SOL + протокольный сбор Metaplex), больше шагов и нужен `metaboss`/скрипт. Token-2022 проще и дешевле.

Пул ликвидности (Raydium CPMM / Meteora) — отдельный этап: ≈ 0.15–0.4 SOL комиссии создания + сама ликвидность в SOL/USDC. Не делать до появления пользователей.

## Проверка после выпуска
- `spl-token display <MINT>` → `Mint authority: (not set)`, `Freeze authority: (not set)`, `Supply: 100000000`.
- Phantom → токен VALK с балансом 100 000 000 (может понадобиться «Manage token list»).
- Solscan / Solana Explorer: метаданные и отключённый mint.
