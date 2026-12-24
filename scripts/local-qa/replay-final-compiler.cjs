// Recompile saved, exact-match provider responses without a provider connection.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{DatabaseSync}=require('node:sqlite');
const url=new URL(process.env.DATABASE_URL||'postgresql://invalid');
if(process.env.NODE_ENV!=='test'||url.hostname!=='127.0.0.1'||url.pathname!=='/cyb_live_qa')
 throw Error('Isolated QA required.');
const run=process.argv[2],industry=process.argv[3];
if(!/^final-[a-z0-9-]{8,60}$/.test(run||'')||!['technology','fashion','jewelry','restaurant'].includes(industry))
 throw Error('QA run and industry required.');
const {PrismaClient}=require('../../backend/node_modules/@prisma/client');
const {runFlexibleWebsiteExperiment}=require('../../backend/dist/flexible-website-generator');
const {selectEditorialImage,editorialIndustry}=require('../../backend/dist/builder-editorial');
const {merchantDesignContext}=require('../../backend/dist/merchant-design-context');
const {chromium}=require('@playwright/test'),db=new PrismaClient();
const ledger=new DatabaseSync('artifacts/visual-builder/budget.sqlite',{readOnly:true});
const root=path.resolve('.local-qa/live-provider'),dir=path.join(root,run,industry,'replay');
const account=JSON.parse(fs.readFileSync(path.join(root,run,'accounts.json')))[industry];
fs.mkdirSync(dir,{recursive:true,mode:0o700});
(async()=>{
 let browser;
 try{
  const job=await db.websiteGenerationJob.findFirst({where:{requestId:account.requestId}});
  const business=await db.business.findFirst({where:{id:job.input.businessId,ownerId:job.ownerId}});
  if(!business||business.settings?.syntheticQA!==true)throw Error('Synthetic business required.');
  const rows=await db.product.findMany({where:{businessId:business.id}}),catalog=business.settings.businessCatalog||{};
  // PostgreSQL may move an updated inventory row after checkout. The original
  // seed IDs preserve insertion order, which is part of the request digest.
  rows.sort((a,b)=>a.id.localeCompare(b.id));
  // The isolated acceptance checkout may have decremented stock since the
  // generation. Reconstruct the earlier snapshot in memory only, then require
  // the exact original request digest below before using any cached output.
  const orders=await db.order.findMany({where:{businessId:business.id},select:{data:true}});
  for(const order of orders)for(const item of order.data?.items||[]){
   const row=rows.find(r=>r.id===item.productId),quantity=Number(item.quantity);
   if(!row||!Number.isSafeInteger(quantity)||quantity<=0)continue;
   if(Number.isFinite(Number(row.data?.stock)))row.data.stock=Number(row.data.stock)+quantity;
   const variant=row.data?.variants?.find(v=>String(v.id||v.sku||v.name)===String(item.variantId));
   if(variant&&Number.isFinite(Number(variant.stock)))variant.stock=Number(variant.stock)+quantity;
  }
  const brief=job.input.dto.prompt+' ',assets=[];
  for(const alt of [false,true]){
   const image=selectEditorialImage(editorialIndustry(business.category,brief),brief,alt,false);
   if(image&&!assets.some(x=>x.url===image.image))assets.push({id:'editorial-'+assets.length,url:image.image,alt:image.alt||''});
  }
  const count=rows.filter(r=>!['hidden','archived'].includes(String(r.data?.status||''))).length;
  const active=k=>Array.isArray(catalog[k])&&catalog[k].some(x=>x.active!==false);
  const capabilities={commerce:count>0,menu:active('menu'),
   ...(active('plans')?{plans:true}:{}),...(active('integrations')?{integrations:true}:{}),
   ...(active('projects')?{projects:true}:{}),...(active('useCases')?{useCases:true}:{}),
   ...(active('services')?{services:true}:{}),
   ...(catalog.hours&&Object.values(catalog.hours).some(x=>x?.closed===true||(x?.open&&x?.close))?{hours:true}:{}),
   booking:active('services')||(business.category==='restaurant'&&active('tables')),
   ...(count?{productCount:count}:{}),
   ...(rows.some(r=>r.data?.featured===true&&!['hidden','archived'].includes(String(r.data?.status||'')))?{featured:true}:{}),
   ...(rows.some(r=>r.data?.status==='onSale')?{onSale:true}:{})};
  const merchant={name:job.input.dto.businessName||business.name,brief,language:'en',industry:business.category,assets,
   catalogContext:merchantDesignContext(rows.map(r=>({...r.data,name:r.name})),catalog),capabilities};
  const result=await runFlexibleWebsiteExperiment(merchant,async(stage,input)=>{
   const body={model:'gpt-5.4-mini-2026-03-17',reasoning:{effort:'none'},max_output_tokens:5500,
    instructions:String(input.instructions),input:JSON.stringify({...input,instructions:undefined,schema:undefined}),
    text:{format:{type:'json_schema',name:'cyb_flexible_'+stage,strict:true,schema:input.schema}}};
   const digest=crypto.createHash('sha256').update(JSON.stringify(body)).digest('hex');
   const receipt=ledger.prepare("SELECT status,actual FROM reservations WHERE stage=? ORDER BY id DESC LIMIT 1").get('authenticated-live-'+digest);
   if(receipt?.status!=='completed'||!(receipt.actual>0))throw Error('Exact cached '+stage+' receipt unavailable.');
   const data=JSON.parse(fs.readFileSync(path.join(root,digest+'.json')));
   if(data.model!==body.model||data.status!=='completed'||!data.usage)throw Error('Invalid cached response.');
   return JSON.parse(data.output_text||data.output.flatMap(x=>x.content||[]).find(x=>x.type==='output_text').text);
  });
  fs.writeFileSync(path.join(dir,'model.json'),JSON.stringify(result.model,null,2),{mode:0o600});
  browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
  const products=rows.filter(r=>!['hidden','archived'].includes(r.data?.status)).map(r=>({...r.data,id:r.id,name:r.name}));
  const manifest=[];
  for(const page of result.model.pages)for(const device of ['desktop','mobile']){
   const context=await browser.newContext({viewport:device==='desktop'?{width:1280,height:800}:{width:390,height:844},serviceWorkers:'block'});
   try{
    await context.route('**/*',r=>new URL(r.request().url()).origin==='http://127.0.0.1:4782'?r.continue():r.abort());
    await context.addInitScript(data=>{window.__CYB_VISUAL_INPUT__=data},{model:result.model,products,catalog,slug:page.slug,device});
    const tab=await context.newPage();await tab.goto('http://127.0.0.1:4782/visual-render.html',{waitUntil:'networkidle'});
    await tab.locator('.cyb-site').waitFor();
    await tab.locator('img').evaluateAll(async imgs=>Promise.all(imgs.map(async i=>{i.loading='eager';try{await i.decode();}catch{}})));
    const file=page.id+'-'+device+'.png';await tab.screenshot({path:path.join(dir,file),fullPage:true});
    manifest.push({page:page.title,device,file});
   }finally{await context.close();}
  }
  fs.writeFileSync(path.join(dir,'manifest.json'),JSON.stringify({source:'Non-billable compiler replay, not a fresh AI assessment',entries:manifest},null,2),{mode:0o600});
  console.log(industry,'replayed and rendered',manifest.length,'views without provider calls');
 }finally{await browser?.close();ledger.close();await db.$disconnect();}
})().catch(e=>{console.error('Replay stopped:',e.message);process.exitCode=1;});
