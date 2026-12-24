// Read-only loopback viewer. Never serves account files, job JSON or provider data.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const rootFor=run=>path.resolve('.local-qa/live-provider/final-20261224-'+run);
const industries=['fashion','jewelry','restaurant','technology'];
const read=(f,fallback)=>{try{return JSON.parse(fs.readFileSync(f,'utf8'));}catch{return fallback;}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function render(run='e'){
 const root=rootFor(run),imagePrefix=run==='g'?'image-g':run==='f'?'image-f':'image';
 const sections=industries.map(industry=>{
  const dir=path.join(root,industry),state=read(path.join(dir,'state.json'),{});
  const candidates=read(path.join(dir,'candidates/manifest.json'),{entries:[]}).entries;
  const assessment=read(path.join(dir,'candidates/assessment.json'),{});
  const published=read(path.join(dir,'browser-current/manifest.json'),{entries:[]}).entries;
  const before=read(path.join(dir,'browser-before/manifest.json'),{entries:[]}).entries;
  const rendererFolder=fs.existsSync(path.join(dir,'renderer-comparison-v4/manifest.json'))?'renderer-comparison-v4':'renderer-comparison-v2';
  const renderer=read(path.join(dir,rendererFolder,'manifest.json'),{entries:[]}).entries;
  const followup=run==='g'&&industry==='technology'?read(path.join(dir,'followup/candidates/manifest.json'),{entries:[]}).entries:[];
  const followupRows=followup.filter(e=>e.version===0).map(e=>
   `<details><summary>${esc(e.page)} · ${e.width}px</summary><figure><a href="/image-g/technology/followup/candidates/${esc(e.key)}.png"><img loading="lazy" src="/image-g/technology/followup/candidates/${esc(e.key)}.png" alt="Workflow follow-up ${esc(e.page)} ${e.width}px"></a><figcaption>Fresh workflow follow-up</figcaption></figure></details>`).join('');
  const review=read(path.join(dir,'recheck.json'),null)?.visualReview||read(path.join(dir,'generation.json'),{}).visualReview||{};
  const keys=[...new Set(candidates.map(e=>e.page))];
  const rows=keys.map(page=>[1440,768,390].map(width=>{
   const shots=[0,1].map(v=>candidates.find(e=>e.version===v&&e.page===page&&e.width===width));
   if(!shots[0])return '';
   const images=shots.map((e,v)=>e?`<figure><a href="/${imagePrefix}/${industry}/candidates/${esc(e.key)}.png"><img loading="lazy" src="/${imagePrefix}/${industry}/candidates/${esc(e.key)}.png" alt="${esc(page)} candidate ${v}, ${width}px"></a><figcaption>Candidate ${v}</figcaption></figure>`:'').join('');
   return `<details><summary>${esc(page)} · ${width}px</summary><div class="pair">${images}</div></details>`;
  }).join('')).join('');
  const publicLinks=published.map(e=>{
   const prior=before.find(b=>b.key===e.key);
   const shot=(folder,entry,label)=>`<figure><a href="/${imagePrefix}/${industry}/${folder}/${esc(entry.screenshot)}"><img loading="lazy" src="/${imagePrefix}/${industry}/${folder}/${esc(entry.screenshot)}" alt="${esc(label)} ${esc(e.key)}"></a><figcaption>${esc(label)}</figcaption></figure>`;
   return `<details><summary>${esc(e.key)}</summary><div class="pair">${prior?shot('browser-before',prior,'Earlier published rendering'):''}${shot('browser-current',e,'Current published rendering')}</div><p>Automated accessibility violations ${esc(e.violations?.length??'unavailable')}. Broken images ${esc(e.brokenImages?.length??'unavailable')}. Horizontal overflow ${esc(e.overflow??'unavailable')}.</p></details>`;
  }).join('');
  const rendererLinks=renderer.filter(e=>e.label==='before').map(e=>{
   const next=renderer.find(n=>n.label==='after'&&n.pageId===e.pageId&&n.width===e.width);
   if(!next)return '';
   const shot=(entry,label)=>`<figure><a href="/${imagePrefix}/${industry}/${rendererFolder}/${esc(entry.file)}"><img loading="lazy" src="/${imagePrefix}/${industry}/${rendererFolder}/${esc(entry.file)}" alt="${esc(label)} ${esc(entry.title)} ${entry.width}px"></a><figcaption>${esc(label)}</figcaption></figure>`;
   return `<details><summary>${esc(e.title)} · ${e.width}px</summary><div class="pair">${shot(e,'Earlier renderer')}${shot(next,'Updated renderer')}</div></details>`;
  }).join('');
  const scores=(review.criteria||assessment.initial?.criteria||[]).map(c=>{
   const change=review.comparison?.improvements?.find(x=>x.criterion===c.name)||review.comparison?.regressions?.find(x=>x.criterion===c.name);
   return `<tr><th>${esc(c.name)}</th><td>${esc(typeof c.score==='number'?c.score.toFixed(2):'Unscored')}</td><td>${esc(change?.after??'—')}</td><td>${esc(c.evidence)}</td></tr>`;
  }).join('');
  return `<section><h2>${esc(industry)}</h2>${state.slug?`<p><a href="http://127.0.0.1:4177/store/${esc(state.slug)}">Open published staging website</a></p>`:''}<p>Best candidate ${esc(review.bestVersion??'pending')}. Automated assessment only. Human acceptance pending.</p>${scores?`<table><thead><tr><th>Criterion</th><th>Score</th><th>Candidate change</th><th>Evidence</th></tr></thead><tbody>${scores}</tbody></table>`:''}<h3>Renderer before and after</h3>${rendererLinks||'<p>Capture pending.</p>'}<h3>Complete candidate screenshots</h3>${rows||'<p>Capture pending.</p>'}<h3>Published page screenshots</h3>${publicLinks||'<p>Capture pending.</p>'}${followupRows?'<h3>Workflow follow-up</h3><p>Saved live draft recompiled locally with the updated compiler. No new visual score.</p>'+followupRows:''}</section>`;
 }).join('');
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>CYB staging quality review</title><style>body{font:16px/1.5 system-ui;margin:0 auto;padding:24px;max-width:1500px;color:#20252b;background:#f7f7f5}section{border-top:2px solid #aaa;margin:36px 0;padding:12px}a{color:#164a93}table{border-collapse:collapse;width:100%;background:white}td,th{border:1px solid #bbb;text-align:left;padding:8px;vertical-align:top}details{padding:8px;background:white;margin:4px 0}summary{cursor:pointer}.pair{display:flex;gap:12px}figure{flex:1;min-width:0;margin:0}img{width:100%;height:auto}figcaption{font-weight:600}</style><h1>CYB staging quality review</h1><p><a href="/">Earlier comparison</a> · <a href="/renderer">Renderer comparison</a> · <a href="/latest">Latest composition run</a></p><p>Threshold 9.5/10 per site. Candidate screenshots use saved staging output. Published screenshots use the actual storefront. Automated scores do not establish human acceptance.</p>${sections}</html>`;
}
http.createServer((req,res)=>{
 try{
  const pathname=new URL(req.url,'http://127.0.0.1').pathname;
  if(req.method!=='GET'){res.writeHead(405).end();return;}
  if(['/','/renderer','/latest'].includes(pathname)){res.setHeader('Content-Type','text/html; charset=utf-8');res.end(render(pathname==='/latest'?'g':pathname==='/renderer'?'f':'e'));return;}
  const followup=pathname.match(/^\/image-g\/technology\/followup\/candidates\/([a-zA-Z0-9_-]+\.png)$/);
  if(followup){
   const f=path.join(rootFor('g'),'technology','followup','candidates',followup[1]);
   if(!fs.existsSync(f)){res.writeHead(404).end();return;}
   res.setHeader('Content-Type','image/png');fs.createReadStream(f).pipe(res);return;
  }
  const m=pathname.match(/^\/(image|image-f|image-g)\/(fashion|jewelry|restaurant|technology)\/(candidates|browser-current|browser-before|renderer-comparison-v2|renderer-comparison-v4)\/([a-zA-Z0-9_-]+\.png)$/);
  if(!m){res.writeHead(404).end();return;}
  const f=path.join(rootFor(m[1]==='image-g'?'g':m[1]==='image-f'?'f':'e'),m[2],m[3],m[4]);if(!fs.existsSync(f)){res.writeHead(404).end();return;}
  res.setHeader('Content-Type','image/png');fs.createReadStream(f).pipe(res);
 }catch{res.writeHead(500).end();}
}).listen(4790,'127.0.0.1',()=>console.log('Read-only staging review: http://127.0.0.1:4790/'));
