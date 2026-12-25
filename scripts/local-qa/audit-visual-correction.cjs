// Read-only replay of saved synthetic QA candidates. No provider requests.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {chromium}=require('@playwright/test');
const {PrismaClient}=require('../../backend/node_modules/@prisma/client');
const {prepareVisualAssets}=require('../../backend/dist/visual-private-assets');
const {applyWebsiteVisualReview}=require('../../backend/dist/website-visual-review');
const {withMobileCropCorrections}=require('../../backend/dist/visual-correction-pipeline');
const {measureMobileStoryCrops}=require('../visual-builder/render-diagnostics.cjs');
const url=new URL(process.env.DATABASE_URL||'postgresql://invalid');
if(process.env.NODE_ENV!=='test'||url.hostname!=='127.0.0.1'||url.pathname!=='/cyb_live_qa')throw Error('Isolated QA required.');
const root=path.resolve('.local-qa/live-provider/final-20261224-g'),db=new PrismaClient();
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const save=(f,v)=>{fs.writeFileSync(f+'.tmp',JSON.stringify(v,null,2),{mode:0o600});fs.renameSync(f+'.tmp',f);};
(async()=>{
 const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
 try{for(const industry of process.argv.slice(2)){
  if(!['fashion','jewelry','restaurant','technology'].includes(industry))throw Error('Invalid scope.');
  const dir=path.join(root,industry),state=read(path.join(dir,'state.json'));
  const reFile=path.join(dir,'recheck-state.json'),re=fs.existsSync(reFile)?read(reFile):null;
  const job=await db.websiteGenerationJob.findFirst({where:{requestId:re?.complete?re.requestId:state.requestId}});
  const business=await db.business.findUnique({where:{slug:state.slug}});
  if(!state.complete||job?.status!=='completed'||business?.settings?.syntheticQA!==true||job.ownerId!==business.ownerId)
   throw Error('Owned synthetic completed job required.');
  const cp=job.checkpoints,initial=cp['candidate-v0']?.model,assessment=cp['candidate-v0']?.assessment;
  if(!initial||!assessment)throw Error('Saved candidate required.');
  const products=(await db.product.findMany({where:{businessId:business.id}}))
   .filter(r=>!['hidden','archived'].includes(r.data?.status)).map(r=>({...r.data,id:r.id,name:r.name}));
  const catalog=business.settings.businessCatalog||{};
  const assets=async model=>prepareVisualAssets({model,products,catalog},async id=>{
   const asset=await db.mediaAsset.findFirst({where:{id,ownerId:business.ownerId,status:'READY'}});
   const store=path.join(root,'media-store'),manifest=read(path.join(store,'manifest.json'));
   if(!asset||manifest[asset.objectKey]?.file!==id)throw Error('Owned fixture unavailable.');
   const bytes=fs.readFileSync(path.join(store,id));
   if(crypto.createHash('sha256').update(bytes).digest('base64')!==asset.checksum)throw Error('Fixture checksum mismatch.');
   return 'data:'+asset.contentType+';base64,'+bytes.toString('base64');
  });
  const origin='http://127.0.0.1:4789',out=path.join(dir,'correction-audit-local');
  fs.mkdirSync(out,{recursive:true,mode:0o700});
  async function visit(visual,fn){
   const context=await browser.newContext({serviceWorkers:'block',reducedMotion:'reduce'});
   try{
    await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
    await context.addInitScript(data=>{const q=new URLSearchParams(location.search);
     window.__CYB_VISUAL_INPUT__={...data,slug:q.get('slug')||'',device:q.get('device')};},visual);
    const page=await context.newPage();
    return await fn(async(target,width,file)=>{
     const device=width===390?'mobile':width===768?'tablet':'desktop';
     const query=new URLSearchParams({slug:target.slug||'',device});
     await page.setViewportSize({width,height:900});
     await page.goto(origin+'/visual-render.html?'+query,{waitUntil:'load',timeout:30000});
     await page.locator('.cyb-site').waitFor({timeout:20000});
     await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(async i=>{
      i.loading='eager';try{await i.decode();}catch{}}));});
     const risks=width===390?await page.evaluate(measureMobileStoryCrops):[];
     const checks=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth+1,
      broken:[...document.images].filter(i=>!i.naturalWidth).length}));
     if(file)await page.screenshot({path:path.join(out,file),fullPage:true,timeout:30000});
     return {risks,...checks};
    });
   }finally{await context.close();}
  }
  const frames=[];
  await visit(await assets(initial),async render=>{
   for(const p of initial.pages){
    const check=await render(p,390);
    frames.push({pageId:p.id,device:'mobile',image:'',storyCropRisks:check.risks});
   }
  });
  const proposals=withMobileCropCorrections(initial,frames,assessment.corrections||[]);
  const replay=applyWebsiteVisualReview(initial,proposals,products.map(p=>p.id));
  const changed=new Set(replay.changes.map(c=>c.pageId));
  if(replay.changes.some(c=>c.action==='product-layout'))for(const p of initial.pages)changed.add(p.id);
  const entries=[];
  await visit(await assets(replay.model),async render=>{
   for(const p of replay.model.pages.filter(p=>changed.has(p.id)))for(const width of [1440,768,390]){
    const file='after-'+p.id+'-'+width+'.png';
    entries.push({pageId:p.id,width,file,...await render(p,width,file)});
   }
  });
  const counts=arr=>Object.fromEntries([...new Set(arr)].map(x=>[x,arr.filter(y=>y===x).length]));
  const paired=(assessment.criteria||[]).flatMap(a=>{
   const b=cp.reassessed?.criteria?.find(c=>c.name===a.name);
   return typeof a.score==='number'&&typeof b?.score==='number'?[{name:a.name,before:a.score,after:b.score}]:[];
  });
  const batchCount=Math.ceil((initial.pages.length+products.length)/2);
  const batches=Object.keys(cp).filter(k=>/^visual-review-\d+-response$/.test(k))
   .sort((a,b)=>Number(a.split('-')[2])-Number(b.split('-')[2])).slice(0,batchCount).map(k=>cp[k]);
  const spread=Object.fromEntries(['originality','layout','typography','imagery','responsive design'].map(name=>{
   const scores=batches.flatMap(b=>(b.criteria||[]).filter(c=>c.name?.toLowerCase()===name&&typeof c.score==='number').map(c=>c.score));
   return [name,{count:scores.length,min:scores.length?Math.min(...scores):null,max:scores.length?Math.max(...scores):null}];
  }));
  const report={source:'Saved candidate and saved model review; new local render only, no new AI scores.',
   historical:{pairedCriteria:paired.length,before:paired.length?paired.reduce((s,c)=>s+c.before,0)/paired.length:null,
    after:paired.length?paired.reduce((s,c)=>s+c.after,0)/paired.length:null,
    regressions:paired.filter(c=>c.after<c.before).map(c=>c.name),initialBatchSpread:spread,
    screenshotCount:read(path.join(dir,'candidates/manifest.json')).entries.length},
   originalChanges:cp['candidate-v1']?.changes?.length||0,proposalCount:assessment.corrections?.length||0,
   proposalActions:counts((assessment.corrections||[]).map(c=>c.action)),
   mobileCropRisksBefore:frames.reduce((n,f)=>n+(f.storyCropRisks||[]).length,0),
   replayChanges:replay.changes.map(({pageId,sectionId,action})=>({pageId,sectionId,action})),
   decisions:counts(replay.decisions.map(d=>d.status)),entries};
  save(path.join(out,'report.json'),report);
  console.log(industry,JSON.stringify({originalChanges:report.originalChanges,proposalCount:report.proposalCount,
   mobileCropRisksBefore:report.mobileCropRisksBefore,replayChanges:report.replayChanges.length,
   decisions:report.decisions,screenshots:entries.length,overflow:entries.filter(e=>e.overflow).length,
   broken:entries.filter(e=>e.broken).length,remainingCropRisks:entries.reduce((n,e)=>n+e.risks.length,0)}));
 }}finally{await browser.close();await db.$disconnect();}
})().catch(e=>{console.error('Offline replay stopped:',e.message.slice(0,160));process.exitCode=1;});
