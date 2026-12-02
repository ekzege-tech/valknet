// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/*
 * ᚹᚨᛚᚲ  VALK — токен сети ValkNet
 *
 *  • Фиксированная эмиссия: 100 000 000 VALK (18 знаков), минтится ОДИН раз в конструкторе.
 *  • Нет функции mint, нет owner/admin, нет паузы, нет чёрных списков, нет комиссий за перевод,
 *    нет прокси/апгрейда — код после деплоя изменить нельзя.
 *  • burn / burnFrom — сжигание комиссий ретрансляции (дефляция). Сжечь можно только свои токены
 *    или токены, на которые вам дали allowance.
 *  • permit (EIP-2612) — подписанные approve без газа (удобно для ваучеров/релееров).
 *  • Основа — OpenZeppelin Contracts v5 (проверенный и многократно аудированный код).
 *
 *  Сеть: любая EVM — Base, Polygon, Arbitrum, Ethereum.
 *  Деплой: см. token/README-EVM.md (сначала тестнет Base Sepolia!).
 */

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {ERC20Burnable} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Burnable.sol";
import {ERC20Permit} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Permit.sol";

contract ValkToken is ERC20, ERC20Burnable, ERC20Permit {
    /// 100 000 000 VALK
    uint256 public constant TOTAL_SUPPLY = 100_000_000 * 10 ** 18;

    error ZeroAddress();

    /// @param treasury адрес (лучше мультисиг Safe), получающий всю эмиссию для дальнейшего распределения по токеномике
    constructor(address treasury) ERC20("ValkNet", "VALK") ERC20Permit("ValkNet") {
        if (treasury == address(0)) revert ZeroAddress();
        _mint(treasury, TOTAL_SUPPLY);
    }
}
