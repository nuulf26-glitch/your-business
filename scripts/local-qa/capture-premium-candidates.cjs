// Read-only replay of the actual versioned staging candidates. No AI requests.
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('@playwright/test');
const {PrismaClient}=require('../../backend/node_modules/@prisma/client');
const url=new URL(process.env.DATABASE_URL||'postgresql://invalid');
if(process.env.NODE_ENV!=='test'||url.hostname!=='127.0.0.1'||url.pathname!=='/cyb_live_qa')throw Error('Isolated QA database required.');
const run=process.env.CYB_QA_RUN||'final-20261224-e';
if(!['final-20261224-e','final-20261224-f','final-20261224-g'].includes(run))throw Error('Invalid QA run.');
const root=path.resolve('.local-qa/live-provider',run);
const industries=process.argv.slice(2);
const followup=process.env.CYB_QA_WORKFLOW_FOLLOWUP==='1';
if(followup&&(run!=='final-20261224-g'||industries.length!==1||industries[0]!=='technology'))
 throw Error('Only the isolated technology follow-up is supported.');
if(!industries.length||industries.some(i=>!['fashion','jewelry','restaurant','technology'].includes(i)))throw Error('Select industries.');
const db=new PrismaClient();
function save(file,data){fs.writeFileSync(file+'.tmp',JSON.stringify(data,null,2),{mode:0o600});fs.renameSync(file+'.tmp',file);}
(async()=>{
 const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
 try{for(const industry of industries){
  const dir=path.join(root,industry),state=JSON.parse(fs.readFileSync(path.join(dir,'state.json')));
  if(!state.complete)throw Error('Completed publication required.');
  const recheckFile=path.join(dir,'recheck-state.json');
  const recheck=fs.existsSync(recheckFile)?JSON.parse(fs.readFileSync(recheckFile)):null;
  const followupState=followup?JSON.parse(fs.readFileSync(path.join(dir,'followup/state.json'))):null;
  const job=await db.websiteGenerationJob.findFirst({where:{requestId:followupState?.requestId||(recheck?.complete?recheck.requestId:state.requestId)}});
  const business=await db.business.findUnique({where:{slug:state.slug}});
  if(job?.status!=='completed'||business?.settings?.syntheticQA!==true||job.ownerId!==business.ownerId)throw Error('Synthetic completed job required.');
  const rows=await db.product.findMany({where:{businessId:business.id},select:{id:true,name:true,data:true}});
  const products=rows.filter(r=>!['hidden','archived'].includes(r.data?.status)).map(r=>({...r.data,id:r.id,name:r.name}));
  const catalog=business.settings.businessCatalog||{};
  const checkpoints=followup?{'candidate-v0':{model:JSON.parse(fs.readFileSync(path.join(dir,'followup/recompiled.json'))).model}}:job.checkpoints||{};
  const out=path.join(dir,...(followup?['followup','candidates']:['candidates']));fs.mkdirSync(out,{recursive:true,mode:0o700});
  const file=path.join(out,'manifest.json'),manifest=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):{entries:[]};
  for(const version of [0,1]){
   const candidate=checkpoints['candidate-v'+version];if(!candidate?.model)continue;
   const targets=[...candidate.model.pages.map(p=>({id:p.id,slug:p.slug})),...products.map(p=>({id:'product-'+p.id,productId:p.id}))];
   const {prepareVisualAssets}=require('../../backend/dist/visual-private-assets');
   const visual=await prepareVisualAssets({model:candidate.model,products,catalog},async id=>{
    if(!['final-20261224-f','final-20261224-g'].includes(run))throw Error('Private fixture unavailable.');
    const asset=await db.mediaAsset.findFirst({where:{id,ownerId:state.ownerId||job.ownerId,status:'READY'}});
    const store=path.join(root,'media-store'),manifest=JSON.parse(fs.readFileSync(path.join(store,'manifest.json')));
    const entry=asset&&manifest[asset.objectKey];
    if(!entry||entry.file!==id)throw Error('Owned fixture not found.');
    const bytes=fs.readFileSync(path.join(store,id));
    if(require('node:crypto').createHash('sha256').update(bytes).digest('base64')!==asset.checksum)
      throw Error('Fixture checksum mismatch.');
    return 'data:'+asset.contentType+';base64,'+bytes.toString('base64');
   });
   const context=await browser.newContext({serviceWorkers:'block',reducedMotion:'reduce'});
   try{
   await context.route('**/*',r=>new URL(r.request().url()).origin==='http://127.0.0.1:4789'?r.continue():r.abort());
   await context.addInitScript(data=>{
    const query=new URLSearchParams(location.search);
    window.__CYB_VISUAL_INPUT__={...data,slug:query.get('slug')||'',productId:query.get('productId')||undefined,
      device:query.get('device')};
   },visual);
   const page=await context.newPage();
   for(const target of targets)for(const width of [1440,768,390]){
    const key=['v'+version,target.id,width].join('-');if(manifest.entries.some(e=>e.key===key))continue;
     const query=new URLSearchParams({slug:target.slug||'',productId:target.productId||'',
       device:width===390?'mobile':width===768?'tablet':'desktop'});
     await page.setViewportSize({width,height:900});
     await page.goto('http://127.0.0.1:4789/visual-render.html?'+query,{waitUntil:'load',timeout:30000});
     await page.locator(target.productId?'.product-page':'.cyb-site').first().waitFor({timeout:20000});
     const checks=await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(async i=>{i.loading='eager';try{await i.decode();}catch{}}));
      return {overflow:document.documentElement.scrollWidth>innerWidth+1,brokenImages:[...document.images].filter(i=>!i.naturalWidth).map(i=>i.alt)};});
     await page.screenshot({path:path.join(out,key+'.png'),fullPage:true,timeout:30000});
     manifest.entries.push({key,version,page:target.id,width,...checks});save(file,manifest);
   }
   }finally{await context.close();}
  }
  save(path.join(out,'assessment.json'),{source:'Actual saved candidate checkpoints, rendered locally',
   initial:checkpoints['candidate-v0']?.assessment||null,comparison:checkpoints['candidate-comparison']||null,
   reassessed:checkpoints.reassessed||null,best:checkpoints['best-candidate']||null});
  console.log(industry,'candidate captures',manifest.entries.length);
 }}finally{await browser.close();await db.$disconnect();}
})().catch(e=>{console.error('Candidate capture stopped:',e.message.slice(0,140));process.exitCode=1;});
