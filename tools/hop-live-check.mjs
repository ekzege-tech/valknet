import { loadCore } from '/workspace/valknet/tools/app-local.mjs';
const V = loadCore();
const A='https://valknet-app.valknet.workers.dev', B='https://valknet-relay-2.valknet.workers.dev';
const mbox = Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
for (const [e,x] of [[A,B],[B,A]]) {
  const p = await V.hopCall(e, x, { op:'post', mbox, data:'ᚹᚨᛚᚲᚺᛟᛈ'+Date.now(), exp: Date.now()+600000 });
  const l = await V.hopCall(e, x, { op:'list', mbox, after:0 });
  console.log(e.split('//')[1].split('.')[0],'→',x.split('//')[1].split('.')[0],'post',JSON.stringify(p).slice(0,80),'list n=',(l.items||l.msgs||l).length ?? JSON.stringify(l).slice(0,80));
}
