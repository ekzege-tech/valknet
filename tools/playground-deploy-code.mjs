// JS для Cloudflare MCP `execute`: обновить Worker valknet-playground (/, /whitepaper, /tokenomics, /run-a-relay, /stats, *.md)
//   node tools/build-docs-pages.mjs && node tools/playground-deploy-code.mjs > app/bundle/deploy-playground.js
// KV namespace valknet-playground-stats; STATS_KEY is a Worker secret (keep_bindings), never inlined here.
import fs from 'node:fs';
import { workerStatsSource } from './playground-stats.mjs';

const STATS_KV_ID = 'ba5b771d993b4a17b1f10fd29ea8da9a';
const b64 = (p) => fs.readFileSync(new URL(p, import.meta.url)).toString('base64');
const PAGES = {
  '/': b64('../playground/index.html'),
  '/whitepaper': b64('../playground/whitepaper.html'),
  '/tokenomics': b64('../playground/tokenomics.html'),
  '/run-a-relay': b64('../playground/run-a-relay.html'),
};
const MD = { '/WHITEPAPER.md': b64('../WHITEPAPER.md'), '/TOKENOMICS.md': b64('../TOKENOMICS.md'), '/RUN_A_RELAY.md': b64('../RUN_A_RELAY.md') };
const JSONF = { '/relays.json': b64('../playground/relays.json') };
const worker = `const PAGES=${JSON.stringify(PAGES)};
const MD=${JSON.stringify(MD)};
const JSONF=${JSON.stringify(JSONF)};
function dec(b){const s=atob(b);const u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u;}
const CACHE={};
const base={"cache-control":"public, max-age=60","x-content-type-options":"nosniff","referrer-policy":"no-referrer"};
${workerStatsSource()}
export default { async fetch(req, env, ctx){
  const u=new URL(req.url);
  let p=u.pathname.replace(/\\/+$/,"")||"/";
  if(p==="/app") return Response.redirect("https://valknet-app.valknet.workers.dev/",302);
  if(p==="/index.html") p="/";
  if(p==="/whitepaper.html") p="/whitepaper";
  if(p==="/tokenomics.html") p="/tokenomics";
  if(p==="/run-a-relay.html") p="/run-a-relay";
  if(p==="/stats") return statsResponse(req, env);
  if(req.method==="OPTIONS") return new Response(null,{status:204,headers:{"access-control-allow-origin":"*","access-control-allow-methods":"GET, OPTIONS"}});
  let src=null,type="text/html; charset=utf-8";
  let extra={};
  if(PAGES[p]) src=PAGES[p]; else if(MD[p]){src=MD[p];type="text/markdown; charset=utf-8";} else if(JSONF[p]){src=JSONF[p];type="application/json";extra={"access-control-allow-origin":"*"};}
  if(!src) return new Response("Not found",{status:404,headers:{"content-type":"text/plain"}});
  const h=Object.assign({"content-type":type},base,extra);
  if(req.method==="HEAD") return new Response(null,{headers:h});
  if(shouldCount({method:req.method, path:p, ua:req.headers.get("user-agent")}) && env && env.STATS && ctx){
    const rec={day:utcDay(), path:p, referrer:bucketReferrer(req.headers.get("referer"), u.host)};
    ctx.waitUntil(increment(env.STATS, rec).catch(()=>{}));
  }
  return new Response(CACHE[p]||(CACHE[p]=dec(src)),{headers:h});
}};
`;
process.stdout.write(`async () => {
  const worker = ${JSON.stringify(worker)};
  const form = new FormData();
  form.append("metadata", new Blob([JSON.stringify({main_module:"worker.js", compatibility_date:"2026-01-01", bindings:[{type:"kv_namespace",name:"STATS",namespace_id:${JSON.stringify(STATS_KV_ID)}}], keep_bindings:["secret_text"]})],{type:"application/json"}));
  form.append("worker.js", new Blob([worker],{type:"application/javascript+module"}), "worker.js");
  const r = await cloudflare.request({method:"PUT", path:\`/accounts/\${accountId}/workers/scripts/valknet-playground\`, body: form});
  return {upload:r.success, errors:r.errors};
}`);
