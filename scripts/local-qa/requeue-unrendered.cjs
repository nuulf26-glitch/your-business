// Operator-only recovery for an isolated job that has not dispatched visual AI.
const fs=require('node:fs'),path=require('node:path');
const dbUrl=new URL(process.env.DATABASE_URL||'postgresql://invalid');
if(process.env.NODE_ENV!=='test'||dbUrl.hostname!=='127.0.0.1'||dbUrl.pathname!=='/cyb_live_qa')
 throw Error('Isolated live QA database required.');
const {PrismaClient}=require('../../backend/node_modules/@prisma/client');
const industry=process.argv[2];
if(!['fashion','jewelry','restaurant','technology'].includes(industry))throw Error('Invalid industry.');
const file=path.resolve('.local-qa/live-provider/evidence',industry,'state.json');
const {requestId}=JSON.parse(fs.readFileSync(file,'utf8'));
(async()=>{
 const db=new PrismaClient();
 try{
  const n=await db.$executeRaw`UPDATE "WebsiteGenerationJob" j SET status='queued',"updatedAt"=now()
   WHERE j."requestId"=${requestId} AND j.status='needs-review' AND j.checkpoints->'generated' IS NOT NULL
   AND EXISTS(SELECT 1 FROM "WebsiteJobSpend" s WHERE s."ownerId"=j."ownerId" AND s."requestId"=j."requestId"
     AND s.stage='generation' AND s."settledMicros" IS NOT NULL)
   AND NOT EXISTS(SELECT 1 FROM "WebsiteJobSpend" s WHERE s."ownerId"=j."ownerId" AND s."requestId"=j."requestId"
     AND s.stage LIKE 'visual-review-%')`;
  console.log('Unrendered jobs requeued:',n);
 }finally{await db.$disconnect();}
})().catch(()=>{console.error('Recovery failed.');process.exitCode=1;});
