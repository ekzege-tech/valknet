# ᚹᚨᛚᚲ ValkNet

**Post-quantum private chat and stealth payments on Solana devnet.**

[![License: MIT](https://img.shields.io/badge/license-MIT-yellow.svg)](LICENSE)
[![Tests](https://github.com/ekzege-tech/valknet/actions/workflows/test.yml/badge.svg)](https://github.com/ekzege-tech/valknet/actions/workflows/test.yml)
[![Telegram](https://img.shields.io/badge/Telegram-valknet-2CA5E0?logo=telegram)](https://t.me/valknet)

A non-custodial browser app: hybrid **X25519 + ML-KEM-768** (NIST FIPS 203) messaging signed with hybrid **Ed25519 + ML-DSA-65** (FIPS 204), Token-2022 stealth transfers that can land in a **quantum vault** guarded by hash-based Winternitz signatures, and a self-hostable relay network. Open source, no phone number, no email, no account. **Test tokens only.**

This is a public **devnet alpha** — not a mainnet product, not a token sale, and not audited.

[**Open the app**](https://valknet-app.valknet.workers.dev/) · [Playground](https://valknet-playground.valknet.workers.dev/) · [Run a relay](RUN_A_RELAY.md) · [Whitepaper](WHITEPAPER.md) · [Telegram](https://t.me/valknet)

<p align="center">
  <img src="docs/readme-hero.jpg" alt="ValkNet app on Solana devnet: welcome screen, practice wallet with test VALK, and an encrypted chat" width="900">
</p>

## What is and isn't quantum-safe

| | |
|---|---|
| ✅ Messages, cheques, onion layers | hybrid X25519 + ML-KEM-768 encryption |
| ✅ Who sent a message or cheque | hybrid Ed25519 + ML-DSA-65 signature on every envelope; key pinned on first use, covered by safety runes v2 |
| ✅ **Your balance** (VALK and SOL) | lives in your own **ᛟ main vault**: a [WinterWallet](https://github.com/blueshift-gg/winterwallet) PDA with no private key. Every spend needs a one-time Winternitz (SHA-256) signature verified on-chain, and the vault rotates to the next key each time. Old wallets migrate automatically. Free test VALK and swaps land straight in the vault. — [`PQ_VAULT.md`](PQ_VAULT.md) |
| ✅ Private payments | **vault → vault**: your vault pays straight into a fresh stealth vault only the recipient can open, and they sweep it into their own main vault (the stealth vault is closed). The VALK never sits on an Ed25519 address. Live devnet transactions are in [`PQ_VAULT.md`](PQ_VAULT.md). |
| ✅ Relay registry | hybrid Ed25519 + ML-DSA-65 |
| ❌ The **fee key** (pays network fees, keeps ≈0.01 SOL), Solana consensus/validators | Ed25519, because Solana itself only accepts Ed25519 transaction signatures. **Withdraw to address** (out of the vault to an outside wallet) puts funds back under Ed25519, and the app warns before doing it. Test tokens other than VALK (tUSDT, …) are held on the fee key before a swap. |

Nothing here is audited; it is a devnet alpha. Details and remaining limits: [`PQ_VAULT.md`](PQ_VAULT.md), [`POST_QUANTUM.md`](POST_QUANTUM.md).

### Known limitations (stated plainly)

- **Amounts are not hidden.** Stealth vaults hide *who* gets paid, but the amount of every transfer is visible on chain. Token-2022 Confidential Balances are not used by the app yet (the “Private amount” mode is disabled).
- **The relays are not independent.** Both public relays (`valknet-app` “Odin” and `valknet-relay-2` “Heimdall #2”) are run by the ValkNet author. 2-hop routing (on by default) means the entry relay sees your IP but not the mailbox, and the exit relay sees the mailbox but not your IP. That only helps against an outside observer or one compromised relay, **not against the operator who runs both**. More operators are needed: [Run a relay](RUN_A_RELAY.md).
- **The hop layer is not post-quantum.** The 2-hop wrapper uses X25519 + AES-GCM. The message inside is still hybrid X25519 + ML-KEM-768.
- **Not audited.** No external security audit has been done yet. The WinterWallet program and our vault code are unaudited.
- **Claiming can link payments.** “Move to my vault” sweeps a received stealth vault into your main vault: on chain this links that payment to your vault. “Keep in vault” avoids the link; “Elsewhere…” sends to an outside address (Ed25519, and the app warns you).
- **Key encryption is optional.** Without a password your keys sit in the browser's storage in plain form. With one they are encrypted (PBKDF2-SHA256 600k → AES-256-GCM), but a short PIN can be brute-forced from a stolen copy. Use a real password.
- **Metadata.** Relays see mailbox ids, timing and packet sizes. Solana RPC providers see your IP and addresses.

The detailed sections below are in Russian. An English translation of the rest of this README is welcome — see [good first issues](https://github.com/ekzege-tech/valknet/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22).

Рунически зашифрованная P2P-сеть. Снаружи любой ключ, адрес и пакет выглядит как строка рун (Старший Футарк + 8 рун англосаксонского Футорка), внутри — настоящая современная криптография. **Одна внешняя зависимость** — `@noble/post-quantum` (ML-DSA-65; в браузерное приложение вшита файлом `app/vendor/mldsa65.js`), остальное — Node.js ≥ 20.19 (проверено на v24).

**⚛ Постквантовый гибрид `X25519 + ML-KEM-768` (NIST FIPS 203)** — сообщения, 4-хоповые луковые слои и стелс-чеки VALK защищены от атак «запиши сейчас, расшифруй потом». ML-KEM-768 — нативный OpenSSL 3.5 в Node 24 и собственная чистая JS-реализация (`src/mlkem768.js`), которая работает прямо в браузере и сверена с OpenSSL байт-в-байт. Подробно: [`POST_QUANTUM.md`](POST_QUANTUM.md).

```
cd /workspace/valknet
npm ci && npm test            # 150 тестов (юнит + интеграционные), в т.ч. ML-KEM-768 ⇄ OpenSSL, WOTS ⇄ WinterWallet (Rust), ML-DSA-65
VALKNET_MLKEM=js npm test     # то же на чистом JS ML-KEM-768
node bin/valknet.js demo      # 4 узла (Odin, Heimdall, Loki, Freya) + VALK + дашборд → http://localhost:7742
```

**Code:** https://github.com/ekzege-tech/valknet (formerly at Bitbucket).

**Telegram:** https://t.me/valknet

**🛰 Run a relay (open relay network, devnet):** anyone can run a ValkNet relay. Use `cd relay/cloudflare && npx wrangler deploy` (Cloudflare Workers) or `REWARD_ADDRESS=<solana addr> node relay/node/server.mjs` (Node/Docker). The app sends each message to 2–4 relays, merges and dedupes inbound messages, and falls over to another relay when one is down. Relays come from a signed registry (`/relays.json`); recipients sign delivery receipts, and `node tools/relay-tally.mjs` produces a devnet reward table (accounting only, no payouts). Guide: [`RUN_A_RELAY.md`](RUN_A_RELAY.md) · https://valknet-playground.valknet.workers.dev/run-a-relay

**📄 Whitepaper & tokenomics (EN):** [`WHITEPAPER.md`](WHITEPAPER.md) · [`TOKENOMICS.md`](TOKENOMICS.md) — live: https://valknet-playground.valknet.workers.dev/whitepaper

## Ephemeral quantum sessions (chat, MVP — devnet, unaudited)

Each chat can run a short-lived **ephemeral session** on top of the normal identity-signed, hybrid-encrypted envelope:

- **Handshake:** the starter sends a fresh X25519 key and a fresh ML-KEM-768 encapsulation key; the friend answers with a fresh X25519 key and an ML-KEM ciphertext. Root and chain keys = HKDF(X25519 secret ‖ ML-KEM secret, salt = transcript hash ‖ previous root).
- **Forward secrecy:** a symmetric hash ratchet gives every message its own key and deletes it after use; old messages stay safe if today's session state leaks. Keys rotate with a new hybrid handshake on demand (ᚱ Rotate keys) and automatically every 50 sent messages.
- **Runes:** 6 Elder Futhark runes derived from the session transcript (public keys only). Both screens show the same runes; they change on every rotation. Compare them with your friend in person or on another channel.
- **Burn:** 🔥 wipes the session keys and that chat's session messages on this device and tells the friend's app to do the same. Optional auto-burn timer: off / 1 h / 24 h / 7 d.
- Session state lives in the browser storage of this device (encrypted with your password when the password lock is on) and is never put into backups.

Honest limits: this is **ephemerality, not anonymity**. The relays still see that two mailboxes exchange packets, and the timing. A burn can't force a modified or offline peer app to delete anything, and JavaScript can't securely zero memory. 6 runes (~27 bits) are a quick check on top of the identity-signed handshake; the 20-rune contact fingerprint stays the strong check. Code: `app/core.js` (`ses*`), tests: `test/ephemeral-session.test.js`, two-browser check: `node tools/app-session-e2e.mjs`.

**Roadmap (not built yet):** an on-chain one-time Winternitz session vault created only when a session carries a payment (burn = withdraw, close, reclaim rent); group vaults; claim-gated chats; history-root commitments.


## Quantum Legacy (dead man's switch) — devnet, unaudited

**Backup → Set up Quantum Legacy.** Pick 1–3 heirs from your contacts, an inactivity period (7 / 30 / 90 / 180 days), an optional final message (up to 2000 characters), and whether to include vault access.

- **Client side.** The app seals one envelope per heir to that heir's hybrid X25519 + ML-KEM-768 key. These are the same signed envelopes chat uses, hybrid-signed with Ed25519 + ML-DSA-65. It also seals two warning envelopes to you. Then it sends only this ciphertext in a request signed with your identity signing key.
- **Relay side** (`relay/legacy-core.mjs`, one Durable Object per owner key id, with an alarm):
  - Every time you open the app, it sends a signed heartbeat (at most once an hour). The relay checks the heartbeat against your registered key, and the timer starts over.
  - Warnings go to your own mailbox 7 days and 1 day before the release.
  - At the deadline, the relay posts each heir's ciphertext to that heir's mailbox and then forgets it.
  - You can edit or cancel at any time with a signed request.
  - Old or replayed requests are refused (timestamps must increase and be within ±10 min).
  - Limits: 60 owner requests a day per key and 200 a day per network, at most 3 packages of 64 KB each.
- **Heir side.** The package shows up as a card in **Inbox**. The heir reads the message and, if you included vault access, checks the vault balance or withdraws everything to their own wallet through the normal vault-withdraw flow.

**Honest caveats:**
- **It depends on the relay.** If the ValkNet relay is down, deleted or reset, nothing is released. The relay operator, currently the ValkNet author, could also release a package early or never release it. The operator still cannot read it.
- **Devnet only. Not independently audited.** Do not rely on it for real assets or real wills.
- **Heirs need a ValkNet account,** must be in your contacts, and must open the app within 14 days after the release (the relay's mailbox TTL).
- **Vault access means a copy of your ValkNet secret.** With it an heir can move your vault funds and read your chats. If you were only away and come back after a release, your heirs already have that copy, so move your funds to a new vault.
- **The vault snapshot can go stale.** The vault key position is taken when you save. The heir's app looks for the current position on chain, but if you have a spend that was signed and never landed, the heir's withdrawal could reuse that one-time key.
- **The heartbeat only proves your device opened the app.** A stolen unlocked device also resets the timer.

Next steps: group legacy with a threshold of heirs, vault-only handover without sharing the full identity secret, and independent relays holding copies.

## Протокол

### Рунический алфавит (32 руны = ровно 5 бит на руну)
`ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ` (24 руны Старшего Футарка) + `ᚪᚫᚣᛠᛡᛢᛣᛤ` (8 рун Футорка) — это lossless Base32 без паддинга.
Декодер строгий: чужой символ или ненулевой хвост → ошибка. Разделитель — `᛫`.

| Объект | Формат |
|---|---|
| Адрес узла | `valk:` + руны(публичный ключ X25519, 32 байта) + `᛫` + руны(контрольная сумма, 2 байта) |
| Секретный ключ | `valk-sk:` + руны(32 байта) + `᛫` + руны(чексумма) |
| Пакет | `ᚹᚨᛚᚲ` + руны(кадр) + `᛫` + руны(SHA-256(кадр)[:4]) |
| Луковый пакет | `ᛚᚢᚲ` + руны(кадр фиксированного размера) + `᛫` + руны(чексумма) |
| ⚛ PQ-адрес | `valk-pq:` + руны(X25519 32 Б ‖ ML-KEM-768 ek 1184 Б) + `᛫` + руны(чексумма 4 Б) — 1962 руны |
| ⚛ PQ-пакет (v3) | `ᛩᚹᚨᛚᚲ` + руны(`0x03 ‖ E ‖ ct ML-KEM 1088 Б ‖ AEAD…`) — 1697 Б, 2729 рун |
| ⚛ PQ-лук | `ᛩᛚᚢᚲ` + руны(4 гибридных слоя, 7661 Б, одинаково на каждом хопе) |

Контрольная сумма ловит опечатки/порчу без ключей (её проверяют и ретрансляторы). **Защиту от подделки обеспечивает AEAD**, а не контрольная сумма.

### Криптография (`src/crypto.js`)
Два слоя, «запечатанный отправитель» (sealed sender) — ретранслятор не видит ни текста, ни отправителя:

```
e — эфемерный X25519 на каждое сообщение;  R — ключ получателя;  S — ключ отправителя
слой B:  kB = HKDF-SHA256( DH(e,R) ‖ DH(S,R) ) → ChaCha20-Poly1305(pad(сообщение))   — конфиденциальность + аутентификация отправителя
слой A:  kA = HKDF-SHA256( DH(e,R) )           → ChaCha20-Poly1305(S ‖ слой B)   — прячет отправителя
кадр  =  версия(1) ‖ e(32) ‖ слой A
AAD   =  версия ‖ e ‖ R  (подмена адресата ломает тег)
```
Ключ и nonce (44 байта) выводятся HKDF из соли `e‖R`; ключ уникален для каждого сообщения → повтор nonce невозможен.
Отклоняется вырожденный DH (слабые точки).

**Padding:** `pad(m) = receipt(16) ‖ len(4) ‖ m ‖ нули` до кратного 512 байт — пакеты для 5 и для 200 символов (даже кириллицей) имеют **одинаковое число рун** (987). `receipt` — секрет квитанции доставки, его видит только получатель (нужен для оплаты ретрансляторов).

### ⚛ Постквантовый режим v2-PQ (`src/pq.js`, `src/mlkem768.js`)
```
ss_x = X25519(e, X_R);   (ct, ss_m) = ML-KEM-768.Encaps(ek_R)
ss   = HKDF-SHA256( ss_x ‖ ss_m,  salt = X_R ‖ SHA3-256(ek_R),  info = "ValkNet-PQ-v2-X25519-MLKEM768" ‖ ct ‖ E )
```
Ключ ML-KEM-768 выводится из того же `valk-sk` (бэкапы не меняются). PQ работает для прямых пакетов (`encryptPQ`/`decryptPQ`,
`openAnyPacket`), 4-хоповых луков (`onionEncrypt` с `valk-pq:` адресами — гибрид на **каждом** слое, подмена → отказ → слэшинг)
и стелс-чеков (`valk-stealth-pq:` — одноразовый ключ Solana выводится из гибридного секрета). Подписи Solana (Ed25519) остаются
схемой L1 Solana. Все форматы и размеры — в [`POST_QUANTUM.md`](POST_QUANTUM.md).

### Луковая маршрутизация (`src/onion.js`)
```
onionEncrypt(text, senderPriv, recipientPub, [relay1Pub, relay2Pub], {vouchers}) -> { onion: 'ᛚᚢᚲ…' }
peelOnionLayer(onion, myPriv) -> { type:'forward', next:'valk:…', onion } | { type:'deliver', frame }
```
- Ядро — обычный пакет для получателя (sealed sender + padding); поверх — слой на каждый узел пути: `e(32) ‖ ChaCha20-Poly1305(тип ‖ следующий_хоп ‖ длина ‖ ваучер(320) ‖ вложенный_лук)`, ключ = HKDF(X25519(e, ключ_узла)), новый `e` на каждый слой.
- **Фиксированный размер на каждом хопе**: W = 4·403 + |ядро| байт (3565 рун для коротких сообщений) — при 0, 1, 2 или 3 ретрансляторах. Сняв слой, узел дописывает случайный хвост, поэтому пакет не «худеет» по пути. Свой слой узел находит пробным AEAD-открытием (тег сходится только на верной длине).
- **Слепота**: Heimdall видит «от Odin → дальше Loki», Loki — «от Heimdall → дальше Freya». Никто не знает и отправителя, и получателя; текст видит только Freya. `id` конверта меняется на каждом хопе — сквозного идентификатора нет.
- Подмена любой руны: без пересчёта чексуммы — пакет отбрасывает уже ретранслятор, с пересчётом — следующий слой не откроется (AEAD), получатель отвергает пакет и сообщает о соседе → слэшинг.

### Токен VALK в сети (`src/token.js`)
- Леджер «Вальгалла» (в демо — общий объект процесса; дальше — программа Solana): балансы, стейки, ожидающие заявки, сожжённое, казна.
- **Анонимные ваучеры**: отправитель «покупает» ваучеры по 1 VALK — леджер подписывает их **вслепую** (RSA-2048 FDH, схема Чаума), поэтому, когда ретранслятор предъявляет ваучер, леджер не может связать его с отправителем. Ваучер (320 байт) лежит внутри слоя конкретного ретранслятора — другие его не видят. Повторное предъявление отклоняется.
- Ретранслятор предъявляет ваучер → заявка ждёт; получатель расшифровал → раскрывает `receipt` → все честные хопы получают **+1 VALK**.
- Получил испорченный пакет → узел сообщает о соседе → **слэшинг 10 VALK** из стейка (в казну). Заявки без доставки через 15 с **сгорают**.
- Демо-стартовые значения: Odin 100, Freya 100, Heimdall и Loki — 10 на балансе + 50 в стейке.

API:
```js
encrypt(plaintext, senderPriv, recipientPub) -> runicPacket
decrypt(runicPacket, recipientPriv, senderPub) -> plaintext   // senderPub можно не указывать
openPacket(runicPacket, recipientPriv) -> { sender, plaintext }
```
Ключи принимаются как `Buffer` или как руническая строка (`valk:…`, `valk-sk:…`).

### Сеть (`src/node.js`)
Узел = HTTP-сервер: `GET /info`, `POST /peers` (взаимный пиринг), `POST /relay` (конверт `{id,to,packet,ttl,hops}`), `POST /send` (только localhost), `GET /inbox`, `GET /events` (SSE).
Маршрутизация: если получатель — прямой сосед, шлём ему; иначе flood по соседям, которых нет в `hops`; дедупликация по `id`, TTL = 8.
**Ретранслятор знает только**: адрес получателя, руническую строку, id и список хопов. Расшифровать не может — тесты это проверяют. Мусорные пакеты (битая чексумма/формат) отбрасываются.

## CLI

```
valknet keygen [--name Имя] [--out alice.json]
valknet pq-address --key alice.json                         # ⚛ valk-pq:… (X25519 + ML-KEM-768)
valknet encrypt --key alice.json --to valk-pq:… "Привет"   # ⚛ постквантовый пакет ᛩᚹᚨᛚᚲ…
valknet encrypt --key alice.json --to valk:ᚠ… "Привет"     # → рунический пакет
valknet decrypt --key bob.json [--from valk:…] <пакет>       # без --from покажет отправителя
valknet node --name Odin --port 7801 [--key odin.json] [--peer http://127.0.0.1:7802]
valknet send --node http://127.0.0.1:7801 --to valk:… "Привет"
valknet send --node http://127.0.0.1:7801 --to valk:… --onion --via valk:ᚺ…,valk:ᛚ… "Тайно"
valknet peer --node http://127.0.0.1:7801 --url http://127.0.0.1:7802
valknet demo [--port 7742]
valknet stealth meta|create|seal|balance|fund|open|claim …   # стелс-переводы VALK, см. STEALTH.md
```
Запуск без установки: `node bin/valknet.js …` (или `npm link` → `valknet …`).

## Дашборд (http://localhost:7742)
Цепочка **Odin → Heimdall → Loki → Freya** (Odin и Freya напрямую не знакомы). Переключатель **«Обычный / 🧅 Луковый (анонимный)»**, балансы и стейки VALK на каждом узле, анимация пакета (с числом рун), карточки «что видит каждый узел» (откуда/куда, скрыт ли отправитель/получатель, размер в рунах, сырые руны), таблица леджера и лента наград/слэшинга, кнопки «Loki пытается расшифровать», «Тест размера: 5 vs 200 символов» и режим «злой Loki».
> Демо-хаб хранит приватные ключи узлов в `data/*.key.json` (в `.gitignore`) — только для демонстрации. Скриншот: `node tools/screenshot.mjs` → `preview.png`.
> Шрифт Noto Sans Runic (SIL OFL) лежит в `public/fonts/`.

## Playground в браузере — `playground/index.html`

**Открыть онлайн:** https://valknet-playground.valknet.workers.dev/  
(Постоянный HTTPS-адрес, `Content-Type: text/html`, Cloudflare Workers (`workers.dev`), бесплатно, без срока действия. Внутри — постквантовый гибрид `X25519 + ML-KEM-768` · FIPS 203, всё работает в браузере без сервера. Исходник всегда в этом репозитории.)

Один файл, ноль зависимостей, без сервера: открой в браузере (или выложи на любой статический хостинг).
Создаёт `valk:…`-личность, шифрует текст в руны (`ᚹᚨᛚᚲ…᛫…`), делает ссылку `#valk=…` и расшифровывает ваш пакет.
Протокол тот же, что в `src/crypto.js` (X25519 + HKDF-SHA256 + ChaCha20-Poly1305, padding 512 Б) — пакет из браузера
открывается в CLI и наоборот (проверяет `node tools/playground-test.mjs` в headless Chrome). RU/EN переключатель, мини-демо 4-хоповой луковой маршрутизации.
Вкладка **ᛋ Стелс-перевод VALK / Stealth VALK**: мета-адрес, одноразовый адрес Solana + луковый чек (в т.ч. через 4 узла), живой баланс devnet по публичному RPC, восстановление адреса из рун. Ed25519/SHA-512/Base58 реализованы в браузере на BigInt и сверяются с Node (`tools/playground-test.mjs`).
**⚛ Post-Quantum Hybrid (`X25519 + ML-KEM-768` · FIPS 203)** — бейдж в шапке и переключатель (включён по умолчанию) во вкладках шифратора и стелс-чеков: PQ-адрес `valk-pq:…`, генерация ключей ML-KEM-768, инкапсуляция и шифрование в руны выполняются **прямо в браузере** (встроенный `src/mlkem768.js`, `node tools/build-playground.mjs`). Headless Chrome проверяет, что PQ-адрес из браузера совпадает с Node/OpenSSL байт-в-байт, а PQ-пакеты и PQ-стелс-чеки открываются в обе стороны.
Ограничение: JS-реализация не constant-time и не аудирована — это учебный playground.

## Приложение ValkNet (PWA, devnet alpha) — `app/`

**Safety runes (Dec 6).** In a chat, both people see the same 20 Elder Futhark runes derived from their X25519 + ML-KEM-768 public keys (SHA-256 over the sorted keys with tag `valknet-rune-fp-v1`, then unbiased base-24; ≈91.7 bits). Compare them in person or over another channel — if they match, nobody is in the middle. Encryption itself is unchanged; this is only a Signal-style safety number. You can mark a contact as verified. Your own runes are also shown under the invite QR and in Backup.

**UX v2 (Dec 5).** First-run "How it works" (4 steps) and a progress checklist; plain-English labels with "?" tips (auto-translate friendly); empty states; "Try it on myself" (private payment + chat to self) so a solo newcomer can see everything work. New: **free test tokens with no SOL needed** (the faucet is fee payer and pays ATA rent, plus a ~0.0055 SOL drip; client rebuilds and checks the message before submit; capped 25 sponsored claims/day, falls back to the user-pays path); **invite links** `#c=<id>&n=<name>` (one tap: vault + tokens + chat opened); **payment-request links** `#pay=<id>&a=<amount>&m=<memo>&n=<name>` (prefills the private send form). Live e2e: `node tools/app-ux-e2e.mjs` (results in `app/DEVNET_E2E.md`).

**Открыть:** https://valknet-app.valknet.workers.dev/ — ставится на телефон/компьютер из браузера («Установить приложение» / «На экран Домой»).
Некастодиальное: ключи создаются и хранятся только на устройстве (localStorage), сеть — **только Solana devnet**.
- **Кошелёк:** создание/импорт (Base58 Phantom, JSON solana-keygen, бэкап), балансы SOL/VALK, запрос devnet SOL (публичный RPC-кран devnet закрыт — ссылка на faucet.solana.com), адрес + стелс мета-адрес/QR, отправка VALK публично и **стелс-переводом** (одноразовый адрес из `valk-stealth-pq:` + «газ» для клейма), сканирование входящих стелс-чеков и клейм на свой кошелёк. Транзакции собираются и подписываются (Ed25519) в браузере.
- **Чат:** контакт = PQ стелс мета-адрес (один и тот же для чата и платежей), ссылка `#c=<id>` + QR, сообщения — sealed-sender пакеты `X25519 + ML-KEM-768` (`ᛩᚹᚨᛚᚲ…`, padding 512 Б).
- **Relay:** Cloudflare Worker + Durable Object, хранит **только шифртекст** рун по 128-битному id ящика (SHA-256 от ключа маршрута), TTL 14 дней; каталог контактов `/api/dir` самоудостоверяющий (id = SHA-256 мета-адреса), отправитель сверяется с ключом, которым запечатан пакет. Луковая маршрутизация в приложении пока не используется.
- **PWA:** manifest, service worker (офлайн-оболочка), иконки Valknut, Google Translate по запросу (скрипт грузится только при выборе языка).

Сборка `npm run app:build` (ядро `app/core.js` = тот же браузерный код, что в playground, ML-KEM-768 вставляется из `src/mlkem768.js`), локально `npm run app:local` (in-memory Durable Object), UI в headless Chrome `node tools/app-ui-check.mjs <url> <prefix> --mobile`, живой devnet e2e `node tools/app-devnet-e2e.mjs --payer <keypair.json> [--mint <Token-2022>]` (результаты — `app/DEVNET_E2E.md`). Тесты `test/app.test.js`: совместимость ядра с `src/*` (PQ-пакеты в обе стороны, стелс PQ/классика, ATA и подписанные транзакции байт-в-байт, Ed25519 против `node:crypto`), relay хранит только шифртекст, PWA-ассеты.

## Токен on-chain — `token/`
- `TOKENOMICS.md` — 100 000 000 VALK, распределение, полезность, риски.
- `create-valk-solana.sh` + `solana-spl-launch.md` — выпуск на Solana (Token-2022 + метаданные), **по умолчанию dry-run**; эмиссия уходит в Phantom, mint отключается. Стоимость ≈ 0.008–0.01 SOL.
- `ValkToken.sol` (+ `ValkToken.abi.json`, `README-EVM.md`) — ERC-20 на OpenZeppelin v5: фиксированная эмиссия, burn, permit, без mint/owner. Компиляция проверена solc 0.8.28.
- `valk-metadata.json`, `valk-logo.svg/png` — метаданные и логотип.

## Стелс-переводы VALK — `STEALTH.md`

Анонимные одноразовые адреса Solana (X25519 → HKDF → Ed25519) + рунический луковый чек через `Odin → Heimdall → Loki → Freya`: `src/stealth.js`, `src/solana-stealth.js` (devnet, чистый `fetch`), CLI `valknet stealth …`, вкладка **Stealth VALK** в playground. Есть живые devnet-транзакции (перевод + клейм) и честный разбор, что скрыто, а что нет (отправитель знает одноразовый ключ; полная приватность отправителя требует релеера/пула).

## Продвижение — `MARKETING.md`
План запуска без бюджета (плейграунд «зашифруй секрет рунами», площадки, метрики) и готовые посты для X/Telegram/Habr. **Ничего не публикуется автоматически.**

## Тесты (`npm test`, 177)
`mlkem768` — SHA3/SHAKE против `node:crypto`, размеры FIPS 203 (1184/2400/1088/32), round-trip, неявный отказ `J(z‖c)`, проверки входов, **сверка с OpenSSL байт-в-байт** (KeyGen из seed, Encaps/Decaps в обе стороны, значение отказа).
`pq` — формула комбинатора, PQ-пакеты на нативном и JS-бэкенде, кросс-бэкенд, подмена любого байта, padding, обратная совместимость v1, **PQ-лук Odin→Heimdall→Loki→Freya** (постоянный размер, слепота) и **подмена → слэшинг VALK**.
`playground` — встроенный в HTML ML-KEM-768 совпадает с `src/mlkem768.js` и исполняется изолированно.
`runes` — lossless-кодирование, строгий декодер, чексумма.
`crypto` — roundtrip, чужой ключ, sealed sender, подмена отправителя, замена любой руны, AEAD при пересчитанной чексумме.
`onion` — **padding 5 vs 200 символов**, одинаковый размер при 0–3 ретрансляторах, снятие слоёв Odin→Heimdall→Loki→Freya, **слепота** (Heimdall не видит Freya, Loki не видит Odin, текст не виден никому), подмена в луке, ваучеры только своему узлу.
`token` — награда за доставку, двойная трата, подделка, слепота подписи, слэшинг и сжигание.
`stealth` / `solana-stealth` / `stealth-cli` — Base58, вектор RFC 8032, мета-адрес, несвязываемость адресов, чек и лимиты, сквозной лук Odin→Heimdall→Loki→Freya, фиксированный размер, подделка чека, сборка/подпись Solana-транзакций, ATA/PDA (адрес Phantom ATA сверен с ончейном), `sweep`, готовые команды `spl-token`/`solana`, CLI end-to-end.
`network` — реальные HTTP-узлы, злой ретранслятор, хаб с 4 узлами: награды в обоих режимах и **слэшинг злого Loki** в луковом — в том числе в **PQ-луке** (`pq: true`).
`stealth` (PQ) — мета-адрес `valk-stealth-pq:`, вывод ключа только из гибридного секрета, чек 250 VALK через PQ-лук, подмена, защита от понижения; `stealth-cli` — PQ end-to-end через CLI.

## Ограничения (честно)
- Луковый формат упрощён по сравнению со Sphinx: узел узнаёт свою позицию в цепочке (по длине своего слоя); нет cover-трафика и задержек — возможна корреляция по времени.
- Первый ретранслятор знает соседа-отправителя (но не может доказать, что тот — автор), последний — соседа-получателя.
- Слэшинг доверяет жалобе соседа (без криптографического доказательства); леджер в демо — один процесс.
- Транспорт — HTTP на localhost; для интернета нужен TLS/Noise, NAT traversal, DHT. Аудита не было.
- PQ-защита покрывает обмен ключами ValkNet; в приложении каждый конверт подписан гибридно Ed25519 + ML-DSA-65 (ключ закрепляется при первом сообщении, руны безопасности v2). Средства в **квантовом хранилище** (WinterWallet PDA, подписи Винтерница) защищены; обычный кошелёк, плательщик комиссии и классические стелс-адреса — Ed25519 (L1 Solana), не квантово-устойчивы. Подписанные конверты крупнее (~30 КБ). См. [`PQ_VAULT.md`](PQ_VAULT.md).

## Куда развивать
1. **Настоящий интернет-P2P**: DHT (Kademlia) для поиска пиров, WebSocket/QUIC-транспорт, NAT traversal (libp2p), bootstrap-узлы.
2. **Полноценный Sphinx**: скрыть позицию узла в цепочке, cover-трафик, случайные задержки (mixnet).
3. **VALK on-chain**: перенести леджер в программу Solana (проверка квитанций и слепых ваучеров), доказуемый слэшинг.
4. **Telegram Mini App / Web**: клиент с ключом в браузере (WebCrypto X25519), адреса-QR, контакты по `valk:`-адресам.
5. **Рунические контракты**: опкоды = руны Футарка, легковесная VM поверх сети.
6. **Офлайн-доставка**: store-and-forward у ретрансляторов (шифртекст с TTL), push-уведомления.

## Contributing

Bug reports, technical review, and small patches are welcome. Start with issues labeled [`good first issue`](https://github.com/ekzege-tech/valknet/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22). Please read [`CONTRIBUTING.md`](CONTRIBUTING.md). Please do not open issues or PRs that are only about token price, listings, or promotion.
