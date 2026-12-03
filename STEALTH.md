# ᛋ ValkNet Stealth VALK — анонимные одноразовые переводы (Solana devnet)

Анонимные «стелс»-переводы внутри ValkNet: отправитель создаёт для получателя **одноразовый адрес Solana**, кладёт туда VALK (или SOL) и шлёт получателю **рунический «чек»** через луковую сеть `Odin → Heimdall → Loki → Freya`. Только получатель выводит одноразовый приватный ключ и забирает средства. Ноль внешних зависимостей: `node:crypto` + `fetch`.

*EN: ValkNet Stealth VALK — a sender derives a one-time Solana address for the recipient, funds it, and delivers a runic onion “cheque” through the 4-node network; only the recipient can derive the one-time key and sweep the funds. Zero dependencies (Node `crypto` + `fetch`), Solana devnet.*

## Схема

```
Получатель (Freya):   valk-sk:…  ──HKDF("valknet/stealth/v1/scan")──▶ scanSecret (X25519) ─▶ scanPub
                      мета-адрес  valk-stealth:ᚠᚢᚦ…  =  routePub(32) ‖ scanPub(32)      ← публикуется

Отправитель (Odin):   (e, E) — новая эфемерная пара X25519
                      shared = X25519(e, scanPub)
                      seed   = HKDF-SHA256(shared, salt = E ‖ scanPub, info = "valknet/stealth/v1/ed25519-seed")
                      seed ─▶ пара Ed25519 ─▶ публичный ключ ─▶ Base58 = адрес Solana   (на него переводят VALK/SOL)
                      чек = JSON{ E, адрес, mint, сумма, мемо, подпись tx, сеть }
                      чек ─▶ пакет ValkNet (sealed sender + padding 512) ─▶ 3 луковых слоя ─▶ Heimdall ─▶ Loki ─▶ Freya

Получатель (Freya):   снимает свой слой, открывает пакет, shared = X25519(scanSecret, E) → тот же seed
                      → одноразовый ключ; проверяет, что выведенный адрес == адрес в чеке; забирает средства
```

* `src/stealth.js` — мета-адрес, одноразовый адрес, чек, упаковка в лук, вскрытие, экспорт ключа в формат Solana CLI (`[64 байта]`).
* `src/solana-stealth.js` — devnet RPC (балансы SOL/VALK), сборка и подпись транзакций вручную (SystemProgram, ATA, Token-2022 `transferChecked`/`closeAccount`), `sweep`, готовые команды `solana`/`spl-token`.
* `src/stealth-cli.js` — команды `valknet stealth …`.
* `tools/stealth-devnet-proof.mjs` — живое end-to-end доказательство в devnet.
* Playground: вкладка **«ᛋ Стелс-перевод VALK / Stealth VALK»** (`playground/index.html`, RU/EN, без сервера).

Размер чека фиксирован: чек ≤ 492 байт ⇒ один «ковш» padding (512 Б) ⇒ все стелс-луки на проводе одной длины (2221 байт / 3565 рун) независимо от суммы, мемо и числа ретрансляторов.

## CLI

```bash
valknet keygen --name Freya --out freya.json
valknet stealth meta --key freya.json                       # → valk-stealth:…  (публикуется)

# отправитель
valknet stealth create --to valk-stealth:… --amount 100 --memo "за руны" \
        --via valk:<Heimdall>,valk:<Loki> --out note.json   # адрес + луковый чек + команды перевода
spl-token transfer --program-id TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb 8LBPjSjXZ4MCRb8XsroUPsJV4r9BMcbwez9CU65ELgPq 100 <стелс-адрес> --fund-recipient --allow-unfunded-recipient --url devnet
solana transfer <стелс-адрес> 0.003 --allow-unfunded-recipient --url devnet      # «газ» для клейма
valknet stealth seal --note note.json --to valk-stealth:… --sig <tx> --via …     # (необязательно) вложить подпись tx в чек
#   либо одной командой с кошелька-плательщика:
valknet stealth fund --payer payer.json <стелс-адрес> --amount 100 --mint 8LBP…

valknet stealth balance <стелс-адрес>                       # живые SOL и VALK из devnet

# получатель (получив лук после ретрансляторов)
valknet stealth open  --key freya.json --keypair-out one-time.json --to <свой кошелёк> wire.txt
valknet stealth claim --key freya.json --to <свой кошелёк> --execute wire.txt     # sweep прямо из CLI (на чистом fetch)
#   или командами из вывода:  spl-token transfer … ALL <кошелёк> --owner one-time.json …  /  solana transfer --keypair one-time.json <кошелёк> ALL
```

Без `--execute` команда `claim` делает сухой прогон и печатает команды. Файл `--keypair-out` создаётся с правами `600`; секреты в консоль не печатаются.

## Честная модель безопасности

**Что скрыто**
* Связь «одноразовый адрес ↔ основной кошелёк получателя»: без `scanSecret` (Diffie-Hellman на X25519) адрес не связать с мета-адресом. Каждый платёж — новый несвязанный адрес.
* Мемо, сумма, mint и подпись транзакции передаются только внутри рунического чека (ChaCha20-Poly1305, sealed sender, padding).
* Маршрут: Heimdall и Loki видят лишь руны и следующий хоп; размер пакета одинаков на каждом хопе; отправителя чека (одноразовый ключ по умолчанию) видит только получатель.

**Что НЕ скрыто / ограничения (не завышаем обещаний)**
* Сам перевод в Solana **публичен**: источник (кошелёк отправителя), сумма, mint и одноразовый адрес видны в обозревателе. Полная приватность **отправителя** и суммы требует релеера и/или пула (shielded pool, mixer, confidential transfers) — в прототипе их нет.
* **Отправитель тоже знает одноразовый ключ** (он считает тот же DH) и технически может забрать средства раньше получателя. Для ключей Ed25519, совместимых с Solana CLI (seed-формат), аддитивная схема «ключ знает только получатель» невозможна; такая модель подходит для доверительных платежей. Для недоверенных платежей нужен эскроу/пул.
* Клейм связывает адреса ончейн: когда получатель переводит с одноразового адреса на **основной** кошелёк, наблюдатель видит связь. Забирайте на свежий кошелёк или через релеер.
* Комиссия за клейм: если платить с основного кошелька (`--fee-payer`) — это тоже связь. Поэтому отправитель кладёт на стелс-адрес немного SOL «на газ» (по умолчанию 0,003 SOL с токеном; `fundWithToken`). Без газа и без feePayer `sweep` честно скажет, что нечем платить комиссию.
* Метаданные сети: кто с кем «разговаривает» через узлы — вне модели (как и у любой луковой сети с малым числом узлов).
* Реализация не аудирована, JS в playground не constant-time. **Devnet: тестовые токены.**

## Живое доказательство в Solana devnet

Сценарий (`node tools/stealth-devnet-proof.mjs --payer <devnet-keypair.json>`): Odin шлёт 0,005 SOL на свежий стелс-адрес Freya → подпись tx вкладывается в чек → лук идёт `Odin → Heimdall → Loki → Freya` (2221 байт на каждом хопе) → Freya выводит одноразовый ключ из рун, адрес совпал → sweep обратно.

| Прогон | Стелс-адрес | Перевод (funding) | Клейм (sweep) |
|---|---|---|---|
| SOL #1 | [`5uGqbBTY…HYBm`](https://explorer.solana.com/address/5uGqbBTYcPpeTDFBN7PGaQdFZSCm9ZXXczPnnf6cHYBm?cluster=devnet) | [tx](https://explorer.solana.com/tx/attPpCgpEPRHFffq3vAisPnPybA2RXJVwd8JU9vXn1ogvZrnekaBSb49si8rP29VvVNCvwLpo7ZhE3z4wFyS8yn?cluster=devnet) | [tx](https://explorer.solana.com/tx/4CkKTvKU9b4UzTMeuyoSKbKKxdemWSH3DcFFVvWCKr1tQw1zt83sqw9zFMtz1G1wWiF2LMRyXXgVLGfuK1o6idsi?cluster=devnet) |
| SOL #2 | [`89JVPUR3…i5Rz`](https://explorer.solana.com/address/89JVPUR3JeoAwGuHaDqMimkg5BZxEE6Ea5AWyWeUi5Rz?cluster=devnet) | [tx](https://explorer.solana.com/tx/RhhnmT33KhhayfnmNcQguBFxVvN9mL6Fhf251jjq9gkuocdkgi6pzJ5VXsiU7XPhs1wY2J9XVjCrzbhEeZ7mz14?cluster=devnet) | [tx](https://explorer.solana.com/tx/4ynoT6rRfeyCrQynMixxKyDA5d1oh9UajbXZLUNSzUSErdNZEyN1zaEJApAW6pzgZpje1ixxwYEg3RCEmiZ8rBdY?cluster=devnet) |
| Token-2022 (тестовый mint `AgbUnR8v…H9M9`, 12,5 токена + 0,003 SOL газ) | [`GztMwhin…ZB1y`](https://explorer.solana.com/address/GztMwhinWDVx3t9rM5h6a3UWSoJPedvs4VhHRhf3ZB1y?cluster=devnet) | [tx](https://explorer.solana.com/tx/5MVuDqTtFornB1ocM4oFpCHbbE1onX7A97na4qV9NZDj29bKqHDT6Enydy723prtmSfgzy56Jagoh8DpSUYchSik?cluster=devnet) | токен [tx](https://explorer.solana.com/tx/5tZ5mWycjwrzHgKyCUPvauCnG1bkwGfAXSNxnUj3ipMzHmsevvQfMBrKrnSzAkCx7bdoXAVA4xEEjzFHBBgftcq9?cluster=devnet) · SOL [tx](https://explorer.solana.com/tx/3kxh1Rb8BdxgJyc77fCfsFRx7eJdj2qcE6Fc5G2WYsLpK7DrPd62WfQhLMHopWniP3DXuhkzpj938DVB2Ux2J93R?cluster=devnet) |
| Токен через **штатные CLI** (`spl-token`/`solana` из вывода `valknet stealth create/open`) | [`54n3HUNA…wSwp`](https://explorer.solana.com/address/54n3HUNArhWdAxvCSNGDaPrfjDVfsTdgSUAbMrKMwSwp?cluster=devnet) | [spl-token](https://explorer.solana.com/tx/2nh3m8cUpThYNFbUg35d1CDpPdqyyHtfx3wUGbi5AudzogEznz212R99CqD8ScNqNwmGFKtTJGF9JczDTqtxQT7Y?cluster=devnet) · [газ](https://explorer.solana.com/tx/2NY4bzQ2eySvfkVirz6dVAY9cKjuK1mAw1e5gWdCXtYEk8CuNtfSg4m5A2NGwTsLmgjpvwUCP4knNgPzZqJZKW7m?cluster=devnet) | [spl-token ALL](https://explorer.solana.com/tx/3dC67tMVYUY5YdsTQyTVYCWrkgAuQipiQUjSv6pvU3W2ukKxbSyyzSphhbz9LekaqGYV8xT8Zfwfv3Hde5h7Adtc?cluster=devnet) · [SOL ALL](https://explorer.solana.com/tx/2ADfSK6gjy7tM99V3m7m7Xqri4q5JGpGUMPQgZ49Xdz89D1TiGuSbz5UbtA2b6XkRAfZyEHWXNfZSAaTXNt4shdW?cluster=devnet) |

Про токен: на реальном devnet-mint VALK (`8LBPjSjX…ELgPq`, supply 100 000 000, authority отключён) у плательщика-автора 0 токенов — весь запас у Phantom пользователя, поэтому токен-путь доказан на одноразовом тестовом Token-2022 mint с теми же параметрами (9 знаков). Для реального VALK код и mint по умолчанию те же: достаточно кошелька-плательщика, на котором есть VALK (`valknet stealth fund --payer …`).
Урок прогона: токен, присланный на стелс-адрес **без SOL «на газ»**, нельзя забрать без внешнего плательщика комиссии — поэтому `fundWithToken` добавляет газ в той же транзакции, а `sweep` проверяет это заранее.

## ⚛ Постквантовый режим (v2-PQ)
Мета-адрес `valk-stealth-pq:…` (`valknet stealth meta --pq`) содержит ключи X25519 **и** ML-KEM-768 (FIPS 203). Отправитель делает
гибридную инкапсуляцию к ключу сканирования, одноразовый ключ Ed25519 выводится из `HKDF-SHA256(ss_x25519 ‖ ss_mlkem …)`,
шифртекст ML-KEM (1088 Б) едет внутри чека, чек — внутри PQ-лука `ᛩᛚᚢᚲ…` (каждый слой тоже гибридный, размер постоянный).
Квантовый противник, записавший руны сегодня, позже не выведет одноразовый ключ. Сам перевод в Solana и его подпись (Ed25519, L1)
по-прежнему классические и публичные. Подробно — [`POST_QUANTUM.md`](POST_QUANTUM.md).
