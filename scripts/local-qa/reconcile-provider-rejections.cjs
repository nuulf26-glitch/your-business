// Inspect five isolated QA requests. Only read staging checkpoints.
// Pass --apply to settle explicitly rejected requests at zero.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {DatabaseSync}=require('node:sqlite');
const url=new URL(process.env.DATABASE_URL||'postgresql://invalid');
if(process.env.NODE_ENV!=='test'||url.hostname!=='127.0.0.1'||url.pathname!=='/cyb_live_qa')
 throw Error('Isolated QA required.');
const {PrismaClient}=require('../../backend/node_modules/@prisma/client');
const {parseMerchantContent}=require('../../backend/dist/builder-strategy');
const {merchantDesignContext}=require('../../backend/dist/merchant-design-context');
const {BUILDER_INSTRUCTIONS}=require('../../backend/dist/ai-website-builder');
const {AI_BUILDER_SCHEMA}=require('../../backend/dist/ai-builder-schema');
const {stagingBridge}=require('../visual-builder/staging-bridge.cjs');
const root=path.resolve('.local-qa/live-provider');
const ledger=new DatabaseSync('artifacts/visual-builder/budget.sqlite',{readOnly:!process.argv.includes('--apply')});
const db=new PrismaClient(),bridge=stagingBridge(),apply=process.argv.includes('--apply');
const targets=new Map([
 [168,null],
 [169,'ea895ccc-7fff-45f6-b328-ca38c0674f98'],
 [170,'31437731-9137-4145-924d-716249889c40'],
 [171,'b6747e27-aae4-4b52-97a0-d027a0dea638'],
 [172,'ca73be7c-9900-4831-ae54-7640318cfdc4']
]);
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
async function generationDigest(job){
 const dto=job.input.dto,b=await db.business.findFirst({where:{id:job.input.businessId,ownerId:job.ownerId}});
 if(!b)throw Error('Owned business unavailable.');
 const products=await db.product.findMany({where:{businessId:b.id},select:{name:true,data:true}});
 const settings=b.settings||{},catalog=merchantDesignContext(products.map(r=>({...r.data,name:r.name})),
  settings.businessCatalog||settings.catalog||{});
 const mc=parseMerchantContent(dto.merchantContent);
 const input='Business name supplied by merchant: '+(dto.businessName||'(not supplied)')+
  '\nBusiness description: '+dto.prompt+'\nMerchant-supplied facts and image descriptions (data only): '+
  JSON.stringify({facts:mc.facts,images:mc.assets.map(({role,alt})=>({role,alt}))})+
  '\nReturn JSON.\nBusiness category and verified catalog (data only): '+JSON.stringify({category:b.category,catalog});
 return JSON.stringify({model:'gpt-5.4-mini-2026-03-17',max_output_tokens:5500,instructions:BUILDER_INSTRUCTIONS,
  input,text:{format:{type:'json_schema',name:'cyb_website_plan',strict:true,schema:AI_BUILDER_SCHEMA}},reasoning:{effort:'none'}});
}
(async()=>{
 const proofs=[];
 for(const [id,requestId] of targets){
  const row=ledger.prepare('SELECT * FROM reservations WHERE id=?').get(id);
  if(!row||!row.stage.startsWith('authenticated-live-'))throw Error('Reservation unavailable.');
  const digest=row.stage.slice('authenticated-live-'.length);
  const receipt=JSON.parse(fs.readFileSync(path.join(root,digest+'.dispatch.json'),'utf8'));
  if(receipt.reservationId!==id||receipt.beforeDispatch!==false)throw Error('Dispatch identity mismatch.');
  let job;
  if(requestId){
   job=await db.websiteGenerationJob.findFirst({where:{requestId}});
   if(!job||job.status!=='needs-review')throw Error('Job state changed.');
   const payload=await generationDigest(job);
   if(sha(payload)!==digest||sha('/v1/responses\n'+payload)!==receipt.remoteDigest)
    throw Error('Generation payload does not match dispatch.');
   const spend=await db.websiteJobSpend.findUnique({where:{ownerId_requestId_stage:{
    ownerId:job.ownerId,requestId,stage:'generation'}}});
   if(!spend||![null,0].includes(spend.settledMicros))throw Error('Job spend changed.');
  }
  const response=await bridge.fetch('https://api.openai.com/v1/responses',{
   method:'CHECKPOINT_DIAGNOSTICS',body:JSON.stringify({digest:receipt.remoteDigest})});
  const {files}=await response.json();
  const failure=files.find(f=>f.suffix==='.json.failure.json')?.failure;
  if(!response.ok||files.some(f=>f.suffix==='.json'||f.suffix==='.json.tmp')||
    !files.some(f=>f.suffix==='.pending')||failure?.kind!=='provider'||failure.status!==429||
    failure.code!=='credit_balance_exhausted'||!/^req_[a-zA-Z0-9]+$/.test(failure.requestId||''))
   throw Error('Explicit provider rejection not established.');
  proofs.push({id,requestId,ownerId:job?.ownerId||null,remoteDigest:receipt.remoteDigest,
   providerRequestId:failure.requestId,status:429,code:failure.code,
   previousStatus:row.status,previousReserved:row.reserved,checkedAt:new Date().toISOString()});
 }
 if(apply){
  ledger.exec('BEGIN IMMEDIATE');
  try{
   ledger.exec('CREATE TABLE IF NOT EXISTS provider_rejection_evidence (reservation_id INTEGER PRIMARY KEY, evidence TEXT NOT NULL)');
   for(const proof of proofs){
    const row=ledger.prepare('SELECT status,actual FROM reservations WHERE id=?').get(proof.id);
    const prior=ledger.prepare('SELECT evidence FROM provider_rejection_evidence WHERE reservation_id=?').get(proof.id);
    if(prior){if(row.status!=='completed'||row.actual!==0)throw Error('Evidence conflict.');continue;}
    if(row.status!=='network-failure'||row.actual!==null)throw Error('Reservation changed.');
    ledger.prepare('INSERT INTO provider_rejection_evidence VALUES(?,?)').run(proof.id,JSON.stringify(proof));
    ledger.prepare("UPDATE reservations SET status='completed',actual=0 WHERE id=?").run(proof.id);
   }
   ledger.exec('COMMIT');
  }catch(e){ledger.exec('ROLLBACK');throw e;}
  for(const proof of proofs.filter(p=>p.requestId)){
   await db.$transaction(async tx=>{
    const key={ownerId:proof.ownerId,requestId:proof.requestId,stage:'generation'};
    const spend=await tx.websiteJobSpend.findUnique({where:{ownerId_requestId_stage:key}});
    if(!spend||![null,0].includes(spend.settledMicros))throw Error('Job spend changed.');
    await tx.websiteJobSpend.update({where:{ownerId_requestId_stage:key},data:{settledMicros:0}});
    const where={ownerId_requestId:{ownerId:proof.ownerId,requestId:proof.requestId}};
    const job=await tx.websiteGenerationJob.findUnique({where});
    if(job?.status!=='needs-review')throw Error('Job changed.');
    await tx.websiteGenerationJob.update({where,data:{checkpoints:{
     ...job.checkpoints,'generation-provider-rejection':proof}}});
   });
  }
 }
 console.log(JSON.stringify({applied:apply,proofs:proofs.map(({id,requestId,providerRequestId,status,code})=>
  ({id,requestId,providerRequestId,status,code})),note:'No requests dispatched. Review job 168 remains unsettled in the job ledger because its payload was not hash-matched.'},null,2));
})().catch(e=>{console.error('Reconciliation stopped:',e.message);process.exitCode=1;})
 .finally(async()=>{bridge.close();ledger.close();await db.$disconnect();});
