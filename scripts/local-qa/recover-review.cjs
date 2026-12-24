// Recover the single verified QA review response without another provider call.
const fs=require('node:fs'),path=require('node:path');
const url=new URL(process.env.DATABASE_URL||'postgresql://invalid');
if(process.env.NODE_ENV!=='test'||url.hostname!=='127.0.0.1'||url.pathname!=='/cyb_live_qa')throw Error('Isolated QA required.');
const {PrismaClient}=require('../../backend/node_modules/@prisma/client');
const {DatabaseSync}=require('node:sqlite');
const {normalizeVisualAssessment}=require('../../backend/dist/visual-review-request');
const root=path.resolve('.local-qa/live-provider'),industry=process.argv[2];
if(industry!=='fashion')throw Error('This recovery is limited to the verified fashion checkpoint.');
const {requestId}=JSON.parse(fs.readFileSync(path.join(root,'evidence',industry,'state.json'),'utf8'));
const ledger=new DatabaseSync('artifacts/visual-builder/budget.sqlite',{readOnly:true});
const rows=ledger.prepare("SELECT stage,actual FROM reservations WHERE stage LIKE 'authenticated-live-%' AND status='completed'").all();
const candidates=rows.flatMap(row=>{
 const file=path.join(root,row.stage.slice('authenticated-live-'.length)+'.json');
 if(!fs.existsSync(file))return [];
 const data=JSON.parse(fs.readFileSync(file,'utf8'));
 const text=data.output_text||data.output?.flatMap(x=>x.content||[]).find(x=>x.type==='output_text')?.text;
 try{const parsed=JSON.parse(text);if(!Array.isArray(parsed.criteria))return [];
  if(data.model!=='gpt-5.4-mini-2026-03-17'||data.status!=='completed'||!data.usage)return [];
  return [{data,parsed,actual:row.actual}];}catch{return []}
});
ledger.close();
if(candidates.length!==1)throw Error('Expected one verified review response.');
const {data,parsed,actual}=candidates[0];normalizeVisualAssessment(parsed);
(async()=>{
 const db=new PrismaClient();
 try{
  const jobs=await db.$queryRaw`SELECT "ownerId",checkpoints FROM "WebsiteGenerationJob" WHERE "requestId"=${requestId} AND status='needs-review'`;
  if(jobs.length!==1)throw Error('Job unavailable.');
  const job=jobs[0],usage=job.checkpoints['visual-review-2-usage'];
  const spend=await db.$queryRaw`SELECT "settledMicros" FROM "WebsiteJobSpend" WHERE "ownerId"=${job.ownerId}
    AND "requestId"=${requestId} AND stage='visual-review-2'`;
  if(!usage||usage.model!==data.model||usage.inputTokens!==data.usage.input_tokens||
   usage.outputTokens!==data.usage.output_tokens||Number(spend[0]?.settledMicros)!==Number(actual))
   throw Error('Review usage does not match the settled checkpoint.');
  const n=await db.$executeRaw`UPDATE "WebsiteGenerationJob" SET
   checkpoints=checkpoints || ${JSON.stringify({'visual-review-2-response':parsed})}::jsonb,
   status='queued',"updatedAt"=now() WHERE "ownerId"=${job.ownerId} AND "requestId"=${requestId} AND status='needs-review'`;
  console.log('Verified review restored:',n);
 }finally{await db.$disconnect()}
})().catch(()=>{console.error('Review recovery failed.');process.exitCode=1;});
