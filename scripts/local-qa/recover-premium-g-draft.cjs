// Recover the single verified G jewelry draft. Never dispatch to a provider.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{DatabaseSync}=require('node:sqlite');
const url=new URL(process.env.DATABASE_URL||'postgresql://invalid');
if(process.env.NODE_ENV!=='test'||url.hostname!=='127.0.0.1'||url.pathname!=='/cyb_live_qa')throw Error('Isolated QA required.');
const {PrismaClient}=require('../../backend/node_modules/@prisma/client');
const {runFlexibleWebsiteExperiment}=require('../../backend/dist/flexible-website-generator');
const {parseMerchantContent}=require('../../backend/dist/builder-strategy');
const {merchantDesignContext}=require('../../backend/dist/merchant-design-context');
const db=new PrismaClient(),ledger=new DatabaseSync('artifacts/visual-builder/budget.sqlite',{readOnly:true});
const root=path.resolve('.local-qa/live-provider'),a=JSON.parse(fs.readFileSync(path.join(root,'final-20261224-g/accounts.json'))).jewelry;
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
(async()=>{try{
 const job=await db.websiteGenerationJob.findFirst({where:{ownerId:a.userId,requestId:a.requestId}});
 const business=job&&await db.business.findFirst({where:{id:job.input.businessId,ownerId:a.userId}});
 const hold=await db.websiteJobSpend.findFirst({where:{ownerId:a.userId,requestId:a.requestId,stage:'generation'}});
 const receipt=ledger.prepare('SELECT * FROM reservations WHERE id=521').get();
 if(job?.status!=='needs-review'||business?.settings?.syntheticQA!==true||hold?.settledMicros!==null||
    receipt.status!=='completed'||!receipt.actual)throw Error('Unexpected recovery state.');
 const dto=job.input.dto,content=parseMerchantContent(dto.merchantContent);
 const rows=await db.product.findMany({where:{businessId:business.id},select:{name:true,data:true}});
 const assets=content.assets.filter(a=>a.role!=='logo').sort((a,b)=>Number(b.role==='hero')-Number(a.role==='hero'))
   .map(a=>({id:a.id,url:'/api/v1/uploads/media/'+a.id,alt:a.alt}));
 const images=new Map();
 for(const row of rows){
  const d=row.data;if(['hidden','archived'].includes(String(d?.status||'')))continue;
  for(const u of [d?.imageUrl,d?.image,...(Array.isArray(d?.media)?d.media.filter(m=>m?.type==='image').map(m=>m.url):[])]){
   const m=typeof u==='string'&&u.match(/^\/api\/v1\/uploads\/media\/([a-f0-9-]{36})$/i);
   if(m&&!images.has(m[1]))images.set(m[1],String(row.name).slice(0,160));
  }
 }
 const owned=await db.mediaAsset.findMany({where:{id:{in:[...images.keys()].slice(0,40)},ownerId:a.userId,status:'READY',contentType:{startsWith:'image/'}},select:{id:true}});
 const allowed=new Set(owned.map(x=>x.id));
 for(const [id,alt] of images){if(assets.length>=16)break;if(allowed.has(id)&&!assets.some(a=>a.id===id))assets.push({id,url:'/api/v1/uploads/media/'+id,alt});}
 const catalog=business.settings.businessCatalog||business.settings.catalog||{},active=k=>Array.isArray(catalog[k])&&catalog[k].some(x=>x.active!==false);
 const visible=rows.filter(r=>!['hidden','archived'].includes(String(r.data?.status||'')));
 const capabilities={commerce:visible.length>0,menu:active('menu'),
  ...Object.fromEntries(['plans','integrations','projects','useCases','services'].filter(active).map(k=>[k,true])),
  ...(catalog.hours&&Object.values(catalog.hours).some(x=>x?.closed===true||(x?.open&&x?.close))?{hours:true}:{}),
  booking:active('services')||(business.category==='restaurant'&&active('tables')),
  ...(visible.length?{productCount:visible.length}:{}),...(visible.some(r=>r.data?.featured===true)?{featured:true}:{}),
  ...(rows.some(r=>r.data?.status==='onSale')?{onSale:true}:{})};
 const merchant={name:dto.businessName?.trim()||business.name,brief:dto.prompt+' '+content.facts,
  language:'en',industry:business.category,assets,catalogContext:merchantDesignContext(rows.map(r=>({...r.data,name:r.name})),catalog),capabilities};
 const stop=Error('compiled');let digest,compiled=false;
 try{await runFlexibleWebsiteExperiment(merchant,async(stage,input)=>{
  if(stage==='layout'){compiled=true;throw stop;}
  const body={model:'gpt-5.4-2026-03-05',reasoning:{effort:'low'},max_output_tokens:16000,instructions:String(input.instructions),
   input:JSON.stringify({...input,instructions:undefined,schema:undefined}),
   text:{format:{type:'json_schema',name:'cyb_flexible_'+stage,strict:true,schema:input.schema}}};
  digest=hash(JSON.stringify(body));
  if(receipt.stage!=='authenticated-live-'+digest)throw Error('Draft identity mismatch.');
  const data=JSON.parse(fs.readFileSync(path.join(root,digest+'.json')));
  if(data.model!==body.model||data.status!=='completed'||!data.usage)throw Error('Invalid cached draft.');
  return JSON.parse(data.output_text||data.output?.flatMap(x=>x.content||[]).find(x=>x.type==='output_text')?.text);
 });}catch(e){if(e!==stop)throw e;}
 if(!compiled||!digest)throw Error('Draft did not compile.');
 const marker={'local-verified-draft-recovery':{digest,actualMicros:receipt.actual,verifiedAt:new Date().toISOString()}};
 const n=await db.$executeRaw`UPDATE "WebsiteGenerationJob" SET checkpoints=coalesce(checkpoints,'{}'::jsonb) || ${JSON.stringify(marker)}::jsonb,
   status='queued',"updatedAt"=now() WHERE "ownerId"=${job.ownerId} AND "requestId"=${a.requestId} AND status='needs-review'`;
 if(n!==1)throw Error('Job changed.');
 const key=hash('cyb-ai-request:'+job.ownerId+':'+a.requestId);
 await db.apiThrottleBucket.deleteMany({where:{id:key}});
 console.log('Verified jewelry draft compiled and requeued without redispatch.');
}finally{ledger.close();await db.$disconnect();}})().catch(e=>{console.error(e.message);process.exitCode=1;});
