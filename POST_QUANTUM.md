# ⚛ ValkNet v2-PQ — постквантовый гибрид `X25519 + ML-KEM-768` (NIST FIPS 203)

**Коротко.** Сообщения, луковые слои и вывод одноразовых стелс-ключей ValkNet теперь защищены гибридным обменом ключами
`X25519 + ML-KEM-768` → `HKDF-SHA256` → `ChaCha20-Poly1305`. Противник, который **сегодня** записывает рунические пакеты,
чтобы **завтра** расшифровать их квантовым компьютером («harvest now, decrypt later»), должен сломать **и** X25519, **и** ML-KEM-768.

> Честно о границах: постквантовая защита касается **обмена ключами ValkNet** (сообщения, луковые слои, вывод стелс-ключа).
> Ончейн-подписи Solana — это **Ed25519**, собственная схема подписей L1 Solana. Они остаются классическими, пока Solana не обновит
> подписи на уровне L1. Сам перевод в Solana (сумма, mint, одноразовый адрес) по-прежнему публичен — см. `STEALTH.md`.
> Реализация не аудирована; JS-код не гарантирует постоянное время исполнения.

## Почему гибрид
- `X25519` ломается алгоритмом Шора на достаточно большом квантовом компьютере.
- `ChaCha20-Poly1305` (256-битный ключ) и `SHA-256`/`HKDF` квантово-устойчивы (Гровер лишь вдвое сокращает стойкость → ~128 бит).
- `ML-KEM-768` (Kyber, стандарт **NIST FIPS 203**, 2024) — решётчатый KEM, уровень безопасности NIST 3.
- Гибрид (как X-Wing / TLS `X25519MLKEM768`) остаётся стойким, если сломан **любой один** из двух компонентов.

## Ключи и адреса
Из одного секрета `valk-sk:…` (32 байта) детерминированно выводятся оба ключа — менять бэкапы не нужно:

```
x25519Secret = valk-sk                                     (адрес valk:… прежний)
mlkemSeed    = HKDF-SHA256(valk-sk, salt = "", info = "valknet/pq/v2/ml-kem-768/seed", L = 64) = d ‖ z
(ek, dk)     = ML-KEM-768.KeyGen_internal(d, z)              (FIPS 203, алг. 16)
PQ-адрес     = "valk-pq:" + руны( X25519_pub(32) ‖ ek(1184) ) + "᛫" + руны(чексумма 4 Б)     → 1962 руны
```

## Гибридный KEM (комбинатор)
```
e ← X25519,  E = e·G,   ss_x = X25519(e, X_R)
(ct, ss_m) ← ML-KEM-768.Encaps(ek_R)
ss = HKDF-SHA256( ikm  = ss_x ‖ ss_m,
                  salt = X_R ‖ SHA3-256(ek_R),
                  info = "ValkNet-PQ-v2-X25519-MLKEM768" ‖ ct ‖ E,   L = 32 )
```
Секрет привязан к шифртексту ML-KEM, эфемерному ключу X25519 и обоим ключам получателя → части нельзя «пересадить» в другой пакет.
(HKDF реализован через HMAC-SHA256 по RFC 5869: `info` длиннее 1024 байт — лимита `hkdfSync` в Node.)

## Форматы на проводе (точные размеры)
| Объект | Сигнатура | Содержимое | Размер |
|---|---|---|---|
| ML-KEM-768 | — | ek / dk / ct / ss | **1184 / 2400 / 1088 / 32 Б** |
| PQ-адрес | `valk-pq:` | X25519(32) ‖ ek(1184) | 1216 Б → **1962 руны** |
| PQ-пакет (версия 3) | `ᛩᚹᚨᛚᚲ` | `0x03 ‖ E(32) ‖ ct(1088) ‖ AEAD_A( S(32) ‖ AEAD_B(pad) )` | **1697 Б → 2729 рун** (сообщение до 492 Б) |
| PQ-лук | `ᛩᛚᚢᚲ` | 4 слоя по `E(32) ‖ ct(1088) ‖ AEAD(…)`, шаг 1491 Б + ядро | **7661 Б → 12 270 рун**, одинаково на каждом хопе |
| PQ мета-адрес стелс | `valk-stealth-pq:` | route(X25519 ‖ ek) ‖ scan(X25519 ‖ ek) | 2432 Б → **3916 рун** |
| PQ стелс-чек в луке | `ᛩᛚᚢᚲ` | чек всегда 4 × 512 Б | **9197 Б → 14 728 рун** |

Для сравнения v1 (только X25519): пакет 609 Б / 987 рун, лук 2221 Б / 3565 рун.

PQ-пакет:
```
header = 0x03 ‖ E ‖ ct                AAD = header ‖ X_R          salt = E ‖ X_R
kA = HKDF(ss,             salt, "valknet/pq/v2/A")  → ChaCha20-Poly1305( S ‖ слой B )      — прячет отправителя
kB = HKDF(ss ‖ DH(S,X_R), salt, "valknet/pq/v2/B")  → ChaCha20-Poly1305( pad(сообщение) ) — текст + аутентификация отправителя
```
Конфиденциальность — постквантовая (гибрид). Аутентификация отправителя — статический `DH(S, R)` (как в v1): квантовый противник
в будущем не сможет задним числом прочитать текст, а подделка отправителя потребовала бы взлома X25519 **в реальном времени**.

## 4-хоповый PQ-лук (`src/onion.js`)
Каждый слой `Odin → Heimdall → Loki → Freya` несёт собственную гибридную инкапсуляцию; ключ слоя
`HKDF(ss_layer, E ‖ X_node, "valknet/onion/pq/v2")`. Размер фиксирован (недостающее добивается случайными байтами),
«следующий хоп» внутри слоя — 32-байтный идентификатор X25519 (`valk:…`). Подмена **любого** байта слоя — включая шифртекст
ML-KEM — даёт неявный отказ ML-KEM → другой секрет → AEAD не сходится → получатель/узел отклоняет пакет и жалуется на
соседа → **слэшинг 10 VALK** (`src/token.js`). Это покрыто тестами и в библиотеке, и на живых HTTP-узлах демо-хаба (`pq: true`).

## Стелс-чеки VALK (`src/stealth.js`)
```
отправитель:  (E, ct, ss) = HybridEncaps(scan_R);  seed = HKDF-SHA256(ss, salt = E ‖ scanX, "valknet/stealth/pq/v2/ed25519-seed")
              seed → Ed25519 → одноразовый адрес Solana
получатель:   ss = HybridDecaps(scanSecret, E, ct) → тот же seed
чек (v2):     {"v":2,"k":"valk-stealth/2-pq","e":E,"q":ct(base64url),"a":адрес,…}  внутри PQ-пакета внутри PQ-лука
```
Квантовый противник, записавший руны, позже **не** выведет одноразовый ключ: для этого нужны и X25519, и ML-KEM-768.
PQ-чек, вложенный в классический пакет, получатель отвергает (защита от понижения).

## ML-KEM-768: нативно и в чистом JS
- **Node ≥ 24 (OpenSSL 3.5+)**: `crypto.generateKeyPairSync('ml-kem-768')`, `crypto.encapsulate`, `crypto.decapsulate` доступны
  (проверено на Node v24.22.1 / OpenSSL 3.5.9) — `src/pq.js` использует их по умолчанию (ключ импортируется из 64-байтного seed в PKCS#8).
- **`src/mlkem768.js`** — собственная реализация FIPS 203 на чистом JS (Keccak/SHA3/SHAKE, NTT, K-PKE, Encaps/Decaps с неявным
  отказом, проверки входов §7), ~300 строк, ноль зависимостей. Тот же файл встроен в `playground/index.html`
  (`node tools/build-playground.mjs`) — **ML-KEM-768 работает прямо в браузере, без сервера**.
- Проверка (`test/mlkem768.test.js`, `test/pq.test.js`): SHA3/SHAKE против `node:crypto`; ek из одного seed **байт-в-байт** совпадает с
  OpenSSL; Encaps(JS)→Decaps(OpenSSL) и Encaps(OpenSSL)→Decaps(JS); значение неявного отказа на подменённых шифртекстах совпадает
  с OpenSSL байт-в-байт и равно `J(z ‖ c)`; все тесты гоняются и на нативном, и на JS-бэкенде (`VALKNET_MLKEM=js npm test`).
- Браузер ⇄ Node проверяет `node tools/playground-test.mjs` (headless Chrome): PQ-адрес из браузера == Node/OpenSSL, пакеты и
  стелс-чеки ходят в обе стороны.

## API
```js
import { pqAddressFromSecret, encryptPQ, decryptPQ, openPacketPQ, openAnyPacket, hybridEncapsulate, hybridDecapsulate } from './src/pq.js';
import { onionEncrypt /* valk-pq: → PQ-лук автоматически */, onionEncryptPQ, peelOnionLayer } from './src/onion.js';
import { stealthMetaAddressPQ, createStealthPayment /* valk-stealth-pq: → PQ */, openStealthPayment } from './src/stealth.js';

const pq = pqAddressFromSecret(freyaSecret);          // valk-pq:…
const packet = encryptPQ('Привет', odinSecret, pq);   // ᛩᚹᚨᛚᚲ…
decryptPQ(packet, freyaSecret);                        // 'Привет'
```
CLI: `valknet pq-address --key me.json`, `valknet encrypt --to valk-pq:…` (PQ автоматически), `valknet decrypt` (v1/PQ автоматически),
`valknet stealth meta --pq`, `valknet stealth create --to valk-stealth-pq:… --via valk-pq:…`.

Обратная совместимость: v1 API (`encrypt`/`openPacket`, `valk:`, `ᚹᚨᛚᚲ`, `ᛚᚢᚲ`, `valk-stealth:`) не изменён, все прежние тесты проходят.

## Update 2026-12-06: quantum vault + hybrid signatures

- **Funds:** stealth VALK can now land in a WinterWallet PDA guarded by Winternitz one-time signatures (SHA-256) instead of a
  one-time Ed25519 address. Spending needs a hash-based signature verified on-chain; the PDA has no private key. Default in the app.
- **Sender authentication:** every chat/cheque envelope carries a hybrid Ed25519 + ML-DSA-65 (FIPS 204) signature over
  sender key ‖ recipient key ‖ body; the signing key is pinned on first use, and safety runes v2 cover both parties' signing keys.
  The earlier note that sender authentication is static X25519 only is superseded for the app.
- **Relay registry:** signed with Ed25519 + ML-DSA-65; the app pins the ML-DSA key hash.
- **Still Ed25519:** regular wallets, fee payers, classic stealth addresses, relay receipts — Solana L1 verifies only Ed25519.

Full design, key schedule, devnet transactions and limits: [`PQ_VAULT.md`](PQ_VAULT.md).

