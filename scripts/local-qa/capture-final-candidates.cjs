// Render saved QA candidates locally. This script never calls a provider.
const fs=require('node:fs'),path=require('node:path');
const url=new URL(process.env.DATABASE_URL||'postgresql://invalid');
if(process.env.NODE_ENV!=='test'||url.hostname!=='127.0.0.1'||url.pathname!=='/cyb_live_qa')
 throw Error('Isolated QA required.');
const run=process.argv[2],industry=process.argv[3];
if(!/^final-[a-z0-9-]{8,60}$/.test(run||'')||!['technology','fashion','jewelry','restaurant'].includes(industry))
 throw Error('A QA run and industry are required.');
const {PrismaClient}=require('../../backend/node_modules/@prisma/client');
const {chromium}=require('@playwright/test'),db=new PrismaClient();
const root=path.resolve('.local-qa/live-provider',run),state=JSON.parse(fs.readFileSync(path.join(root,industry,'state.json')));
const out=path.join(root,industry,'candidates');fs.mkdirSync(out,{recursive:true,mode:0o700});
function save(data){const f=path.join(out,'manifest.json');fs.writeFileSync(f+'.tmp',JSON.stringify(data,null,2),{mode:0o600});fs.renameSync(f+'.tmp',f);}
(async()=>{
 let browser;
 try{
  const job=await db.websiteGenerationJob.findFirst({where:{requestId:state.requestId}});
  if(!job?.checkpoints?.generated)throw Error('Generated checkpoint unavailable.');
  const business=await db.business.findFirst({where:{id:job.input.businessId,ownerId:job.ownerId}});
  if(!business||business.settings?.syntheticQA!==true)throw Error('Synthetic QA business required.');
  const rows=await db.product.findMany({where:{businessId:business.id},select:{id:true,name:true,data:true}});
  const products=rows.filter(r=>!['hidden','archived'].includes(r.data?.status)).map(r=>({...r.data,id:r.id,name:r.name}));
  const catalog=business.settings.businessCatalog||{},initial=job.checkpoints.generated,proposed=job.checkpoints.corrected;
  const phases=[['initial',initial],...(proposed?[['proposed',proposed]]:[])];
  // Published pages are captured separately. Compare every changed page in
  // both versions and one product when a shared product layout changed.
  const changed=new Set(initial.pages.filter(p=>!proposed||JSON.stringify(p)!==JSON.stringify(proposed.pages.find(q=>q.id===p.id))).map(p=>p.id));
  if(!changed.size&&initial.pages.length)changed.add(initial.pages[0].id);
  const productChanged=proposed&&initial.productPageLayout!==proposed.productPageLayout;
  const manifestFile=path.join(out,'manifest.json');
  const manifest=fs.existsSync(manifestFile)?JSON.parse(fs.readFileSync(manifestFile)):{source:'Saved isolated checkpoints',entries:[]};
  browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
  for(const [phase,model] of phases){
   const views=[...model.pages.filter(p=>changed.has(p.id)).map(p=>({id:p.id,slug:p.slug})),
     ...(productChanged?products.slice(0,1).map(p=>({id:'product:'+p.id,productId:p.id})):[])];
   for(const view of views)for(const device of ['desktop','mobile']){
    const key=phase+'-'+view.id.replace(/[^a-zA-Z0-9_-]/g,'_')+'-'+device;
    if(manifest.entries.some(e=>e.key===key))continue;
    const context=await browser.newContext({viewport:device==='desktop'?{width:1280,height:800}:{width:390,height:844},serviceWorkers:'block'});
    try{
     await context.route('**/*',r=>new URL(r.request().url()).origin==='http://127.0.0.1:4782'?r.continue():r.abort());
     await context.addInitScript(data=>{window.__CYB_VISUAL_INPUT__=data},{model,products,catalog,slug:view.slug,productId:view.productId,device});
     const page=await context.newPage();
     await page.goto('http://127.0.0.1:4782/visual-render.html',{waitUntil:'networkidle',timeout:30000});
     await page.locator(view.productId?'.product-page':'.cyb-site').waitFor({timeout:15000});
     await page.screenshot({path:path.join(out,key+'.png'),fullPage:true,timeout:30000});
     manifest.entries.push({key,phase,view:view.id,device,file:key+'.png'});save(manifest);
    }finally{await context.close();}
   }
  }
  console.log(industry,'saved',manifest.entries.length,'candidate screenshots');
 }finally{await browser?.close();await db.$disconnect();}
})().catch(e=>{console.error('Candidate capture stopped:',e.message.slice(0,180));process.exitCode=1;});
