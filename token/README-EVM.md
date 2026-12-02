# VALK на EVM (Base / Polygon / Ethereum)

Контракт: [`ValkToken.sol`](ValkToken.sol) — OpenZeppelin v5 `ERC20 + ERC20Burnable + ERC20Permit`.
Скомпилирован solc 0.8.28 (оптимизатор 200, evm cancun) без ошибок и предупреждений; ABI — `ValkToken.abi.json`.
В ABI нет `mint`, `owner`, `pause`, `blacklist` — только стандарт ERC-20 + `burn/burnFrom` + `permit`.

## Деплой (сначала тестнет!)
**Remix (проще всего):** remix.ethereum.org → вставить `ValkToken.sol` → Compile 0.8.28 → Deploy через «Injected Provider» (MetaMask/Rabby; Phantom тоже поддерживает Base/Ethereum) → аргумент `treasury` = ваш EVM-адрес или Safe-мультисиг.

**Foundry:**
```bash
forge init valk && cd valk && forge install OpenZeppelin/openzeppelin-contracts
cp ../ValkToken.sol src/
forge create src/ValkToken.sol:ValkToken --rpc-url https://sepolia.base.org \
  --account deployer --broadcast --constructor-args <TREASURY_ADDRESS>
forge verify-contract <ADDR> src/ValkToken.sol:ValkToken --chain base-sepolia --constructor-args $(cast abi-encode "constructor(address)" <TREASURY_ADDRESS>)
```

## Стоимость
Байткод ~5.4 КБ → деплой ≈ 1.0–1.3 млн газа. На Base/Polygon это обычно центы–единицы долларов; на Ethereum L1 — от единиц до десятков долларов в зависимости от цены газа. Тестнеты (Base Sepolia, Polygon Amoy) — бесплатно через faucet.
