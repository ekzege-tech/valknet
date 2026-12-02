// Проверка компиляции: cd /tmp && npm i solc@0.8.28 @openzeppelin/contracts@5 && node compile-check.cjs (запускать из папки с node_modules)
const solc = require('solc'); const fs = require('fs'); const path = require('path');
const src = fs.readFileSync('/workspace/valknet/token/ValkToken.sol', 'utf8');
const input = { language: 'Solidity', sources: { 'ValkToken.sol': { content: src } },
  settings: { optimizer: { enabled: true, runs: 200 }, evmVersion: 'cancun', outputSelection: { '*': { '*': ['abi', 'evm.bytecode.object'] } } } };
const out = JSON.parse(solc.compile(JSON.stringify(input), { import: (p) => { try { return { contents: fs.readFileSync(path.join('node_modules', p), 'utf8') }; } catch (e) { return { error: 'not found ' + p }; } } }));
const errs = (out.errors || []).filter((e) => e.severity === 'error'); const warns = (out.errors || []).filter((e) => e.severity !== 'error');
if (errs.length) { console.log(errs.map((e) => e.formattedMessage).join('\n')); process.exit(1); }
const c = out.contracts['ValkToken.sol'].ValkToken;
console.log('OK solc', solc.version(), 'warnings:', warns.length, 'bytecode bytes:', c.evm.bytecode.object.length / 2);
console.log('functions:', c.abi.filter((x) => x.type === 'function').map((x) => x.name).join(', '));
fs.writeFileSync('/workspace/valknet/token/ValkToken.abi.json', JSON.stringify(c.abi, null, 2));
