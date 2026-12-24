// Resume only the two isolated jobs blocked by the local capacity counter.
// All provider reservations must predate these jobs. No provider calls here.
const fs=require('node:fs'),{DatabaseSync}=require('node:sqlite');
const {PrismaClient}=require('../../backend/node_modules/@prisma/client');
const url=new URL(process.env.DATABASE_URL||'postgresql://invalid');
if(process.env.NODE_ENV!=='test'||url.hostname!=='127.0.0.1'||url.pathname!=='/cyb_live_qa')throw Error('Isolated QA required.');
const root='.local-qa/live-provider/final-20261224-e',accounts=JSON.parse(fs.readFileSync(root+'/accounts.json'));
const ledger=new DatabaseSync('artifacts/visual-builder/budget.sqlite',{readOnly:true}),db=new PrismaClient();
(async()=>{try{
 const latest=ledger.prepare('SELECT max(created) at FROM reservations').get().at;
 for(const industry of ['restaurant','technology']){
  const id=accounts[industry].requestId,job=await db.websiteGenerationJob.findFirst({where:{requestId:id}});
  const spend=await db.websiteJobSpend.findFirst({where:{ownerId:job?.ownerId,requestId:id,stage:'generation'}});
  if(job?.status!=='needs-review'||Object.keys(job.checkpoints||{}).length||
    spend?.settledMicros!==null||new Date(latest)>=job.createdAt)throw Error('Pre-dispatch evidence mismatch.');
  const n=await db.$executeRaw`UPDATE "WebsiteGenerationJob" SET status='queued',
   checkpoints=${JSON.stringify({'local-verified-no-dispatch':{lastProviderReservationAt:latest,reason:'Local capacity rejection'}})}::jsonb,
   "updatedAt"=now() WHERE "ownerId"=${job.ownerId} AND "requestId"=${id} AND status='needs-review'`;
  if(n!==1)throw Error('Job changed.');
  console.log(industry,'requeued against existing generation reservation');
 }
}finally{ledger.close();await db.$disconnect();}})().catch(e=>{console.error(e.message);process.exitCode=1;});
