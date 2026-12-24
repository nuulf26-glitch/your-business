// Recover only the four G jobs rejected locally before any provider reservation.
// Stop the isolated API first. Never clear historical or uncertain reservations.
const fs=require('node:fs'),net=require('node:net'),crypto=require('node:crypto');
const {DatabaseSync}=require('node:sqlite'),{PrismaClient}=require('../../backend/node_modules/@prisma/client');
const url=new URL(process.env.DATABASE_URL||'postgresql://invalid');
if(process.env.NODE_ENV!=='test'||url.hostname!=='127.0.0.1'||url.pathname!=='/cyb_live_qa')throw Error('Isolated QA required.');
const dir='.local-qa/live-provider/final-20261224-g',accounts=JSON.parse(fs.readFileSync(dir+'/accounts.json'));
const db=new PrismaClient();
async function stopped(){return new Promise(resolve=>{const s=net.connect(3005,'127.0.0.1');
 s.once('connect',()=>{s.destroy();resolve(false);});s.once('error',()=>resolve(true));});}
(async()=>{try{
 if(!await stopped())throw Error('Stop the isolated API before recovery.');
 const ledger=new DatabaseSync('artifacts/visual-builder/budget.sqlite',{readOnly:true});
 const last=ledger.prepare('SELECT id,created FROM reservations ORDER BY id DESC LIMIT 1').get();ledger.close();
 if(last.id!==499)throw Error('Provider ledger changed. Reconcile before recovery.');
 const jobs=[];
 for(const industry of ['fashion','jewelry','restaurant','technology']){
  const a=accounts[industry],job=await db.websiteGenerationJob.findFirst({where:{ownerId:a.userId,requestId:a.requestId}});
  const business=job&&await db.business.findFirst({where:{id:job.input.businessId,ownerId:a.userId}});
  const spends=await db.websiteJobSpend.findMany({where:{ownerId:a.userId,requestId:a.requestId}});
  if(!job||job.status!=='needs-review'||Object.keys(job.checkpoints||{}).length||
    business?.settings?.syntheticQA!==true||job.createdAt<=new Date(last.created)||
    (['fashion','jewelry'].includes(industry)?spends.length!==1||spends[0].stage!=='generation'||
      spends[0].reservedMicros!==2000000||spends[0].settledMicros!==null:spends.length!==0))
    throw Error('Unexpected job or reservation state.');
  jobs.push({industry,a,job,hasHold:spends.length===1});
 }
 await db.$transaction(async tx=>{
  for(const {industry,a,job,hasHold} of jobs){
   if(hasHold){
    const key=crypto.createHash('sha256').update('cyb-ai-request:'+job.ownerId+':'+a.requestId).digest('hex');
    await tx.apiThrottleBucket.deleteMany({where:{id:key}});
   }
   const updated=await tx.websiteGenerationJob.updateMany({where:{ownerId:job.ownerId,requestId:a.requestId,status:'needs-review'},
    data:{status:'queued',checkpoints:hasHold?{'local-verified-no-dispatch':{
      lastProviderReservationId:last.id,reason:'Local QA allowlist rejected before provider dispatch'}}:{}}});
   if(updated.count!==1)throw Error('Job state changed.');
  }
 });
 fs.writeFileSync(dir+'/predispatch-recovery.json',JSON.stringify({checkedAt:new Date().toISOString(),
  lastProviderReservationId:last.id,reason:'No provider reservations after the four local preflight failures; existing holds retained for settlement.'},null,2),{mode:0o600});
 console.log('Four verified pre-dispatch jobs requeued. Existing holds retained.');
}finally{await db.$disconnect();}})().catch(e=>{console.error('Recovery stopped:',e.message);process.exitCode=1;});
