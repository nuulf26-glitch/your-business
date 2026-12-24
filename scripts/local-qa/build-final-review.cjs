// Build a local evidence index from isolated jobs. No provider or production access.
const fs=require('node:fs'),path=require('node:path');
const url=new URL(process.env.DATABASE_URL||'postgresql://invalid'),run=process.argv[2];
if(process.env.NODE_ENV!=='test'||url.hostname!=='127.0.0.1'||url.pathname!=='/cyb_live_qa'||
 !/^final-[a-z0-9-]{8,60}$/.test(run||''))throw Error('Isolated QA required.');
const {PrismaClient}=require('../../backend/node_modules/@prisma/client'),db=new PrismaClient();
const root=path.resolve('.local-qa/live-provider'),esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const read=f=>fs.existsSync(f)?JSON.parse(fs.readFileSync(f)):null;
const link=(href,label)=>'<a href="'+esc(href)+'">'+esc(label)+'</a>';
const visualNotes={
 technology:'The workspace preview is interactive and specific to supplied use cases. It remains a labeled illustration, with limited visual depth compared with a real product screenshot.',
 fashion:'The four-product selection now aligns cleanly. Collection introductions use matching merchant product images and links. The editorial hero features eveningwear while the catalog includes neutral tailoring.',
 jewelry:'The gallery now aligns product images and the commission inquiry is prominent. The editorial hero and its two captions still need closer art-direction review.',
 restaurant:'The mobile menu remains a long single-column journey. The price wrapping defect was fixed. The initial automated review also flagged dark hero photography.'
};
async function section(siteRun,industry,route,label){
 const dir=path.join(root,siteRun,industry),state=read(path.join(dir,'state.json'));
 const accounts=read(path.join(root,siteRun,'accounts.json'));
 const job=await db.websiteGenerationJob.findFirst({where:{requestId:accounts[industry].requestId}});
 if(!state?.complete||job?.status!=='completed'||state.slug!==siteRun+'-'+industry)throw Error('Completed isolated site required.');
 const browser=read(path.join(dir,'browser-current/manifest.json'));
 const original=read(path.join(dir,'browser/manifest.json'));
 const candidates=read(path.join(dir,'candidates/manifest.json')),cp=job.checkpoints||{};
 const before=cp.reviewed?.criteria||[],after=cp.reassessed?.criteria||[];
 const reviewDir=path.join(dir,'current-review');
 const files=fs.existsSync(reviewDir)?fs.readdirSync(reviewDir):[];
 const batches=files.filter(f=>/^batch-\d+\.json$/.test(f))
  .sort((a,b)=>a.localeCompare(b,undefined,{numeric:true})).map(f=>{
   const updated=f.replace('.json','-v2.json'),candidate=files.includes(updated)?read(path.join(reviewDir,updated)):null;
   return candidate?.status==='completed'?candidate:read(path.join(reviewDir,f));
  }).filter(b=>b.status==='completed');
 const current=name=>{
  const values=batches.map(b=>({weight:b.views?.length||1,criterion:b.result?.criteria?.find(c=>c.name?.toLowerCase()===name.toLowerCase())}));
  if(!values.length||values.some(v=>typeof v.criterion?.score!=='number'))return 'Unscored';
  return (values.reduce((s,v)=>s+v.criterion.score*v.weight,0)/values.reduce((s,v)=>s+v.weight,0)).toFixed(2);
 };
 const rows=before.map(c=>{const next=after.find(a=>a.name===c.name);return '<tr><th scope="row">'+esc(c.name)+'</th><td>'+esc(c.score??'Unscored')+'</td><td>'+esc(next?.score??'Unscored')+'</td><td>'+esc(current(c.name))+'</td><td>'+esc(c.evidence)+'</td></tr>';}).join('');
 const currentEvidence=batches.map(b=>'<li><strong>'+esc((b.views||[]).join(', '))+'</strong><ul>'+((b.result?.criteria||[]).map(c=>'<li>'+esc(c.name)+' · '+esc(c.score??'Unscored')+' · '+esc(c.evidence)+'</li>').join(''))+'</ul></li>').join('');
 const entries=browser?.entries||[],flags=entries.filter(e=>e.violations.length||e.brokenImages.length||e.overflow);
 const shots=entries.map(e=>link(route+'/browser-current/'+encodeURIComponent(e.screenshot),(e.h1?.[0]||e.key)+' · '+e.width)).join(' · ');
 const previous=(original?.entries||[]).map(e=>link(route+'/browser/'+encodeURIComponent(e.screenshot),e.key)).join(' · ');
 const proposed=(candidates?.entries||[]).map(e=>link(route+'/candidates/'+encodeURIComponent(e.file),e.key)).join(' · ');
 const replay=read(path.join(dir,'replay/manifest.json'));
 const replays=(replay?.entries||[]).map(e=>link(route+'/replay/'+encodeURIComponent(e.file),e.page+' '+e.device)).join(' · ');
 const gridBefore=fs.existsSync(path.join(dir,'grid-before'))?fs.readdirSync(path.join(dir,'grid-before'))
  .filter(f=>/^[a-zA-Z0-9_-]+\.png$/.test(f)).map(f=>link(route+'/grid-before/'+f,f)).join(' · '):'';
 const pageBefore=fs.existsSync(path.join(dir,'page-before'))?fs.readdirSync(path.join(dir,'page-before'))
  .filter(f=>/^[a-zA-Z0-9_-]+\.png$/.test(f)).map(f=>link(route+'/page-before/'+f,f)).join(' · '):'';
 const pageBeforeNames=pageBefore?fs.readdirSync(path.join(dir,'page-before')):[];
 const pairFile=pageBeforeNames.includes('page-0-1440.png')?'page-0-1440.png':gridBefore?'page-0-1440.png':pageBefore?'page-1-390.png':null;
 const beforeFolder=pageBeforeNames.includes('page-0-1440.png')?'page-before':gridBefore?'grid-before':'page-before';
 const pair=pairFile?`<div class="pair">${['before','after'].map((phase)=>{
  const folder=phase==='after'?'browser-current':beforeFolder,href=route+'/'+folder+'/'+pairFile;
  return `<figure><a href="${esc(href)}"><img src="${esc(href)}" alt="${esc(label+' '+phase+' correction')}"></a><figcaption>${phase} correction</figcaption></figure>`;
 }).join('')}</div>`:'';
 return `<section><h2>${esc(label)}</h2><p>${link('http://127.0.0.1:4175/store/'+state.slug,'Open published staging site')}</p>
 <p><strong>Assistant visual observations</strong> ${esc(industry==='restaurant'&&siteRun===run?'Historical pilot retained for comparison. The fresh restaurant validation appears below.':visualNotes[industry])}</p>
 <p>Automatic candidate selected ${esc(cp['best-candidate']?.version??'unknown')}. ${esc(cp['best-candidate']?.reason||'')} Human acceptance pending.</p>
 <p>Current published browser evidence ${entries.length} page and viewport combinations. ${flags.length} with automated accessibility, image or overflow flags.</p>
 ${pair}
 <details><summary>Current published screenshots</summary><p>${shots||'Pending'}</p></details>
 <details><summary>Original published screenshots</summary><p>${previous||'Unavailable'}</p></details>
 <details><summary>Candidate screenshots</summary><p>${proposed||'Unavailable'}</p></details>
 ${gridBefore?'<details><summary>Before the home gallery alignment fix</summary><p>'+gridBefore+'</p></details>':''}
 ${pageBefore?'<details><summary>Before the collection and menu improvements</summary><p>'+pageBefore+'</p></details>':''}
 ${replays?'<details><summary>Non-billable compiler replay</summary><p>'+replays+'</p></details>':''}
 <p>Current published review: ${batches.length} automated batches. Product detail review covers up to two representative products per site; all discovered products have browser checks. Current scores are weighted by views per batch and remain unscored if any batch lacks evidence.</p>
 <table><thead><tr><th>Criterion</th><th>Initial AI</th><th>Proposed AI</th><th>Current AI</th><th>Initial evidence</th></tr></thead><tbody>${rows}</tbody></table>
 <details><summary>Current AI evidence by page batch</summary><ol>${currentEvidence||'<li>Pending</li>'}</ol></details></section>`;
}
(async()=>{
 const blocks=[];
 for(const industry of ['technology','fashion','jewelry','restaurant'])
  blocks.push(await section(run,industry,industry,industry+' · original pilot'));
 if(run==='final-20261224-b'&&fs.existsSync(path.join(root,'final-20261224-c/restaurant/state.json')))
  blocks.push(await section('final-20261224-c','restaurant','fresh-restaurant','Restaurant · fresh targeted validation'));
 const html='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CYB staging acceptance evidence</title><style>body{font:16px/1.55 system-ui;max-width:1100px;margin:auto;padding:24px;color:#182330}section{border-top:1px solid #bbc5d0;padding:22px 0}table{border-collapse:collapse;width:100%}th,td{text-align:left;vertical-align:top;border:1px solid #bbc5d0;padding:8px}a{color:#174e95}details{margin:12px 0}summary{cursor:pointer}p{overflow-wrap:anywhere}.pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}.pair figure{margin:0}.pair img{width:100%;height:360px;object-fit:contain;object-position:top;background:#f1f4f7}@media(max-width:700px){table{display:block;overflow:auto}.pair img{height:220px}}</style><h1>CYB staging acceptance evidence</h1><p><strong>NO-GO · 9.5/10 not verified.</strong> Scores are automated batch assessments of saved candidates, not independent human acceptance. Unscored criteria require separate testing. Screenshots use the current renderer and can differ from the original review. Compiler replays are non-billable and have no fresh AI score until reviewed.</p><p>Review desktop and mobile pages, product details, keyboard navigation, screen-reader landmarks, form feedback and the editor. Record reviewer, device, date, evidence and individual scores before acceptance.</p>'+blocks.join('')+'</html>';
 fs.writeFileSync(path.join(root,run,'review.html'),html,{mode:0o600});console.log('Wrote isolated acceptance evidence index.');
})().catch(e=>{console.error(e.message);process.exitCode=1}).finally(()=>db.$disconnect());
