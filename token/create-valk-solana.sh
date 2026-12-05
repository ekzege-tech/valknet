#!/usr/bin/env bash
# ᚹᚨᛚᚲ  Выпуск токена VALK на Solana (Token-2022 + встроенные метаданные).
#
# ПО УМОЛЧАНИЮ — DRY-RUN: только печатает команды, ничего не отправляет и не тратит.
#   ./create-valk-solana.sh                          # dry-run, devnet
#   ./create-valk-solana.sh --network devnet --execute   # реально на devnet (бесплатно, airdrop)
#   ./create-valk-solana.sh --network mainnet --execute  # реально на mainnet: потребует ввести YES-MAINNET
#
# Требуется: Solana CLI (solana, spl-token, solana-keygen) — https://solana.com/docs/intro/installation
# Плательщик комиссий = CLI-кошелёк (~/.config/solana/id.json). Вся эмиссия в конце переводится в Phantom.
set -euo pipefail

NETWORK="devnet"
EXECUTE=0
PHANTOM="${PHANTOM:-Cb6Fj9CXnnLoXbkSwb35s7iweHM33n5KfXq1JxiD7dW8}"   # кошелёк Николая (Phantom)
NAME="ValkNet"
SYMBOL="VALK"
DECIMALS=9
SUPPLY=100000000
METADATA_URI="${METADATA_URI:-https://raw.githubusercontent.com/ekzege-tech/valknet/main/token/valk-metadata.json}"
MINT_KEYPAIR="${MINT_KEYPAIR:-./valk-mint-keypair.json}"
TOKEN_2022="TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --network) NETWORK="$2"; shift 2 ;;
    --execute) EXECUTE=1; shift ;;
    --uri) METADATA_URI="$2"; shift 2 ;;
    -h|--help) sed -n '2,12p' "$0"; exit 0 ;;
    *) echo "неизвестный аргумент: $1"; exit 1 ;;
  esac
done

case "$NETWORK" in
  devnet)  RPC="https://api.devnet.solana.com" ;;
  mainnet) RPC="https://api.mainnet-beta.solana.com" ;;
  *) echo "network: devnet | mainnet"; exit 1 ;;
esac

run() {
  echo "  \$ $*"
  if [[ $EXECUTE -eq 1 ]]; then "$@"; fi
}

echo "ᚹᚨᛚᚲ  VALK на Solana · сеть: $NETWORK · режим: $([[ $EXECUTE -eq 1 ]] && echo 'ИСПОЛНЕНИЕ' || echo 'DRY-RUN (ничего не отправляется)')"
echo "    получатель эмиссии (Phantom): $PHANTOM"
echo "    метаданные: $METADATA_URI"
echo

if [[ $EXECUTE -eq 1 ]]; then
  command -v spl-token >/dev/null || { echo "нет spl-token — установите Solana CLI"; exit 1; }
  if [[ "$METADATA_URI" == *"<USER>"* ]]; then echo "укажите реальный --uri для valk-metadata.json"; exit 1; fi
  if [[ "$NETWORK" == "mainnet" ]]; then
    echo "⚠  MAINNET: будут потрачены реальные SOL (~0.01–0.02 SOL). Действие необратимо."
    read -r -p "Введите YES-MAINNET для продолжения: " ok
    [[ "$ok" == "YES-MAINNET" ]] || { echo "отменено"; exit 1; }
  fi
fi

echo "0) Настройка сети и проверка баланса плательщика"
run solana config set --url "$RPC"
run solana address
run solana balance
if [[ "$NETWORK" == "devnet" ]]; then run solana airdrop 1 || true; fi

echo "1) Адрес минта (можно «красивый»: solana-keygen grind --starts-with VLK:1 — займёт время)"
if [[ ! -f "$MINT_KEYPAIR" ]]; then run solana-keygen new --no-bip39-passphrase --silent -o "$MINT_KEYPAIR"; fi
MINT="$([[ $EXECUTE -eq 1 ]] && solana-keygen pubkey "$MINT_KEYPAIR" || echo '<MINT_ADDRESS>')"
echo "    MINT = $MINT"

echo "2) Создать минт Token-2022 с метаданными (без freeze-authority)"
run spl-token create-token --program-id "$TOKEN_2022" --enable-metadata --decimals "$DECIMALS" "$MINT_KEYPAIR"

echo "3) Записать имя, тикер и ссылку на JSON-метаданные (логотип, описание)"
run spl-token initialize-metadata "$MINT" "$NAME" "$SYMBOL" "$METADATA_URI"

echo "4) Создать счёт и выпустить всю эмиссию: $SUPPLY $SYMBOL"
run spl-token create-account "$MINT"
run spl-token mint "$MINT" "$SUPPLY"

echo "5) Перевести всю эмиссию в Phantom"
run spl-token transfer "$MINT" "$SUPPLY" "$PHANTOM" --fund-recipient --allow-unfunded-recipient

echo "6) Навсегда отключить выпуск (фиксированная эмиссия — главное доверие к токену)"
run spl-token authorize "$MINT" mint --disable

echo "7) Проверка"
run spl-token display "$MINT"
run spl-token supply "$MINT"

echo
echo "Готово. Explorer: https://explorer.solana.com/address/$MINT$([[ $NETWORK == devnet ]] && echo '?cluster=devnet')"
echo "Опционально позже (когда логотип/описание финальные): заморозить метаданные — spl-token authorize $MINT metadata --disable (проверьте spl-token authorize --help)"
