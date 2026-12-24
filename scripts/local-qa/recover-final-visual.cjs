// Recover the verified pre-dispatch failure in this isolated QA run only.
// Never release historical holds or reissue a provider request here.
const fs=require('node:fs'),path=require('node:path'),{DatabaseSync}=require('node:sqlite');
const url=new URL(process.env.DATABASE_URL||'postgresql://invalid');
if(process.env.NODE_ENV!=='test'||url.hostname!=='127.0.0.1'||url.pathname!=='/cyb_live_qa')
 throw Error('Isolated QA required.');
const root=path.resolve('.local-qa/live-provider'),run='final-20261224-b';
const account=JSON.parse(fs.readFileSync(path.join(root,run,'accounts.json'))).fashion;
const {PrismaClient}=require('../../backend/node_modules/@prisma/client');
const db=new PrismaClient(),ledger=new DatabaseSync('artifacts/visual-builder/budget.sqlite',{readOnly:true});
function response(id){
 const row=ledger.prepare('SELECT * FROM reservations WHERE id=?').get(id);
 if(row?.status!=='completed'||!row.stage.startsWith('authenticated-live-'))throw Error('Receipt unavailable.');
 const data=JSON.parse(fs.readFileSync(path.join(root,row.stage.slice('authenticated-live-'.length)+'.json')));
 if(!data.usage||data.model!=='gpt-5.4-mini-2026-03-17')throw Error('Invalid receipt.');
 const output=JSON.parse(data.output_text||data.output.flatMap(x=>x.content||[]).find(x=>x.type==='output_text').text);
 return {row,output};
}
(async()=>{
 try{
  const job=await db.websiteGenerationJob.findFirst({where:{requestId:account.requestId}});
  const spend=await db.websiteJobSpend.findFirst({where:{ownerId:job?.ownerId,requestId:account.requestId,stage:'generation'}});
  const pending=await db.websiteJobSpend.findFirst({where:{ownerId:job?.ownerId,requestId:account.requestId,stage:'visual-review-2'}});
  const draft=response(221),layout=response(234),next=response(235);
  if(job?.status!=='needs-review'||job.input.dto.builderEngine!=='flexible'||
    !job.checkpoints?.generated||job.checkpoints['visual-review-2-response']||
    !job.checkpoints['visual-review-2-reserved']||pending?.settledMicros!==null||
    draft.output.pages?.[0]?.sections?.[0]?.title!=='Atelier Meridian'||
    !Array.isArray(layout.output.pages)||layout.output.artDirection||
    !Array.isArray(next.output.pages)||next.output.artDirection||
    spend?.settledMicros!==draft.row.actual+layout.row.actual)
   throw Error('The recorded pre-dispatch evidence does not match.');
  // The sequential runner completed fashion generation at receipt 234 and
  // entered the next site's layout at 235. The provider bridge always creates
  // a ledger row before dispatch. No intervening provider call was reserved.
  const marker={'local-verified-visual-recovery':{stage:'visual-review-2',betweenReceipts:[234,235],
    reason:'No provider reservation between sequential layout and next job.',verifiedAt:new Date().toISOString()}};
  const n=await db.$executeRaw`UPDATE "WebsiteGenerationJob" SET
   checkpoints=coalesce(checkpoints,'{}'::jsonb) || ${JSON.stringify(marker)}::jsonb,status='queued',"updatedAt"=now()
   WHERE "ownerId"=${job.ownerId} AND "requestId"=${account.requestId} AND status='needs-review'`;
  if(n!==1)throw Error('Job state changed.');
  console.log('Fashion review recovered using the existing reservation. No holds released.');
 }finally{ledger.close();await db.$disconnect();}
})().catch(e=>{console.error('Recovery stopped:',e.message);process.exitCode=1;});
