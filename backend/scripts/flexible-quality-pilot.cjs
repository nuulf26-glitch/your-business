// Run only from the dedicated AI staging service with an explicitly approved profile.
const {randomBytes,randomUUID,createHash}=require('node:crypto');
const {PrismaClient}=require('@prisma/client');
const argon2=require('argon2');
const env=process.env, service='srv-dbf7a6u7bikc73cevhjg', model='gpt-5.4-mini-2026-03-17';
const origin='https://getcyb-staging-web.onrender.com';
const cases=[
 ['jewelry','Pilot Jewelry','Create an appointment-led studio website for a designer who resets heirloom gemstones. Emphasize the commission process, material details and inquiry journey. Do not invent prices or credentials.',
 'On the home page, make the commission introduction more concise and preserve the other pages.'],
 ['fashion','Pilot Fashion','Create an editorial website for a modest eveningwear label. Emphasize silhouette studies, collection navigation and an inquiry route. Do not invent inventory or shipping promises.',
 'On the collection page, adjust the layout to emphasize the first image on desktop while keeping mobile stacked.'],
 ['restaurant','Pilot Restaurant','Create a welcoming neighborhood restaurant website focused on seasonal vegetarian plates. Prioritize menu discovery, visit planning and table booking when configured. Do not invent dishes, hours or availability.',
 'On the visit page, clarify the booking action without changing availability or business details.'],
 ['technology','Pilot Technology','Create a website for a document approval workflow product. Explain request, review and decision through a visual sequence and a contact journey. Do not invent metrics or customer logos.',
 'On the workflow page, make the review step heading clearer and preserve the other steps.']
];
const emit=o=>process.stdout.write('CYB_FLEX_PILOT '+JSON.stringify(o)+'\n');
function assert(ok,message){if(!ok)throw Error(message);}
async function main(){
 const expiry=Date.parse(env.CYB_AI_QA_EXPIRES_AT||'');
 let url;try{url=new URL(env.DATABASE_URL)}catch{}
 assert(env.RENDER_SERVICE_ID===service&&env.NODE_ENV==='staging'&&url?.pathname==='/getcyb_staging_db'&&env.PUBLIC_APP_URL===origin&&
  env.CYB_FLEX_BUILDER_ENABLED==='true'&&env.CYB_FLEX_PROVIDER_MODE==='live'&&env.CYB_FLEX_LIVE_APPROVED==='true'&&
  env.CYB_AI_QA_PROFILE==='flexible-4'&&env.CYB_AI_QA_ENVIRONMENT==='staging'&&env.CYB_AI_QA_STAGING_SERVICE_ID===service&&
  env.CYB_AI_QA_MAX_MICRO_USD==='660000'&&env.CYB_AI_QA_MODEL===model&&env.OPENAI_MODEL===model&&
  /^cyb-ai-quality-flex-[a-z0-9-]+@example\.test$/.test(env.CYB_AI_QA_EMAIL||'')&&
  !!env.CYB_AI_QA_RUN_ID&&expiry>Date.now()&&expiry<=Date.now()+86400000&&!!env.OPENAI_API_KEY,
  'Staging configuration failed.');
 const db=new PrismaClient();
 const marker=createHash('sha256').update('cyb-flex-pilot-start:'+env.CYB_AI_QA_RUN_ID).digest('hex');
 const ledger=createHash('sha256').update('cyb-ai-qa:'+env.CYB_AI_QA_RUN_ID).digest('hex');
 const resume=process.argv.includes('--continue-remaining');
 try{
  const identity=await db.$queryRaw`SELECT current_database() AS name`;
  assert(identity[0]?.name==='getcyb_staging_db','Database identity failed.');
  await db.$queryRaw`SELECT "id" FROM "ApiThrottleBucket" LIMIT 0`;
  const prior=await db.apiThrottleBucket.findMany({where:{id:{in:[marker,ledger]}}});
  if(resume){
   const h=s=>createHash('sha256').update(s).digest('hex');
   const keys=['draft','layout','edit'].map(k=>h('cyb-ai-qa-kind:'+env.CYB_AI_QA_RUN_ID+':'+k));
   const rows=await db.apiThrottleBucket.findMany({where:{id:{in:keys}}});
   assert(prior.length===2&&prior.find(x=>x.id===marker)?.totalHits===0&&prior.find(x=>x.id===ledger)?.totalHits===220000&&
    keys.every((k,i)=>(rows.find(x=>x.id===k)?.totalHits||0)===(i<2?2:0)), 'Resume ledger mismatch.');
  }else assert(!prior.length,'Run already started. Reconcile the ledger.');
  const provider=await fetch('https://api.openai.com/v1/models/'+model,{headers:{Authorization:'Bearer '+env.OPENAI_API_KEY},signal:AbortSignal.timeout(15000)});
  assert(provider.ok&&(await provider.json()).id===model,'Model availability failed.');
  if(process.argv.includes('--preflight')){
   if(resume){emit({event:'preflight-resume',reservedMicroUsd:220000,remaining:{draft:2,layout:2,edit:3}});return;}
   const {reserveQaCall}=require('../dist/ai-qa-budget');
   const rollback=new Error('ROLLBACK_PREFLIGHT');
   try{await db.$transaction(async tx=>{
    for(const kind of ['draft','layout','edit'])for(let i=0;i<4;i++)
      await reserveQaCall(tx,env.CYB_AI_QA_RUN_ID,env.CYB_AI_QA_EMAIL,model,'{}',env,kind);
    let blocked=false;try{await reserveQaCall(tx,env.CYB_AI_QA_RUN_ID,env.CYB_AI_QA_EMAIL,model,'{}',env,'edit');}catch{blocked=true;}
    assert(blocked,'Budget limit failed.');throw rollback;
   });}catch(e){if(e!==rollback)throw e;}
   assert(await db.apiThrottleBucket.count({where:{id:ledger}})===0,'Preflight rollback failed.');
   emit({event:'preflight',database:true,model,capMicroUsd:660000,limits:{draft:4,layout:4,edit:4},ledgerEmpty:true,transactionalGuard:true});return;
  }
  assert(process.argv.includes('--approved-paid-run'),'Explicit run flag required.');
  if(!resume){
   const start=await db.$queryRaw`INSERT INTO "ApiThrottleBucket" ("id","totalHits","expiresAt","updatedAt") VALUES (${marker},0,now()+interval '365 days',now()) ON CONFLICT ("id") DO NOTHING RETURNING "id"`;
   assert(start.length===1,'Run already started.');
  }
  const password=randomBytes(48).toString('base64url');
  const hash=await argon2.hash(password);
  let user=await db.user.findUnique({where:{email:env.CYB_AI_QA_EMAIL},include:{businesses:true}});
  if(resume){
   assert(user?.fullName==='Synthetic flexible quality QA'&&user.businesses.length===1&&user.businesses[0].slug.startsWith('flex-qa-'),'Unexpected synthetic owner.');
   await db.user.update({where:{id:user.id},data:{passwordHash:hash}});
  }else{
   assert(!user,'Synthetic account already exists.');
   user=await db.user.create({data:{email:env.CYB_AI_QA_EMAIL,fullName:'Synthetic flexible quality QA',passwordHash:hash,
    emailVerifiedAt:new Date(),role:'OWNER',businesses:{create:{name:'Synthetic quality studio',slug:'flex-qa-'+randomUUID(),category:'jewelry',website:{create:{draft:{}}}}}},include:{businesses:true}});
  }
  const business=user.businesses[0];
  const base='http://127.0.0.1:'+(env.PORT||10000)+'/api/v1';
  let cookie='', total=0, calls=0;
  async function request(path,body,paid=false){
   const r=await fetch(base+path,{method:'POST',headers:{origin,'content-type':'application/json',...(cookie?{cookie}:{}),
     ...(paid?{'x-cyb-qa-run':env.CYB_AI_QA_RUN_ID}:{})},body:JSON.stringify(body),signal:AbortSignal.timeout(240000)});
   const session=r.headers.getSetCookie().find(v=>v.startsWith('getcyb_session='));
   if(session)cookie=session.split(';')[0];
   const data=await r.json().catch(()=>({}));
   assert(r.ok,'Staging request failed HTTP '+r.status+' at '+path+': '+String(data.message||'').slice(0,120));
   if(paid){
    const usage=Array.isArray(data.qa)?data.qa:[data.qa];
    assert(usage.length===(path==='/websites/ai/design'&&body.builderEngine?2:1)&&usage.every(u=>u?.model===model&&Number.isFinite(u.estimatedUsd)&&u.estimatedUsd>=0&&u.estimatedUsd<=.055),'Invalid usage.');
    for(const u of usage){total+=u.estimatedUsd;calls++;}
    assert(total<=.66&&calls<=12,'Budget exceeded.');
    emit({event:'usage',calls,estimatedUsd:total,usage});
   }
   return data;
  }
  await request('/auth/login',{email:env.CYB_AI_QA_EMAIL,password});
  assert(!!cookie,'Login failed.');
  for(const [industry,name,brief,edit] of cases.slice(resume?1:0)){
   await db.business.update({where:{id:business.id},data:{category:industry,name}});
   const row={industry,name,brief,edit};
   try{
    let generated;
    if(resume&&industry==='fashion'){
     const records=require('node:fs').readFileSync(require('node:path').join(__dirname,'../provider-events.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
     assert(records.length===2&&records[0].stage==='cyb_flexible_draft'&&records[1].stage==='cyb_flexible_layout'&&
      records.every(r=>r.http===200&&r.model===model&&r.status==='completed'),'Recovery evidence invalid.');
     const {runFlexibleWebsiteExperiment}=require('../dist/flexible-website-generator');
     const {selectEditorialImage}=require('../dist/builder-editorial');
     const assets=[];for(const alternate of [false,true]){const a=selectEditorialImage(industry,brief+' ',alternate,false);
      if(a&&!assets.some(x=>x.url===a.image))assets.push({id:'editorial-'+assets.length,url:a.image,alt:a.alt||''});}
     const recovered=await runFlexibleWebsiteExperiment({name,brief:brief+' ',industry,language:'en',assets,
      capabilities:{commerce:false,menu:false,booking:false}},async stage=>JSON.parse(records[stage==='draft'?0:1].output));
     generated={model:recovered.model,quality:recovered.review};
     emit({event:'recovered-offline',industry});
    }else generated=await request('/websites/ai/design',{mode:'builder',builderEngine:'flexible',businessName:name,prompt:brief,requestId:randomUUID()},true);
    assert(generated.model?.layoutSystem==='flex-grid-v1','Unexpected layout system.');
    row.model=generated.model;row.review=generated.quality;
    emit({event:'generated',row});
    const edited=await request('/websites/ai/design',{mode:'modify',model:row.model,prompt:edit,requestId:randomUUID()},true);
    assert(edited.model?.layoutSystem==='flex-grid-v1','Edit lost layout system.');
    row.edited=edited.model;row.summary=edited.summary;
    emit({event:'complete',row});
   }catch(e){emit({event:'failed',industry,reason:String(e.message).slice(0,150),calls,estimatedUsd:total});throw e;}
  }
  emit({event:'finished',calls,estimatedUsd:total,retries:0});
 }finally{await db.$disconnect();}
}
main().catch(e=>{emit({event:'stopped',reason:String(e.message).slice(0,180)});process.exitCode=1;});
