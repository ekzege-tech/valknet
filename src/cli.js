import fs from 'node:fs';
import { parseArgs } from 'node:util';
import { newIdentity, saveIdentity, loadIdentity } from './keys.js';
import { encrypt, decrypt } from './crypto.js';
import { encryptPQ, decryptPQ, openAnyPacket, isPQAddress, isPQPacket, pqAddressFromSecret, getMlkemBackend, PQ_SUITE } from './pq.js';
import { ValkNode } from './node.js';
import { startHub } from './hub.js';
import { stealthMain } from './stealth-cli.js';

const HELP = `ValkNet — рунически зашифрованная P2P-сеть

  valknet keygen [--name Имя] [--out файл.json]       создать ключи (адрес valk:ᚠᚢᚦ…)
  valknet pq-address --key мой.json                   постквантовый адрес valk-pq:… (X25519 + ML-KEM-768, FIPS 203)
  valknet encrypt --key мой.json --to valk:… "текст"  зашифровать → рунический пакет ᚹᚨᛚᚲ…
  valknet encrypt --key мой.json --to valk-pq:… "текст"   постквантовый гибрид → пакет ᛩᚹᚨᛚᚲ…
  valknet decrypt --key мой.json [--from valk:…] <пакет|->  расшифровать пакет (v1 или PQ — автоматически)
  valknet node --name Имя --port 7801 [--key файл] [--peer http://…]…   запустить узел
  valknet send --node http://127.0.0.1:7801 --to valk:… "текст"        отправить через узел
  valknet send --node … --to valk:… --onion --via valk:…,valk:… "текст"  луковый (анонимный) маршрут
  valknet peer --node http://127.0.0.1:7801 --url http://127.0.0.1:7802 подружить узлы
  valknet demo [--port 7742]                           4 узла (Odin, Heimdall, Loki, Freya) + VALK + дашборд
  valknet stealth …                                    анонимные стелс-переводы VALK (Solana devnet): valknet stealth help
`;

async function readStdin() { let s = ''; for await (const c of process.stdin) s += c; return s.trim(); }

export async function main(argv) {
  const [cmd, ...rest] = argv;
  if (cmd === 'stealth') return stealthMain(rest);
  const { values: v, positionals: pos } = parseArgs({
    args: rest, allowPositionals: true,
    options: { name: { type: 'string' }, out: { type: 'string' }, key: { type: 'string' }, to: { type: 'string' }, from: { type: 'string' },
      port: { type: 'string' }, peer: { type: 'string', multiple: true }, node: { type: 'string' }, url: { type: 'string' }, host: { type: 'string' },
      onion: { type: 'boolean' }, via: { type: 'string' } },
  });
  switch (cmd) {
    case 'keygen': {
      const id = newIdentity(v.name || '');
      if (v.out) { saveIdentity(v.out, id); console.log(`ключ сохранён: ${v.out}`); }
      else console.log(JSON.stringify(id, null, 2));
      console.log(`адрес: ${id.address}`);
      console.log(`PQ-адрес (X25519 + ML-KEM-768): valknet pq-address --key ${v.out || 'файл.json'}`); return;
    }
    case 'pq-address': {
      if (!v.key) throw new Error('нужен --key');
      console.error(`${PQ_SUITE} · ML-KEM бэкенд: ${getMlkemBackend() === 'native' ? 'OpenSSL (node:crypto)' : 'чистый JS (src/mlkem768.js)'}`);
      console.log(pqAddressFromSecret(loadIdentity(v.key).secret)); return;
    }
    case 'encrypt': {
      if (!v.key || !v.to) throw new Error('нужны --key и --to');
      const text = pos[0] === '-' || pos.length === 0 ? await readStdin() : pos.join(' ');
      const sk = loadIdentity(v.key).secret;
      console.log(isPQAddress(v.to) ? encryptPQ(text, sk, v.to) : encrypt(text, sk, v.to)); return;
    }
    case 'decrypt': {
      if (!v.key) throw new Error('нужен --key');
      const packet = pos[0] === '-' || pos.length === 0 ? await readStdin() : pos.join('');
      const me = loadIdentity(v.key);
      if (v.from) console.log(isPQPacket(packet) ? decryptPQ(packet, me.secret, v.from) : decrypt(packet, me.secret, v.from));
      else {
        const r = openAnyPacket(packet, me.secret);
        console.error(`отправитель: ${r.sender}${r.suite === 'pq' ? '  [постквантовый: X25519 + ML-KEM-768]' : ''}`); console.log(r.plaintext);
      }
      return;
    }
    case 'node': {
      const id = v.key ? loadIdentity(v.key) : newIdentity(v.name);
      const n = new ValkNode({ name: v.name || id.name || 'node', secret: id.secret, port: Number(v.port || 0), host: v.host || '127.0.0.1' });
      await n.start();
      console.log(`узел ${n.name} слушает ${n.url}\nадрес: ${n.address}\nPQ-адрес: ${n.pqAddress.slice(0, 40)}… (полный: GET ${n.url}/info)`);
      for (const p of v.peer || []) { try { await n.addPeer(p); console.log(`пир: ${p}`); } catch (e) { console.error(`не удалось ${p}: ${e.message}`); } }
      n.on('event', (e) => {
        if (e.type === 'deliver') console.log(`✉  от ${e.from}\n   ${e.text}`);
        else if (e.type === 'relay' && e.mode === 'onion') console.log(`🧅 снял свой слой ${e.id}: следующий хоп ${e.next.slice(0, 20)}…, ${e.runes} рун`);
        else if (e.type === 'relay') console.log(`↻  ретрансляция ${e.id} → ${e.to.slice(0, 20)}… (вижу только руны)`);
        else if (e.type === 'reject') console.log(`✗  отклонено ${e.id}: ${e.reason}`);
      });
      return new Promise(() => {});
    }
    case 'send': {
      if (!v.node || !v.to) throw new Error('нужны --node и --to');
      const r = await fetch(v.node + '/send', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ to: v.to, text: pos.join(' '), mode: v.onion ? 'onion' : 'direct', relays: v.via ? v.via.split(',') : [] }) });
      const j = await r.json(); if (!r.ok) throw new Error(j.error);
      console.log(`отправлено (${v.onion ? 'луковый режим' : 'обычный режим'}), id=${j.id}, ${j.runes} рун\n${j.packet}`); return;
    }
    case 'peer': {
      const r = await fetch(v.node + '/peers', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url: v.url }) });
      console.log(JSON.stringify(await r.json())); return;
    }
    case 'demo': {
      const hub = await startHub({ port: Number(v.port || 7742) });
      console.log(`ValkNet демо запущено: ${hub.url}`);
      for (const n of Object.values(hub.nodes)) console.log(`  ${n.name.padEnd(8)} ${n.url}  ${n.address}`);
      return new Promise(() => {});
    }
    default: console.log(HELP);
  }
}
