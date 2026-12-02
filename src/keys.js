import fs from 'node:fs';
import { generateKeyPair, addressFromPublic, secretToRunes, publicFromPrivate, toPriv } from './crypto.js';

export function newIdentity(name = '') {
  const k = generateKeyPair();
  return { name, address: addressFromPublic(k.publicKey), secret: secretToRunes(k.privateKey) };
}
export function saveIdentity(file, id) { fs.writeFileSync(file, JSON.stringify(id, null, 2) + '\n', { mode: 0o600 }); }
export function loadIdentity(file) {
  const id = JSON.parse(fs.readFileSync(file, 'utf8'));
  const addr = addressFromPublic(publicFromPrivate(toPriv(id.secret)));
  if (id.address && id.address !== addr) throw new Error('адрес в файле не соответствует секретному ключу');
  return { ...id, address: addr };
}
