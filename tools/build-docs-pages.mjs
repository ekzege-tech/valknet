// Собирает автономные страницы /whitepaper и /tokenomics из WHITEPAPER.md и TOKENOMICS.md
// в том же оформлении, что и playground (шрифт, CSS, мгла, переводчик берутся из playground/index.html).
//   node tools/build-docs-pages.mjs        → playground/whitepaper.html, playground/tokenomics.html
import fs from 'node:fs';
const root = new URL('../', import.meta.url);
const read = (p) => fs.readFileSync(new URL(p, root), 'utf8');
const idx = read('playground/index.html');

const css = idx.slice(idx.indexOf('<style>') + 7, idx.indexOf('</style>'));
const lines = idx.split('\n');
const li = lines.findIndex((l, i) => i > 1400 && l.startsWith('<script>') && lines[i + 2]?.includes('Living layer'));
const liveScript = lines.slice(li, lines.indexOf('</script>', li) + 1).join('\n');
const emblem = idx.slice(idx.indexOf('<div class="emblem'), idx.indexOf('<div class="logo'));
const trwrap = idx.slice(idx.indexOf('<div class="trwrap'), idx.indexOf('</header>'));
if (!liveScript.includes('valkMist') || !emblem.includes('valknut')) throw new Error('не удалось извлечь блоки из playground/index.html');

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const slug = (s) => s.toLowerCase().replace(/<[^>]+>/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
function inline(t) {
  const codes = [];
  t = t.replace(/`([^`]+)`/g, (_, c) => { codes.push(c); return `\u0000${codes.length - 1}\u0000`; });
  t = esc(t);
  t = t.replace(/&lt;(https?:\/\/[^\s&]+)&gt;/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
  t = t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, a, u) => {
    const ext = /^https?:/.test(u) || !/^(\/|#|WHITEPAPER|TOKENOMICS\.md)/.test(u);
    const href = u === 'WHITEPAPER.md' ? '/whitepaper' : u === 'TOKENOMICS.md' ? '/tokenomics' : u.startsWith('TOKENOMICS.md#') ? '/tokenomics' : u;
    const h2 = /^(\/|https?:|#)/.test(href) ? href : 'https://github.com/ekzege-tech/valknet/blob/main/' + href;
    return `<a href="${h2}"${ext ? ' target="_blank" rel="noopener"' : ''}>${a}</a>`;
  });
  t = t.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/(^|[\s(])\*([^*\s][^*]*?)\*(?=[\s).,;:]|$)/g, '$1<em>$2</em>');
  return t.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code class="notranslate" translate="no">${esc(codes[i])}</code>`);
}
function render(md) {
  const L = md.split('\n'); const out = []; let i = 0; const toc = []; let title = '', open = false, hero = [];
  const flush = (arr) => arr.join('\n');
  const close = () => { if (open) { out.push('</section>'); open = false; } };
  while (i < L.length) {
    const l = L[i];
    if (/^```/.test(l)) { const b = []; i++; while (i < L.length && !/^```/.test(L[i])) b.push(L[i++]); i++; out.push(`<pre class="notranslate" translate="no">${esc(b.join('\n'))}</pre>`); continue; }
    let m;
    if ((m = /^# (.*)/.exec(l))) { title = m[1]; i++; continue; }
    if ((m = /^## (.*)/.exec(l))) { close(); const id = slug(m[1]); toc.push([id, m[1]]); out.push(`<section class="card doc" id="${id}"><h2>${inline(m[1])}</h2>`); open = true; i++; continue; }
    if ((m = /^### (.*)/.exec(l))) { out.push(`<h3 id="${slug(m[1])}">${inline(m[1])}</h3>`); i++; continue; }
    if (/^---+\s*$/.test(l)) { i++; continue; }
    if (/^>/.test(l)) { const b = []; while (i < L.length && /^>/.test(L[i])) b.push(L[i++].replace(/^>\s?/, '')); out.push(`<blockquote>${inline(b.join(' '))}</blockquote>`); continue; }
    if (/^\|/.test(l) && /^\|[\s:|-]+\|\s*$/.test(L[i + 1] || '')) {
      const cells = (r) => r.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      const head = cells(l), al = cells(L[i + 1]).map((c) => (/^:-+:$/.test(c) ? 'center' : /-:$/.test(c) ? 'right' : '')); i += 2; const rows = [];
      while (i < L.length && /^\|/.test(L[i])) rows.push(cells(L[i++]));
      const td = (t, c, k) => `<${t}${al[k] ? ` style="text-align:${al[k]}"` : ''}>${inline(c)}</${t}>`;
      out.push(`<div class="tw"><table><thead><tr>${head.map((c, k) => td('th', c, k)).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, k) => td('td', c, k)).join('')}</tr>`).join('')}</tbody></table></div>`); continue;
    }
    if (/^(\s*)([*-]|\d+\.) /.test(l)) {
      const ord = /^\s*\d+\./.test(l); const items = [];
      while (i < L.length && /^(\s*)([*-]|\d+\.) /.test(L[i])) { let t = L[i++].replace(/^\s*([*-]|\d+\.) /, ''); while (i < L.length && /^\s{2,}\S/.test(L[i]) && !/^(\s*)([*-]|\d+\.) /.test(L[i])) t += ' ' + L[i++].trim(); items.push(t); }
      out.push(`<${ord ? 'ol' : 'ul'}>${items.map((t) => `<li>${inline(t)}</li>`).join('')}</${ord ? 'ol' : 'ul'}>`); continue;
    }
    if (!l.trim()) { i++; continue; }
    const p = []; while (i < L.length && L[i].trim() && !/^(#|```|>|\||---|(\s*)([*-]|\d+\.) )/.test(L[i])) p.push(L[i++]);
    if (!p.length) { p.push(L[i++]); }
    const html = `<p>${inline(p.join(open ? ' ' : '\n')).replace(/\n/g, '<br>')}</p>`;
    if (!open) hero.push(html); else out.push(html);
  }
  close();
  return { title, toc, hero: flush(hero), body: out.join('\n') };
}
const extraCss = `
.docnav{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;max-width:1100px;margin:14px auto 0;padding:0 26px;position:relative;z-index:1}
.docnav a{font-family:var(--serif);font-size:12px;letter-spacing:2px;text-transform:uppercase;text-decoration:none;color:var(--gold2);border:1px solid var(--line2);background:rgba(12,10,14,.6);padding:7px 14px;border-radius:99px;transition:.25s}
.docnav a:hover,.docnav a.on{border-color:var(--gold2);box-shadow:0 0 16px rgba(240,201,110,.3);color:#fff}
.docwrap{max-width:1100px;margin:14px auto 0;padding:0 26px 10px;position:relative;z-index:1;display:grid;grid-template-columns:230px 1fr;gap:18px;align-items:start}
@media(max-width:900px){.docwrap{grid-template-columns:1fr}.toc{position:static!important}}
.toc{position:sticky;top:14px;padding:14px 14px 10px}
.toc b{display:block;font-family:var(--serif);font-size:11px;letter-spacing:3px;color:var(--gold);text-transform:uppercase;margin-bottom:8px}
.toc a{display:block;color:var(--mut);text-decoration:none;font-size:12.5px;line-height:1.35;padding:4px 0 4px 10px;border-left:1px solid var(--line2);transition:.2s}
.toc a:hover,.toc a.on{color:var(--gold2);border-left-color:var(--gold2)}
.docmain{min-width:0;display:flex;flex-direction:column;gap:16px}
.dochero{padding:24px 26px 20px}
.dochero h1{font-family:var(--serif);font-size:clamp(24px,4vw,38px);letter-spacing:2px;color:var(--gold2);line-height:1.2;margin:0 0 10px;text-shadow:0 0 22px rgba(212,168,75,.3)}
.dochero p{color:#cfc4ad;font-size:14px;line-height:1.65;margin:8px 0}
.doc{padding:20px 24px 16px}
.doc h2{font-family:var(--serif);font-size:19px;letter-spacing:1.5px;text-transform:none;color:var(--gold2);margin:0 0 10px;padding-bottom:8px;border-bottom:1px solid var(--line2)}
.doc h3{font-family:var(--serif);font-size:15px;letter-spacing:.6px;color:var(--ice);margin:18px 0 6px}
.doc p,.doc li{font-size:14px;line-height:1.7;color:var(--txt);font-family:"Segoe UI",system-ui,-apple-system,sans-serif}
.doc p{margin:9px 0}.doc ul,.doc ol{margin:8px 0 10px;padding-left:22px}.doc li{margin:4px 0}
.doc strong{color:var(--gold2)}.doc a,.dochero a{color:var(--ice)}
.doc code,.dochero code{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12.5px;color:var(--gold);background:#0c0a0e;border:1px solid var(--line);border-radius:4px;padding:1px 5px;word-break:break-all}
.doc pre{background:#0a0810;border:1px solid var(--line2);border-radius:6px;padding:12px 14px;overflow:auto;font-size:12.5px;line-height:1.55;color:var(--gold);font-family:ui-monospace,Menlo,Consolas,monospace}
blockquote{margin:12px 0;padding:11px 16px;border-left:3px solid var(--ember);background:rgba(224,121,58,.07);border-radius:0 6px 6px 0;color:#e7dcc3;font-size:13.5px;line-height:1.65}
blockquote strong{color:#ffb98a}
.tw{overflow-x:auto;margin:12px 0;border:1px solid var(--line2);border-radius:6px}
table{border-collapse:collapse;width:100%;font-size:13px;font-family:"Segoe UI",system-ui,sans-serif}
th{font-family:var(--serif);font-size:11px;letter-spacing:1.4px;text-transform:uppercase;color:var(--gold);background:#17110c;text-align:left;padding:9px 11px;white-space:nowrap}
td{padding:8px 11px;border-top:1px solid var(--line);vertical-align:top;color:var(--txt);line-height:1.55}
tbody tr:hover td{background:rgba(212,168,75,.05)}
.docfoot{max-width:1100px;margin:6px auto 0;padding:0 26px 30px}
@media(max-width:700px){.doc{padding:16px 14px 12px}.dochero{padding:18px 16px}}
`;
const NAV = (cur) => `<nav class="docnav"><a href="/">Home</a><a href="/whitepaper"${cur === 'w' ? ' class="on"' : ''}>Whitepaper</a><a href="/tokenomics"${cur === 't' ? ' class="on"' : ''}>Tokenomics</a><a href="https://valknet-app.valknet.workers.dev/" target="_blank" rel="noopener">App (devnet)</a><a href="/run-a-relay"${cur === 'r' ? ' class="on"' : ''}>Run a relay</a><a href="https://t.me/valknet" target="_blank" rel="noopener">Telegram</a><a href="https://github.com/ekzege-tech/valknet" target="_blank" rel="noopener">GitHub</a></nav>`;
function page({ file, md, cur, desc, sib }) {
  const r = render(read(md));
  const html = `<!doctype html>
<html lang="en" translate="yes">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(r.title)} — ValkNet</title>
<meta name="description" content="${esc(desc)}">
<style>
${css}
${extraCss}
</style>
</head>
<body>
<canvas id="valkMist" aria-hidden="true"></canvas>
<header>
  ${emblem}
  <div class="logo notranslate" translate="no">ᚹᚨᛚᚲ</div>
  <div><h1 class="notranslate" translate="no">VALKNET</h1><small>Anonymity · Private payments</small></div>
  ${trwrap}
</header>
<div class="runestrip notranslate" translate="no" aria-hidden="true"><span>ᚠ ᚢ ᚦ ᚨ ᚱ ᚲ ᚷ ᚹ</span><i>·</i><span>ᚺ ᚾ ᛁ ᛃ ᛇ ᛈ ᛉ ᛊ</span><i>·</i><span>ᛏ ᛒ ᛖ ᛗ ᛚ ᛜ ᛞ ᛟ</span></div>
${NAV(cur)}
<div class="docwrap">
  <aside class="card toc" aria-label="Contents"><b>Contents</b>${r.toc.map(([id, t]) => `<a href="#${id}">${inline(t)}</a>`).join('')}</aside>
  <div class="docmain">
    <section class="card dochero"><h1 style="font-family:var(--serif)">${esc(r.title)}</h1>${r.hero}</section>
    ${r.body}
  </div>
</div>
<footer class="docfoot">${sib} · <a href="/">Back to ValkNet</a> · <a href="https://t.me/valknet" target="_blank" rel="noopener">Telegram</a> · <a href="https://github.com/ekzege-tech/valknet" target="_blank" rel="noopener">github.com/ekzege-tech/valknet</a><br>Research prototype on Solana devnet. Unaudited. Not an offer of securities; no price, yield or listing is promised.<br>This site keeps anonymous page-view counts (path and referrer host bucket, by day). No IP addresses, cookies, full URLs or user agents are stored.</footer>
<div class="toast" id="toast"></div>
${liveScript}
<script>
(function(){var l=[].slice.call(document.querySelectorAll('.toc a'));if(!('IntersectionObserver' in window))return;var m={};l.forEach(function(a){m[a.getAttribute('href').slice(1)]=a});
var o=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){l.forEach(function(a){a.classList.remove('on')});var a=m[e.target.id];if(a)a.classList.add('on')}})},{rootMargin:'-20% 0px -70% 0px'});
document.querySelectorAll('section.doc').forEach(function(s){o.observe(s)})})();
</script>
</body>
</html>
`;
  fs.writeFileSync(new URL('playground/' + file, root), html);
  console.log(file, html.length, 'bytes,', r.toc.length, 'sections');
}
page({ file: 'whitepaper.html', md: 'WHITEPAPER.md', cur: 'w', desc: 'ValkNet whitepaper: post-quantum anonymous messaging and stealth payments on Solana — architecture, threat model, limitations, VALK utility, tokenomics, roadmap and risks.', sib: 'See also <a href="/tokenomics">Tokenomics</a>' });
page({ file: 'tokenomics.html', md: 'TOKENOMICS.md', cur: 't', desc: 'VALK utility and tokenomics: fixed 100,000,000 supply, allocation, vesting, relay postage, bonds, burn and mainnet gates. Not an investment; no price or listing promised.', sib: 'See also <a href="/whitepaper">Whitepaper</a>' });
page({ file: 'run-a-relay.html', md: 'RUN_A_RELAY.md', cur: 'r', desc: 'Run a ValkNet relay: one-command Cloudflare Worker or Node/Docker, signed relay registry, multi-relay delivery, delivery receipts and the devnet reward tally.', sib: 'See also <a href="/whitepaper">Whitepaper</a> · <a href="/tokenomics">Tokenomics</a>' });
