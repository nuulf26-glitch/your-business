// Local-only acceptance viewer. The editable snapshots are read from owned
// synthetic QA records; this server never dispatches AI or writes to the DB.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {loadSites}=require('./v1-acceptance-sites.cjs');
const root=path.resolve('.'),dist=path.join(root,'dist'),shots=path.join(root,'.local-qa/v1-acceptance-viewer/screenshots');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const criteria=['Prompt adherence','Industry relevance','Originality','Layout','Typography','Imagery','Brand consistency','Responsive design','Accessibility','Navigation and functionality','Content','Editing','SEO'];
const defects={fashion:'Mobile product detail prices could overflow onto the next light section. The corrected grid gap keeps the price on its intended surface. Repeated product imagery remains visible.',
 jewelry:'Named sections previously repeated the entire catalog. The corrected preview scopes them to matching merchant categories or collections. Image-backed text still needs human review.',
 restaurant:'The saved dining sequence repeats the table photograph and includes a very dark chef image. Replace the dark image with an authorized, legible alternative. Verify booking with configured data.',
 technology:'Mobile plan comparison previously clipped columns. The corrected preview uses per-plan rows. Product demonstrations and secondary-page composition still need review.'};
function html(sites){
 const cards=Object.entries(sites).map(([name,site])=>{
  const pages=site.after.model.pages.map(p=>{
   const id=String(p.id).replace(/[^a-zA-Z0-9_-]/g,'');
   const images=['desktop','mobile'].map(d=>`<a href="/evidence/${name}/${id}-${d}.png">${d} screenshot</a>`).join(' · ');
   return `<li><a href="/site/${name}${p.slug?'/'+encodeURIComponent(p.slug):''}">${esc(p.title)}</a> · ${images}</li>`;
  }).join('');
  const comparison=site.historicalComparison;
  return `<section><h2>${esc(name)}</h2><p>${esc(defects[name])}</p><p><a href="/site/${name}">Open retained site with fixes</a> · <a href="/original/${name}">Original candidate</a> · <a href="/candidate/${name}">Assessed candidate</a> · <a href="/reviewed/${name}">Current reviewer proposal</a> · <a href="http://127.0.0.1:4175/store/${encodeURIComponent(site.state.slug)}">Open published QA site</a></p>
   <p>Saved candidate comparison: ${comparison?(comparison.accepted?'accepted':'rejected'):'unavailable'} · ${comparison?.regressions.length??0} criterion regressions. ${comparison&&!comparison.designChanged?'The saved design is unchanged. ':''}These are historical assessments.</p>
   <details><summary>All pages and screenshots</summary><ul>${pages}</ul></details>
   <details><summary>Automatic review changes</summary><ul>${site.reviewChanges.map(c=>{const p=site.after.model.pages.find(p=>p.id===c.pageId);const suffix=p?.slug?'/'+encodeURIComponent(p.slug):'';return `<li>${esc(p?.title||c.pageId)} · ${esc(c.action)} · <a href="/original/${name}${suffix}">Original</a> · <a href="/reviewed/${name}${suffix}">Proposal</a> · ${['desktop','mobile'].map(d=>['before','reviewed'].map(m=>`<a href="/comparison/${name}/${c.pageId}-${m}-${d}.png">${m} ${d}</a>`).join(' / ')).join(' · ')}</li>`;}).join('')}</ul></details>
   <details><summary>Historically assessed candidate screenshots</summary><ul>${site.historicalChanges.map(c=>{const p=site.after.model.pages.find(p=>p.id===c.pageId);return `<li>${esc(p?.title||c.pageId)} · ${['desktop','mobile'].map(d=>['before','reviewed'].map(m=>`<a href="/historical/${name}/${c.pageId}-${m}-${d}.png">${m} ${d}</a>`).join(' / ')).join(' · ')}</li>`;}).join('')}</ul></details>
   <details><summary>Record your review</summary><p>Record each criterion from 0 to 10 only after inspecting the complete site. Leave unverified items blank. Scores stay in this browser.</p>
   ${criteria.map((c,i)=>`<label>${esc(c)} <input type="number" min="0" max="10" step="0.1" data-key="${name}-${i}"></label>`).join('')}
   <label>Notes <textarea data-key="${name}-notes" rows="3"></textarea></label></details></section>`;
 }).join('');
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CYB V1 acceptance</title>
 <style>body{font:16px/1.55 system-ui;color:#18212c;background:#f5f4f0;max-width:1100px;margin:auto;padding:24px}a{color:#174d89}section{border-top:1px solid #adb6bd;padding:18px 0}label{display:block;margin:8px 0}input{width:70px}textarea{display:block;width:min(95%,600px)}summary{cursor:pointer;font-weight:600}li{margin:5px 0}</style>
 <h1>CYB V1 acceptance</h1><p><strong>NO-GO · 9.5/10 per site remains unverified.</strong> Corrected previews are local snapshots. Published QA links open the existing isolated application for functional testing. No paid AI calls are made here.</p>
 <p><a href="http://127.0.0.1:4175/dashboard">Open isolated dashboard and editor</a></p>${cards}
 <section><h2>Contrast correction evidence</h2><p>Mobile product prices previously overflowed their background. Compare the saved screenshots.</p><ul>${[['fashion','page-9'],['fashion','page-11'],['jewelry','page-9']].map(([n,p])=>`<li>${esc(n)} ${esc(p)} · <a href="/contrast/before/${n}-${p}-full.png">Before</a> · <a href="/contrast/after/${n}-${p}-full.png">After</a></li>`).join('')}</ul></section>
 <section><h2>Owner acceptance</h2><ul><li>Inspect each complete site at desktop and mobile widths, including product, menu and pricing pages.</li><li>Use keyboard and VoiceOver to check focus, names, reading order and form feedback.</li><li>In the isolated dashboard, test editing, save/reopen, undo/redo and publishing. Test checkout and bookings on the published QA sites.</li><li>Record scores and notes above. Do not approve any site below 9.5 or with a critical defect.</li></ul></section>
 <script>for(const e of document.querySelectorAll('[data-key]')){const k='cyb-v1-'+e.dataset.key;e.value=localStorage.getItem(k)||'';e.addEventListener('input',()=>localStorage.setItem(k,e.value));}</script></html>`;
}
async function main(){const sites=await loadSites(),index=html(sites),productSites=new Map();
 for(const [name,site] of Object.entries(sites))for(const p of site.after.products||[])productSites.set(p.id,name);
 const types={'.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};
 const template=fs.readFileSync(path.join(dist,'visual-render.html'),'utf8');
 function sendFile(res,base,relative){const f=path.resolve(base,relative);if(!f.startsWith(base+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404).end();return;}
  res.setHeader('Content-Type',types[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res);}
 http.createServer((req,res)=>{try{
  if(req.method!=='GET'){res.writeHead(405).end();return;}
  const u=new URL(req.url,'http://127.0.0.1'),p=decodeURIComponent(u.pathname);
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
  const nonce=crypto.randomBytes(16).toString('base64');
  res.setHeader('Content-Security-Policy',`default-src 'self'; script-src 'self' 'nonce-${nonce}'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'`);
  if(p==='/'){res.setHeader('Content-Type','text/html; charset=utf-8');res.end(index.replace('<script>',`<script nonce="${nonce}">`));return;}
  const evidence=p.match(/^\/evidence\/(fashion|jewelry|restaurant|technology)\/([a-zA-Z0-9_-]+-(?:desktop|mobile)\.png)$/);
  if(evidence){sendFile(res,shots,path.join(evidence[1],evidence[2]));return;}
  const comparison=p.match(/^\/comparison\/(fashion|jewelry|restaurant|technology)\/([a-zA-Z0-9_-]+-(?:before|reviewed)-(?:desktop|mobile)\.png)$/);
  if(comparison){sendFile(res,path.join(path.dirname(shots),'comparisons'),path.join(comparison[1],comparison[2]));return;}
  const historical=p.match(/^\/historical\/(fashion|jewelry|restaurant|technology)\/([a-zA-Z0-9_-]+-(?:before|reviewed)-(?:desktop|mobile)\.png)$/);
  if(historical){sendFile(res,path.join(path.dirname(shots),'comparisons-historical'),path.join(historical[1],historical[2]));return;}
  const contrast=p.match(/^\/contrast\/(before|after)\/(fashion-page-(?:9|11)|jewelry-page-9)-full\.png$/);
  if(contrast){sendFile(res,path.join(root,'.local-qa/live-provider/final-20261224-g',contrast[1]==='before'?'v1-contrast-verified':'v1-contrast-after'),`${contrast[2]}-full.png`);return;}
  if(/^\/assets\/[a-zA-Z0-9_.-]+$/.test(p)){sendFile(res,dist,p.slice(1));return;}
  if(/^\/images\/[a-zA-Z0-9_./-]+$/.test(p)){sendFile(res,path.join(root,'public'),p.slice(1));return;}
  const siteMatch=p.match(/^\/(site|original|reviewed|candidate)\/(fashion|jewelry|restaurant|technology)(?:\/([a-zA-Z0-9_-]+))?\/?$/);
  const productMatch=p.match(/^\/product\/([a-zA-Z0-9_-]+)$/);
  const name=siteMatch?.[2]||(productMatch&&productSites.get(productMatch[1]));
  if(!name){res.writeHead(404).end();return;}
  const site=sites[name],slug=siteMatch?.[3]||'',mode=siteMatch?.[1]||'site';
  if(siteMatch&&!site.after.model.pages.some(page=>(page.slug||'')===slug)){res.writeHead(404).end();return;}
  const snapshot=mode==='original'?site.before:mode==='reviewed'?site.reviewed:mode==='candidate'?site.candidate:site.after;
  const data={...snapshot,slug,device:u.searchParams.get('device')==='mobile'?'mobile':u.searchParams.get('device')==='desktop'?'desktop':'auto',baseUrl:'/'+mode+'/'+name,
   ...(productMatch?{productId:productMatch[1]}:{})};
  const json=JSON.stringify(data).replace(/</g,'\\u003c');
  const bar=`<div id="cyb-acceptance-bar" style="padding:8px 16px;background:#182330;color:white;font:14px system-ui"><a style="color:white" href="/">← Acceptance viewer</a> · <a style="color:white" href="http://127.0.0.1:4175/store/${encodeURIComponent(site.state.slug)}">Published QA site</a> · ${mode==='original'?'Original candidate':mode==='reviewed'?'Reviewer proposal':mode==='candidate'?'Historically assessed candidate':'Retained version with targeted fixes'}</div>`;
  res.setHeader('Content-Type','text/html; charset=utf-8');
  res.end(template.replace('<head>',`<head><script nonce="${nonce}">window.__CYB_VISUAL_INPUT__=${json};</script>`).replace('<body style="margin:0">',`<body style="margin:0">${bar}`));
 }catch{res.writeHead(500).end();}}).listen(4791,'127.0.0.1',()=>console.log('V1 acceptance viewer http://127.0.0.1:4791/'));
}
main().catch(e=>{console.error('Viewer unavailable:',e.message);process.exitCode=1;});
