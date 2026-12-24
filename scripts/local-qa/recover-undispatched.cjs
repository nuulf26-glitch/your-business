// One-time recovery of the isolated fashion QA batch. The remote bridge writes
// a pending marker before every provider dispatch and never removes it on failure.
const fs=require('node:fs'),path=require('node:path');
const {DatabaseSync}=require('node:sqlite');
const {stagingBridge}=require('../visual-builder/staging-bridge.cjs');
const url=new URL(process.env.DATABASE_URL||'postgresql://invalid');
if(process.env.NODE_ENV!=='test'||url.hostname!=='127.0.0.1'||url.pathname!=='/cyb_live_qa')throw Error('Isolated QA required.');
const {PrismaClient}=require('../../backend/node_modules/@prisma/client');
const root=path.resolve('.local-qa/live-provider'),evidence=path.join(root,'evidence/fashion');
const {requestId}=JSON.parse(fs.readFileSync(path.join(evidence,'state.json'),'utf8'));
const ledger=new DatabaseSync('artifacts/visual-builder/budget.sqlite',{readOnly:true});
const failed=ledger.prepare("SELECT * FROM reservations WHERE stage LIKE 'authenticated-live-%' ORDER BY id DESC LIMIT 1").get();
const previous=ledger.prepare("SELECT * FROM reservations WHERE stage LIKE 'authenticated-live-%' AND status='completed' ORDER BY id DESC LIMIT 1").get();
const previousFile=path.join(root,previous.stage.slice('authenticated-live-'.length)+'.json');
const saved=JSON.parse(fs.readFileSync(previousFile,'utf8'));ledger.close();
if(failed.status!=='network-failure'||fs.existsSync(path.join(root,failed.stage.slice('authenticated-live-'.length)+'.json')))throw Error('Unexpected reservation.');
const bridge=stagingBridge(),db=new PrismaClient();
(async()=>{
 const response=await bridge.fetch('https://api.openai.com/v1/responses',{method:'AUDIT'});
 if(!response.ok)throw Error('Audit unavailable.');
 const {entries}=await response.json();
 const match=entries.find(e=>e.responseId===saved.id&&e.status==='completed'&&e.model===saved.model&&
  e.usage?.input_tokens===saved.usage.input_tokens&&e.usage?.output_tokens===saved.usage.output_tokens);
 if(!match||entries.some(e=>e.mtime>=Date.parse(failed.created)))throw Error('Dispatch cannot be ruled out.');
 const jobs=await db.$queryRaw`SELECT "ownerId",checkpoints FROM "WebsiteGenerationJob" WHERE "requestId"=${requestId} AND status='needs-review'`;
 if(jobs.length!==1||!jobs[0].checkpoints['visual-review-2-response']||jobs[0].checkpoints['visual-review-3-response'])throw Error('Unexpected checkpoint.');
 const owner=jobs[0].ownerId;
 const spend=await db.$queryRaw`SELECT stage,"settledMicros" FROM "WebsiteJobSpend" WHERE "ownerId"=${owner} AND "requestId"=${requestId} AND stage LIKE 'visual-review-%' ORDER BY stage`;
 if(spend.length!==2||spend[0].stage!=='visual-review-2'||spend[0].settledMicros===null||
   spend[1].stage!=='visual-review-3'||spend[1].settledMicros!==null)throw Error('Unexpected spend state.');
 const proof={kind:'remote-cache-audit-no-dispatch-marker',reservationId:failed.id,retainedMicros:failed.reserved,
  precedingResponseId:saved.id,precedingDigest:match.digest,checkedAt:new Date().toISOString()};
 fs.writeFileSync(path.join(evidence,'undispatched-review-3.json'),JSON.stringify(proof,null,2),{mode:0o600,flag:'wx'});
 await db.$transaction(async tx=>{
  await tx.$executeRaw`DELETE FROM "WebsiteJobSpend" WHERE "ownerId"=${owner} AND "requestId"=${requestId} AND stage='visual-review-3' AND "settledMicros" IS NULL`;
  const n=await tx.$executeRaw`UPDATE "WebsiteGenerationJob" SET checkpoints=(checkpoints - 'visual-review-3-reserved') || ${JSON.stringify({'visual-review-3-recovery':proof})}::jsonb,
   status='queued',"updatedAt"=now() WHERE "ownerId"=${owner} AND "requestId"=${requestId} AND status='needs-review'`;
  if(n!==1)throw Error('Job changed.');
 });
 console.log('Verified undispatched QA batch requeued; global hold retained.');
})().catch(()=>{console.error('Recovery blocked; reservation retained.');process.exitCode=1;}).finally(async()=>{bridge.close();await db.$disconnect();});
