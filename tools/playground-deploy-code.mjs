// JS для Cloudflare MCP `execute`: обновить Worker valknet-playground (/, /whitepaper, /tokenomics, *.md)
//   node tools/build-docs-pages.mjs && node tools/playground-deploy-code.mjs > app/bundle/deploy-playground.js
import fs from 'node:fs';
const b64 = (p) => fs.readFileSync(new URL(p, import.meta.url)).toString('base64');
const PAGES = {
  '/': b64('../playground/index.html'),
  '/whitepaper': b64('../playground/whitepaper.html'),
  '/tokenomics': b64('../playground/tokenomics.html'),
};
const MD = { '/WHITEPAPER.md': b64('../WHITEPAPER.md'), '/TOKENOMICS.md': b64('../TOKENOMICS.md') };
const worker = `const PAGES=${JSON.stringify(PAGES)};
const MD=${JSON.stringify(MD)};
function dec(b){const s=atob(b);const u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u;}
const CACHE={};
const base={"cache-control":"public, max-age=60","x-content-type-options":"nosniff","referrer-policy":"no-referrer"};
export default { async fetch(req){
  const u=new URL(req.url);
  let p=u.pathname.replace(/\\/+$/,"")||"/";
  if(p==="/app") return Response.redirect("https://valknet-app.valknet.workers.dev/",302);
  if(p==="/index.html") p="/";
  if(p==="/whitepaper.html") p="/whitepaper";
  if(p==="/tokenomics.html") p="/tokenomics";
  let src=null,type="text/html; charset=utf-8";
  if(PAGES[p]) src=PAGES[p]; else if(MD[p]){src=MD[p];type="text/markdown; charset=utf-8";}
  if(!src) return new Response("Not found",{status:404,headers:{"content-type":"text/plain"}});
  const h=Object.assign({"content-type":type},base);
  if(req.method==="HEAD") return new Response(null,{headers:h});
  return new Response(CACHE[p]||(CACHE[p]=dec(src)),{headers:h});
}};
`;
process.stdout.write(`async () => {
  const worker = ${JSON.stringify(worker)};
  const form = new FormData();
  form.append("metadata", new Blob([JSON.stringify({main_module:"worker.js", compatibility_date:"2026-01-01"})],{type:"application/json"}));
  form.append("worker.js", new Blob([worker],{type:"application/javascript+module"}), "worker.js");
  const r = await cloudflare.request({method:"PUT", path:\`/accounts/\${accountId}/workers/scripts/valknet-playground\`, body: form});
  return {upload:r.success, errors:r.errors};
}`);
