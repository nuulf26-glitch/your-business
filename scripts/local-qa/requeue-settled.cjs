// Resume only an isolated job whose every paid visual stage has a saved response.
const fs=require('node:fs'),path=require('node:path');
const url=new URL(process.env.DATABASE_URL||'postgresql://invalid');
if(process.env.NODE_ENV!=='test'||url.hostname!=='127.0.0.1'||url.pathname!=='/cyb_live_qa')throw Error('Isolated QA required.');
const industry=process.argv[2];
if(!['fashion','jewelry','restaurant','technology'].includes(industry))throw Error('Invalid industry.');
const {requestId}=JSON.parse(fs.readFileSync(path.resolve('.local-qa/live-provider/evidence',industry,'state.json'),'utf8'));
const {PrismaClient}=require('../../backend/node_modules/@prisma/client');
const {normalizeVisualAssessment}=require('../../backend/dist/visual-review-request');
(async()=>{
 const db=new PrismaClient();
 try{
  const jobs=await db.$queryRaw`SELECT "ownerId",checkpoints FROM "WebsiteGenerationJob" WHERE "requestId"=${requestId} AND status='needs-review'`;
  if(jobs.length!==1)throw Error();
  const j=jobs[0],spend=await db.$queryRaw`SELECT stage,"settledMicros" FROM "WebsiteJobSpend"
   WHERE "ownerId"=${j.ownerId} AND "requestId"=${requestId}`;
  if(!spend.some(s=>s.stage==='generation'&&s.settledMicros!==null)||
    spend.some(s=>s.settledMicros===null||s.stage.startsWith('visual-review-')&&!j.checkpoints[s.stage+'-response']))throw Error();
  for(const s of spend.filter(s=>s.stage.startsWith('visual-review-')))normalizeVisualAssessment(j.checkpoints[s.stage+'-response']);
  const n=await db.$executeRaw`UPDATE "WebsiteGenerationJob" SET status='queued',"updatedAt"=now()
   WHERE "ownerId"=${j.ownerId} AND "requestId"=${requestId} AND status='needs-review'`;
  console.log('Settled job requeued:',n);
 }finally{await db.$disconnect();}
})().catch(()=>{console.error('Recovery blocked.');process.exitCode=1;});
