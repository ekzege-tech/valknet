// JS для Cloudflare MCP `execute`: обновить Worker valknet-playground содержимым playground/index.html
//   node tools/playground-deploy-code.mjs > app/bundle/deploy-playground.js
import fs from 'node:fs';
const B64 = fs.readFileSync(new URL('../playground/index.html', import.meta.url)).toString('base64');
const worker = `const B64=${JSON.stringify(B64)};
function dec(){const s=atob(B64);const u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u;}
const BODY=dec();
export default { async fetch(req){
  const u=new URL(req.url);
  if(u.pathname==="/app"||u.pathname==="/app/") return Response.redirect("https://valknet-app.valknet.workers.dev/",302);
  if(u.pathname!=="/"&&u.pathname!=="/index.html") return new Response("Not found",{status:404});
  const h={"content-type":"text/html; charset=utf-8","cache-control":"public, max-age=60","x-content-type-options":"nosniff","referrer-policy":"no-referrer"};
  if(req.method==="HEAD") return new Response(null,{headers:h});
  return new Response(BODY,{headers:h});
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
