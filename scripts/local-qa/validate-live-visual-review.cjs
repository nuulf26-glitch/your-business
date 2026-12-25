// One isolated acceptance run of the existing visual correction pipeline.
// Default is non-billable. --execute permits at most six review requests.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {execFileSync}=require('node:child_process'),{chromium}=require('@playwright/test');
const {PrismaClient}=require('../../backend/node_modules/@prisma/client');
const {prepareVisualAssets}=require('../../backend/dist/visual-private-assets');
const {runVisualCorrection,VISUAL_CRITERIA}=require('../../backend/dist/visual-correction-pipeline');
const {buildVisualReviewPayload,normalizeVisualAssessment}=require('../../backend/dist/visual-review-request');
const {applyWebsiteVisualReview}=require('../../backend/dist/website-visual-review');
const {measureMobileStoryCrops}=require('../visual-builder/render-diagnostics.cjs');
const {openLedger,reserve,record}=require('../visual-builder/budget.cjs');
const {stagingBridge}=require('../visual-builder/staging-bridge.cjs');
const dbUrl=new URL(process.env.DATABASE_URL||'postgresql://invalid');
if(process.env.NODE_ENV!=='test'||dbUrl.hostname!=='127.0.0.1'||dbUrl.pathname!=='/cyb_live_qa')throw Error('Isolated QA required.');
const execute=process.argv.includes('--execute'),modelName='gpt-5.4-mini-2026-03-17';
if(execute&&process.env.CYB_QA_LIVE_REVIEW_APPROVAL!=='v1-acceptance-tech-727f0ca')
 throw Error('A new explicit owner approval is required for any paid QA dispatch.');
const root=path.resolve('.local-qa/live-provider/final-20261224-g'),dir=path.join(root,'technology');
const out=path.join(dir,'v1-acceptance-review'),prefix='v1-acceptance-tech-727f0ca-review-';
const maxRun=1_350_000,maxCall=225_000,maxCalls=6,origin='http://127.0.0.1:4789';
fs.mkdirSync(out,{recursive:true,mode:0o700});
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const save=(f,v)=>{fs.writeFileSync(f+'.tmp',JSON.stringify(v,null,2),{mode:0o600});fs.renameSync(f+'.tmp',f);};
const sha=v=>crypto.createHash('sha256').update(v).digest('hex');
function auditSpend(){
 const a=JSON.parse(execFileSync(process.execPath,['scripts/local-qa/audit-spend.cjs'],{encoding:'utf8',env:process.env}));
 const extra=a.jobSettled+a.jobHolds-a.overlap;
 if(!Number.isSafeInteger(extra)||extra<0||a.conservativeExposure>27_000_000)throw Error('Ledger reconciliation required.');
 return {extra,remaining:a.remainingUnderCap};
}
function maximum(body){
 const images=body.input.flatMap(m=>m.content||[]).filter(c=>c.type==='input_image').length;
 const textBytes=Buffer.byteLength(JSON.stringify({...body,input:JSON.stringify(body.input).replace(/data:image\/[^"\s]+/g,'[image]')}),'utf8');
 if(images>4||body.model!==modelName||body.max_output_tokens!==2500)throw Error('Request outside bounds.');
 return Math.ceil((textBytes+4096+30000*images)*.75+2500*4.5+10000);
}
(async()=>{
 const db=new PrismaClient();let browser,ledger,bridge,lock;
 try{
  const state=read(path.join(dir,'state.json'));
  const job=await db.websiteGenerationJob.findFirst({where:{requestId:state.requestId}});
  const business=await db.business.findUnique({where:{slug:state.slug}});
  if(!state.complete||job?.status!=='completed'||business?.settings?.syntheticQA!==true||job.ownerId!==business.ownerId)
   throw Error('Owned synthetic completed job required.');
  const initial=job.checkpoints['candidate-v0']?.model;
  const products=(await db.product.findMany({where:{businessId:business.id}}))
   .filter(r=>!['hidden','archived'].includes(r.data?.status)).map(r=>({...r.data,id:r.id,name:r.name}));
  if(!initial||initial.pages.length!==6||products.length)throw Error('Unexpected technology scope.');
  const catalog=business.settings.businessCatalog||{};
  async function assets(model){
   return prepareVisualAssets({model,products,catalog},async id=>{
    const asset=await db.mediaAsset.findFirst({where:{id,ownerId:business.ownerId,status:'READY'}});
    const store=path.join(root,'media-store'),manifest=read(path.join(store,'manifest.json'));
    if(!asset||manifest[asset.objectKey]?.file!==id)throw Error('Owned fixture unavailable.');
    const bytes=fs.readFileSync(path.join(store,id));
    if(crypto.createHash('sha256').update(bytes).digest('base64')!==asset.checksum)throw Error('Fixture mismatch.');
    return 'data:'+asset.contentType+';base64,'+bytes.toString('base64');
   });
  }
  browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
  let round=0;
  async function render(model){
   const visual=await assets(model),context=await browser.newContext({serviceWorkers:'block',reducedMotion:'reduce'});
   const frames=[];round++;
   try{
    await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
    await context.addInitScript(data=>{const q=new URLSearchParams(location.search);
     window.__CYB_VISUAL_INPUT__={...data,slug:q.get('slug')||'',device:q.get('device')};},visual);
    const page=await context.newPage();
    for(const target of model.pages)for(const device of ['desktop','mobile']){
     await page.setViewportSize(device==='desktop'?{width:1280,height:800}:{width:390,height:844});
     await page.goto(origin+'/visual-render.html?'+new URLSearchParams({slug:target.slug||'',device}),{waitUntil:'load',timeout:30000});
     await page.locator('.cyb-site').waitFor();
     await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(async i=>{
      i.loading='eager';await i.decode();}));});
     const risks=device==='mobile'?await page.evaluate(measureMobileStoryCrops):[];
     const bytes=await page.screenshot({type:'jpeg',quality:82,fullPage:true,timeout:30000});
     const file=path.join(out,'v'+(round-1)+'-'+target.id+'-'+device+'.jpg');
     fs.writeFileSync(file,bytes,{mode:0o600});
     frames.push({pageId:target.id,device,image:'data:image/jpeg;base64,'+bytes.toString('base64'),
      ...(risks.length?{storyCropRisks:risks}:{})});
    }
    return frames;
   }finally{await context.close();}
  }
  function batches(frames,model){
   const ids=[...new Set(frames.map(f=>f.pageId))],result=[];
   for(let i=0;i<ids.length;i+=2){
    const batch=frames.filter(f=>ids.slice(i,i+2).includes(f.pageId));
    result.push({ids:ids.slice(i,i+2),payload:buildVisualReviewPayload(modelName,model,batch,products)});
   }
   return result;
  }
  // Replay the recorded reviewer response after adapter fixes. This never
  // opens the provider bridge or assigns a fresh quality score.
  if(process.argv.includes('--replay')){
   if(execute)throw Error('Replay and live execution are mutually exclusive.');
   const saved=read(path.join(out,'result.json'));
   const replay=applyWebsiteVisualReview(initial,saved.assessment.corrections);
   round=1;
   const frames=await render(replay.model);
   save(path.join(out,'offline-replay.json'),{changes:replay.changes,decisions:replay.decisions,
    renderedViews:frames.length,note:'Offline replay only. No reassessment or acceptance score.'});
   console.log('Offline replay:',replay.changes.length,'changes;',frames.length,'views.');return;
  }
  const headroom=auditSpend();
  if(headroom.remaining<maxRun)throw Error('Insufficient verified budget headroom.');
  if(execute){
   lock=fs.openSync(path.join(out,'run.lock'),'wx',0o600);
   ledger=openLedger(path.resolve('artifacts/visual-builder/budget.sqlite'));bridge=stagingBridge();
   const response=await bridge.fetch('https://api.openai.com/v1/models/'+modelName,{method:'GET'});
   const data=await response.json();
   if(!response.ok||data.id!==modelName)throw Error('Pinned model unavailable.');
  }
  let reviewRound=0;
  async function review(frames,model){
   reviewRound++;
   const requests=batches(frames,model),assessments=[];
   for(const [index,{ids,payload}] of requests.entries()){
    const stage=prefix+reviewRound+'-'+index,body=JSON.stringify(payload),digest=sha(body),amount=maximum(payload);
    if(amount>maxCall)throw Error('Per-call reservation exceeds the approved test bound.');
    if(!execute){
     assessments.push({ids,maximumMicros:amount});
     continue;
    }
    const receipt=path.join(out,stage+'.json'),prior=ledger.prepare('SELECT * FROM reservations WHERE stage=?').get(stage);
    let data;
    if(prior){
     if(prior.status!=='completed'||!fs.existsSync(receipt))throw Error('Prior request uncertain. No redispatch.');
     const saved=read(receipt);if(saved.digest!==digest)throw Error('Prior request identity mismatch.');
     data=saved.data;
    }else{
     const spent=ledger.prepare("SELECT count(*) n,coalesce(sum(CASE WHEN status='completed' AND actual IS NOT NULL THEN max(actual,0) ELSE reserved END),0) total FROM reservations WHERE stage LIKE ?").get(prefix+'%');
     if(Number(spent.n)>=maxCalls||Number(spent.total)+amount>maxRun)throw Error('Run cap reached.');
     const current=auditSpend();
     if(current.remaining<amount)throw Error('Cumulative budget exhausted.');
     const id=reserve(ledger,modelName,stage,amount,current.extra);
     save(path.join(out,stage+'.dispatch.json'),{digest,reservationId:Number(id),maximumMicros:amount});
     try{
      const response=await bridge.fetch('https://api.openai.com/v1/responses',{method:'POST',body});
      data=await response.json();
      if(!response.ok||data.model!==modelName||data.status!=='completed'||!data.usage)throw Error('Unverified response.');
      save(receipt,{digest,data});
      record(ledger,id,modelName,data.usage,'completed');
     }catch(e){
      if(ledger.prepare('SELECT status FROM reservations WHERE id=?').get(id).status==='reserved')
       record(ledger,id,modelName,null,'network-failure');
      throw Error('Review outcome uncertain or invalid. Hold retained; no retry.');
     }
    }
    const text=data.output_text||data.output?.flatMap(x=>x.content||[]).find(x=>x.type==='output_text')?.text;
    assessments.push({ids,...normalizeVisualAssessment(JSON.parse(text))});
   }
   if(!execute){
    const one=assessments.reduce((s,a)=>s+a.maximumMicros,0);
    save(path.join(out,'plan.json'),{model:modelName,sites:1,pages:6,callsMaximum:maxCalls,
     initialMaximumMicros:one,estimatedTwoRoundsMaximumMicros:one*2,runCapMicros:maxRun,
     note:'No provider requests made. Reassessment payload may differ; hard caps apply.'});
    throw Error('PLAN_ONLY');
   }
   return {findings:assessments.flatMap(a=>a.findings).slice(0,30),
    corrections:assessments.flatMap(a=>a.corrections.filter(p=>a.ids.includes(p?.pageId))).slice(0,168),
    groups:assessments.map(a=>({pageIds:a.ids,criteria:a.criteria})),
    criteria:VISUAL_CRITERIA.map(name=>{
     const values=assessments.map(a=>a.criteria.find(c=>c.name===name)),scores=values.map(c=>c?.score);
     return {name,score:scores.every(s=>typeof s==='number')?scores.reduce((a,b)=>a+b,0)/scores.length:null,
      evidence:values.map(c=>c?.evidence||'Evidence unavailable.').join(' | ').slice(0,4000)};
    })};
  }
  if(!execute){try{await review(await render(initial),initial);}catch(e){if(e.message!=='PLAN_ONLY')throw e;}
   console.log('Non-billable plan saved.');return;}
  const result=await runVisualCorrection(initial,render,review,async(stage,value)=>save(path.join(out,stage+'.json'),value),[]);
  save(path.join(out,'result.json'),{bestVersion:result.bestVersion,comparison:result.comparison,
   changes:result.changes,assessment:result.assessment});
  console.log('Controlled review completed. Best version:',result.bestVersion);
 }finally{
  if(bridge)bridge.close();if(ledger)ledger.close();if(browser)await browser.close();await db.$disconnect();
  if(lock!==undefined){fs.closeSync(lock);fs.unlinkSync(path.join(out,'run.lock'));}
 }
})().catch(e=>{console.error('Validation stopped:',e.message.slice(0,180));process.exitCode=1;});
