// Only for the two isolated comparison jobs when the bridge never reserved a
// request. Stop the comparison API before using this recovery.
const fs=require('node:fs'),net=require('node:net'),crypto=require('node:crypto');
const {DatabaseSync}=require('node:sqlite'),{PrismaClient}=require('../../backend/node_modules/@prisma/client');
const url=new URL(process.env.DATABASE_URL||'postgresql://invalid');
if(process.env.NODE_ENV!=='test'||url.hostname!=='127.0.0.1'||url.pathname!=='/cyb_live_qa')throw Error('Isolated QA required.');
const dir='.local-qa/live-provider/final-20261224-d';
const guard=JSON.parse(fs.readFileSync(dir+'/budget-guard.json')),accounts=JSON.parse(fs.readFileSync(dir+'/accounts.json'));
async function portClosed(){return new Promise(resolve=>{const s=net.connect(3004,'127.0.0.1');
  s.once('connect',()=>{s.destroy();resolve(false);});s.once('error',()=>resolve(true));});}
(async()=>{
  if(!await portClosed())throw Error('Stop the comparison API first.');
  const ledger=new DatabaseSync('artifacts/visual-builder/budget.sqlite',{readOnly:true});
  const count=ledger.prepare('SELECT count(*) n FROM reservations WHERE id>?').get(guard.startId).n;ledger.close();
  if(count!==0)throw Error('Provider reservations exist. Reconcile them before recovery.');
  const db=new PrismaClient();
  try{
    for(const industry of ['technology','fashion']){
      const id=accounts[industry].requestId;
      await db.$transaction(async tx=>{
        const job=await tx.websiteGenerationJob.findFirst({where:{requestId:id}});
        if(!job||job.status!=='needs-review'||Object.keys(job.checkpoints||{}).some(k=>k!=='local-verified-no-dispatch'))
          throw Error('Unexpected job state.');
        const spends=await tx.websiteJobSpend.findMany({where:{ownerId:job.ownerId,requestId:id}});
        if(spends.length!==1||spends[0].stage!=='generation'||spends[0].settledMicros!==null)
          throw Error('Unexpected spending state.');
        const key=crypto.createHash('sha256').update('cyb-ai-request:'+job.ownerId+':'+id).digest('hex');
        await tx.apiThrottleBucket.deleteMany({where:{id:key}});
        await tx.websiteGenerationJob.update({where:{ownerId_requestId:{ownerId:job.ownerId,requestId:id}},
          data:{status:'queued',checkpoints:{'local-verified-no-dispatch':{providerReservationsSinceStart:0}}}});
      });
    }
    console.log('Two local jobs requeued against their existing holds. No provider dispatch was recorded.');
  }finally{await db.$disconnect();}
})().catch(e=>{console.error('Recovery stopped:',e.message);process.exitCode=1;});
