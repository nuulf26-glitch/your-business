// Recover only the four verified local QA draft responses. No provider calls.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {DatabaseSync}=require('node:sqlite');
const url=new URL(process.env.DATABASE_URL||'postgresql://invalid');
if(process.env.NODE_ENV!=='test'||url.hostname!=='127.0.0.1'||url.pathname!=='/cyb_live_qa')
 throw Error('Isolated QA required.');
const run='final-20261224-b',root=path.resolve('.local-qa/live-provider');
const accounts=JSON.parse(fs.readFileSync(path.join(root,run,'accounts.json')));
const {PrismaClient}=require('../../backend/node_modules/@prisma/client');
const {compileFlexibleDraft,runFlexibleWebsiteExperiment}=require('../../backend/dist/flexible-website-generator');
const {selectEditorialImage,editorialIndustry}=require('../../backend/dist/builder-editorial');
const {merchantDesignContext}=require('../../backend/dist/merchant-design-context');
const db=new PrismaClient(),ledger=new DatabaseSync('artifacts/visual-builder/budget.sqlite',{readOnly:true});
const model='gpt-5.4-mini-2026-03-17';
(async()=>{
 try{
  for(const [industry,a] of Object.entries(accounts)){
   const job=await db.websiteGenerationJob.findFirst({where:{requestId:a.requestId}});
   if(!job||job.status!=='needs-review'||Object.keys(job.checkpoints||{}).length||
      job.input.dto.builderEngine!=='flexible')throw Error(industry+': unexpected job state.');
   const b=await db.business.findFirst({where:{id:job.input.businessId,ownerId:job.ownerId}});
   if(!b||b.settings?.syntheticQA!==true)throw Error('Synthetic business required.');
   const rows=await db.product.findMany({where:{businessId:b.id}}),catalog=b.settings.businessCatalog||{};
   const brief=job.input.dto.prompt+' ',assets=[];
   for(const alt of [false,true]){
    const image=selectEditorialImage(editorialIndustry(b.category,brief),brief,alt,false);
    if(image&&!assets.some(x=>x.url===image.image))assets.push({id:'editorial-'+assets.length,url:image.image,alt:image.alt||''});
   }
   const count=rows.filter(r=>!['hidden','archived'].includes(String(r.data?.status||''))).length;
   const active=k=>Array.isArray(catalog[k])&&catalog[k].some(x=>x.active!==false);
   const capabilities={commerce:count>0,menu:active('menu'),
    ...(active('plans')?{plans:true}:{}),...(active('integrations')?{integrations:true}:{}),
    ...(active('projects')?{projects:true}:{}),...(active('useCases')?{useCases:true}:{}),
    ...(active('services')?{services:true}:{}),
    ...(catalog.hours&&Object.values(catalog.hours).some(x=>x?.closed===true||(x?.open&&x?.close))?{hours:true}:{}),
    booking:active('services')||(b.category==='restaurant'&&active('tables')),
    ...(count?{productCount:count}:{}),
    ...(rows.some(r=>r.data?.featured===true&&!['hidden','archived'].includes(String(r.data?.status||'')))?{featured:true}:{}),
    ...(rows.some(r=>r.data?.status==='onSale')?{onSale:true}:{})};
   const merchant={name:job.input.dto.businessName||b.name,brief,language:'en',industry:b.category,assets,
    catalogContext:merchantDesignContext(rows.map(r=>({...r.data,name:r.name})),catalog),capabilities};
   let digest,actual,compiled=false;
   const stop=new Error('compiled');
   try{
    await runFlexibleWebsiteExperiment(merchant,async(stage,input)=>{
     if(stage==='layout'){compiled=true;throw stop;}
     const body={model,reasoning:{effort:'none'},max_output_tokens:5500,instructions:String(input.instructions),
      input:JSON.stringify({...input,instructions:undefined,schema:undefined}),
      text:{format:{type:'json_schema',name:'cyb_flexible_'+stage,strict:true,schema:input.schema}}};
     digest=crypto.createHash('sha256').update(JSON.stringify(body)).digest('hex');
     const receipt=ledger.prepare('SELECT status,actual FROM reservations WHERE stage=? ORDER BY id DESC LIMIT 1').get('authenticated-live-'+digest);
     if(receipt?.status!=='completed'||!(receipt.actual>0))throw Error('No exact settled draft receipt.');
     const response=JSON.parse(fs.readFileSync(path.join(root,digest+'.json')));
     if(response.model!==model||response.status!=='completed'||!response.usage)throw Error('Invalid provider receipt.');
     actual=receipt.actual;
     return JSON.parse(response.output_text||response.output?.flatMap(x=>x.content||[]).find(x=>x.type==='output_text')?.text);
    });
   }catch(e){if(e!==stop)throw e;}
   if(!compiled||!digest||!actual)throw Error('Draft was not verified and compiled.');
   const hold=await db.websiteJobSpend.findFirst({where:{ownerId:job.ownerId,requestId:a.requestId,stage:'generation'}});
   if(!hold||hold.settledMicros!==null)throw Error('Expected generation hold unavailable.');
   const marker={'local-verified-draft-recovery':{digest,actualMicros:actual,verifiedAt:new Date().toISOString()}};
   const n=await db.$executeRaw`UPDATE "WebsiteGenerationJob" SET checkpoints=coalesce(checkpoints,'{}'::jsonb) || ${JSON.stringify(marker)}::jsonb,
    status='queued',"updatedAt"=now() WHERE "ownerId"=${job.ownerId} AND "requestId"=${a.requestId} AND status='needs-review'`;
   if(n!==1)throw Error('Job state changed.');
   console.log(industry,'verified cached draft and requeued',actual,'micro-USD');
  }
 }finally{ledger.close();await db.$disconnect();}
})().catch(e=>{console.error('Recovery stopped:',e.message);process.exitCode=1;});
