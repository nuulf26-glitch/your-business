// Recompile the saved live workflow draft with the updated compiler. No network
// calls. The original layout plan is reused and may require safe placement repair.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{DatabaseSync}=require('node:sqlite');
const url=new URL(process.env.DATABASE_URL||'postgresql://invalid');
if(process.env.NODE_ENV!=='test'||url.hostname!=='127.0.0.1'||url.pathname!=='/cyb_live_qa')throw Error('Isolated QA required.');
const {PrismaClient}=require('../../backend/node_modules/@prisma/client');
const {runFlexibleWebsiteExperiment}=require('../../backend/dist/flexible-website-generator');
const {selectEditorialImage,editorialIndustry}=require('../../backend/dist/builder-editorial');
const {merchantDesignContext}=require('../../backend/dist/merchant-design-context');
const root=path.resolve('.local-qa/live-provider'),dir=path.join(root,'final-20261224-g/technology/followup');
const state=JSON.parse(fs.readFileSync(path.join(dir,'state.json')));
const original=JSON.parse(fs.readFileSync(path.join(dir,'result.json')));
const db=new PrismaClient(),ledger=new DatabaseSync('artifacts/visual-builder/budget.sqlite',{readOnly:true});
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
function receipt(usage){
 const matches=ledger.prepare("SELECT stage,model FROM reservations WHERE status='completed' AND model=?").all(usage.model).flatMap(row=>{
  if(!row.stage.startsWith('authenticated-live-'))return [];
  const file=path.join(root,row.stage.slice('authenticated-live-'.length)+'.json');
  if(!fs.existsSync(file))return [];
  const data=JSON.parse(fs.readFileSync(file));
  if(data.usage?.input_tokens!==usage.inputTokens||data.usage?.output_tokens!==usage.outputTokens)return [];
  return [{stage:row.stage,output:JSON.parse(data.output_text||data.output?.flatMap(x=>x.content||[]).find(x=>x.type==='output_text')?.text)}];
 });
 if(matches.length!==1)throw Error('Unique saved usage receipt unavailable.');
 return matches[0];
}
(async()=>{try{
 const job=await db.websiteGenerationJob.findFirst({where:{requestId:state.requestId}});
 const business=job&&await db.business.findFirst({where:{id:job.input.businessId,ownerId:job.ownerId}});
 if(job?.status!=='completed'||business?.settings?.syntheticQA!==true)throw Error('Verified synthetic job required.');
 const rows=await db.product.findMany({where:{businessId:business.id},select:{name:true,data:true}});
 if(rows.length)throw Error('This replay only supports the technology fixture without products.');
 const dto=job.input.dto,brief=dto.prompt+' ',assets=[];
 for(const alternate of [false,true]){
  const image=selectEditorialImage(editorialIndustry(business.category,brief),brief,alternate,false);
  if(image&&!assets.some(x=>x.url===image.image))assets.push({id:'editorial-'+assets.length,url:image.image,alt:image.alt||''});
 }
 const catalog=business.settings.businessCatalog||business.settings.catalog||{},active=k=>Array.isArray(catalog[k])&&catalog[k].some(x=>x.active!==false);
 const capabilities={commerce:false,menu:active('menu'),
  ...Object.fromEntries(['plans','integrations','projects','useCases','services'].filter(active).map(k=>[k,true])),
  ...(catalog.hours&&Object.values(catalog.hours).some(x=>x?.closed===true||(x?.open&&x?.close))?{hours:true}:{}),
  booking:active('services')};
 const merchant={name:dto.businessName?.trim()||business.name,brief,language:'en',industry:business.category,assets,
  catalogContext:merchantDesignContext([],catalog),capabilities};
 const draft=receipt(original.generationUsage[0]),layout=receipt(original.generationUsage[1]);
 if(!draft.output.artDirection||!layout.output.pages?.[0]?.nodes)throw Error('Unexpected saved response shapes.');
 const replay=await runFlexibleWebsiteExperiment(merchant,async(stage,input)=>{
  if(stage==='draft'){
   const body={model:original.generationUsage[0].model,reasoning:{effort:'low'},max_output_tokens:16000,instructions:String(input.instructions),
    input:JSON.stringify({...input,instructions:undefined,schema:undefined}),
    text:{format:{type:'json_schema',name:'cyb_flexible_'+stage,strict:true,schema:input.schema}}};
   if(draft.stage!=='authenticated-live-'+hash(JSON.stringify(body)))throw Error('Draft identity mismatch.');
   return draft.output;
  }
  return layout.output;
 });
 const previews=replay.model.pages.map(p=>({title:p.title,preview:!!p.sections[0]?.interfacePreview}));
 if(!previews.some(p=>p.preview&&/workflow/i.test(p.title)))throw Error('Workflow preview was not applied.');
 fs.writeFileSync(path.join(dir,'recompiled.json'),JSON.stringify({...replay,previews,
  evidence:'Saved live draft and layout replayed through the updated compiler without a new provider call. Layout may be repaired.'},null,2),{mode:0o600});
 console.log('Saved live draft recompiled; workflow previews:',previews.filter(p=>p.preview).map(p=>p.title).join(', '));
}finally{ledger.close();await db.$disconnect();}})().catch(e=>{console.error('Replay stopped:',e.message);process.exitCode=1;});
