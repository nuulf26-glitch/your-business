// Recover only the isolated QA jobs blocked before provider dispatch by the
// old conservative capacity counter. All global reservations remain intact.
const fs=require('node:fs'),path=require('node:path'),{DatabaseSync}=require('node:sqlite');
const url=new URL(process.env.DATABASE_URL||'postgresql://invalid');
if(process.env.NODE_ENV!=='test'||url.hostname!=='127.0.0.1'||url.pathname!=='/cyb_live_qa')throw Error('Isolated QA required.');
const {PrismaClient}=require('../../backend/node_modules/@prisma/client');
const {normalizeVisualAssessment}=require('../../backend/dist/visual-review-request');
const root=path.resolve('.local-qa/live-provider'),ledger=new DatabaseSync('artifacts/visual-builder/budget.sqlite',{readOnly:true});
const rows=ledger.prepare("SELECT * FROM reservations WHERE stage LIKE 'authenticated-live-%'").all();ledger.close();
const complete=rows.filter(r=>r.status==='completed');
for(const r of complete){
 const data=JSON.parse(fs.readFileSync(path.join(root,r.stage.slice('authenticated-live-'.length)+'.json'),'utf8'));
 if(data.status!=='completed'||data.model!==r.model||!data.usage||Math.ceil(data.usage.input_tokens*.75+data.usage.output_tokens*4.5)!==r.actual)
  throw Error('Provider receipt mismatch.');
}
(async()=>{
 const db=new PrismaClient();
 try{
  const jobs=await db.$queryRaw`SELECT * FROM "WebsiteGenerationJob" ORDER BY "createdAt"`;
  const spends=await db.$queryRaw`SELECT * FROM "WebsiteJobSpend"`;
  const settled=spends.filter(s=>s.settledMicros!==null);
  // One additional completed provider receipt is the separately saved fashion edit.
  const edit=JSON.parse(fs.readFileSync(path.join(root,'evidence/fashion/edited.json'),'utf8'));
  if(!edit.model||complete.length!==settled.length+1||rows.some(r=>r.status!=='completed'&&
    !jobs.some(j=>j.checkpoints['visual-review-3-recovery']?.reservationId===Number(r.id))))throw Error('Unaccounted provider request.');
  const remaining=complete.map(r=>r.actual);
  for(const s of settled){
   const i=remaining.indexOf(Number(s.settledMicros));if(i<0)throw Error('Usage mismatch.');remaining.splice(i,1);
  }
  if(remaining.length!==1)throw Error('Unexpected edit receipt count.');
  const blocked=jobs.filter(j=>j.status==='needs-review');
  if(blocked.length!==3)throw Error('Unexpected jobs.');
  for(const j of blocked){
   const pending=spends.filter(s=>s.ownerId===j.ownerId&&s.requestId===j.requestId&&s.settledMicros===null);
   if(pending.length!==1||!pending[0].stage.startsWith('visual-review-')||
     j.checkpoints[pending[0].stage+'-response'])throw Error('Unexpected pending stage.');
   for(const s of settled.filter(s=>s.ownerId===j.ownerId&&s.requestId===j.requestId&&s.stage.startsWith('visual-review-')))
    normalizeVisualAssessment(j.checkpoints[s.stage+'-response']);
  }
  for(const j of blocked){
   const stage=spends.find(s=>s.ownerId===j.ownerId&&s.requestId===j.requestId&&s.settledMicros===null).stage;
   const proof={kind:'isolated-capacity-rejection-before-provider',completedReceipts:complete.length,
    settledJobStages:settled.length,additionalSavedEditReceipts:1,checkedAt:new Date().toISOString()};
   await db.$transaction(async tx=>{
    await tx.$executeRaw`DELETE FROM "WebsiteJobSpend" WHERE "ownerId"=${j.ownerId} AND "requestId"=${j.requestId} AND stage=${stage} AND "settledMicros" IS NULL`;
    const n=await tx.$executeRaw`UPDATE "WebsiteGenerationJob" SET checkpoints=(checkpoints - ${stage+'-reserved'}) || ${JSON.stringify({[stage+'-recovery']:proof})}::jsonb,
     status='queued',"updatedAt"=now() WHERE "ownerId"=${j.ownerId} AND "requestId"=${j.requestId} AND status='needs-review'`;
    if(n!==1)throw Error('Job changed.');
   });
  }
  console.log('Verified pre-dispatch capacity failures requeued:',blocked.length);
 }finally{await db.$disconnect();}
})().catch(e=>{console.error('Capacity recovery blocked:',e.message);process.exitCode=1;});
