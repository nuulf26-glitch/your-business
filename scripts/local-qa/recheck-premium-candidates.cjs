// Recheck saved staging publications after a shared renderer improvement.
// Reuses the authenticated draft; never issues a draft or layout call.
// A persisted job identity prevents redispatch after a connection failure.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {PrismaClient}=require('../../backend/node_modules/@prisma/client');
const {request}=require('@playwright/test');
const url=new URL(process.env.DATABASE_URL||'postgresql://invalid');
if(process.env.NODE_ENV!=='test'||url.hostname!=='127.0.0.1'||url.pathname!=='/cyb_live_qa')throw Error('Isolated QA required.');
const run=process.env.CYB_QA_RUN||'final-20261224-f';
if(!['final-20261224-f','final-20261224-g'].includes(run))throw Error('Only the targeted composition run is authorized.');
const root=path.resolve('.local-qa/live-provider',run);
const accounts=JSON.parse(fs.readFileSync(path.join(root,'accounts.json'))),db=new PrismaClient();
function save(file,value){fs.writeFileSync(file+'.tmp',JSON.stringify(value,null,2),{mode:0o600});fs.renameSync(file+'.tmp',file);}
(async()=>{try{for(const industry of process.argv.slice(2)){
 if(!['fashion','jewelry','restaurant','technology'].includes(industry))throw Error('Invalid recheck scope.');
 const dir=path.join(root,industry),state=JSON.parse(fs.readFileSync(path.join(dir,'state.json')));
 if(!state.complete)throw Error('Completed source required.');
 const file=path.join(dir,'recheck-state.json');let recheck=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):null;
 const api=await request.newContext({baseURL:'http://127.0.0.1:3005/api/v1/',timeout:65000});
 try{
  const a=accounts[industry],login=await api.post('auth/login',{data:{email:a.email,password:a.password}});
  if(!login.ok())throw Error('Login failed.');
  if(!recheck){
   const original=await db.websiteGenerationJob.findFirst({where:{requestId:state.requestId}});
   const response=await api.get('websites/draft');
   if(!response.ok())throw Error('Draft unavailable.');
   const current=await response.json(),edited=current.draft;
   if(original?.status!=='completed'||!edited?.pages?.length||original.ownerId!==a.userId)throw Error('Source mismatch.');
   const id=crypto.randomUUID(),input=structuredClone(original.input);input.dto.requestId=id;
   const fingerprint=crypto.createHash('sha256').update(JSON.stringify(input)).digest('hex');
   await db.$transaction(async tx=>{
    await tx.websiteGenerationJob.create({data:{ownerId:original.ownerId,requestId:id,fingerprint,input,
     checkpoints:{generated:edited,'source-job':state.requestId},status:'queued'}});
    await tx.websiteJobSpend.create({data:{ownerId:original.ownerId,requestId:id,stage:'generation',reservedMicros:1,settledMicros:0}});
   });
   recheck={requestId:id,sourceRequestId:state.requestId,sourceRevision:current.revision};save(file,recheck);
  }
  let job;
  for(let i=0;i<900;i++){
   const r=await api.get('websites/ai/jobs/'+recheck.requestId,{headers:{'x-cyb-qa-run':run}});
   if(!r.ok())throw Error('Job status unavailable.');job=await r.json();recheck.status=job.status;save(file,recheck);
   if(['completed','needs-review'].includes(job.status))break;
   await new Promise(resolve=>setTimeout(resolve,3000));
  }
  if(job?.status!=='completed')throw Error('Recheck requires review; no redispatch.');
  save(path.join(dir,'recheck.json'),job.result);
  if(job.result.visualReview?.bestVersion===1&&!recheck.published){
   const draft=await api.get('websites/draft');if(!draft.ok())throw Error('Draft unavailable.');
   const current=await draft.json();
   if(recheck.sourceRevision!=null&&current.revision!==recheck.sourceRevision)throw Error('Draft changed; publication stopped.');
   const saved=await api.put('websites/draft',{data:{model:job.result.model,expectedRevision:current.revision}});
   if(!saved.ok())throw Error('Save failed.');const next=await saved.json();
   const published=await api.post('websites/publish',{data:{model:next.draft,expectedRevision:next.revision}});
   if(!published.ok())throw Error('Publish failed.');recheck.published=true;
  }
  recheck.complete=true;save(file,recheck);console.log(industry,'saved-site recheck complete; best version',job.result.visualReview?.bestVersion);
 }finally{await api.dispose();}
}}finally{await db.$disconnect();}})().catch(e=>{console.error('Recheck stopped:',e.message);process.exitCode=1;});
