// Read-only reconciliation of the isolated QA ledgers. No provider connection.
const fs=require('node:fs'),path=require('node:path'),{DatabaseSync}=require('node:sqlite');
const url=new URL(process.env.DATABASE_URL||'postgresql://invalid');
if(process.env.NODE_ENV!=='test'||url.hostname!=='127.0.0.1'||url.pathname!=='/cyb_live_qa')
 throw Error('Isolated QA required.');
const {PrismaClient}=require('../../backend/node_modules/@prisma/client');
const db=new PrismaClient(),ledger=new DatabaseSync('artifacts/visual-builder/budget.sqlite',{readOnly:true});
const root=path.resolve('.local-qa/live-provider');
(async()=>{
 const rows=ledger.prepare('SELECT * FROM reservations').all();
 const jobs=await db.websiteGenerationJob.findMany(),spends=await db.websiteJobSpend.findMany();
 const receipts=rows.filter(r=>r.status==='completed'&&r.actual>0&&r.stage.startsWith('authenticated-live-')).flatMap(r=>{
  const file=path.join(root,r.stage.slice('authenticated-live-'.length)+'.json');
  if(!fs.existsSync(file))return [];
  const data=JSON.parse(fs.readFileSync(file,'utf8'));
  if(data.model!==r.model||!data.usage)return [];
  const text=data.output_text||data.output?.flatMap(x=>x.content||[]).find(x=>x.type==='output_text')?.text;
  let output;try{output=JSON.parse(text);}catch{}
  return [{id:r.id,actual:r.actual,model:data.model,usage:data.usage,output}];
 });
 const used=new Set(),matches=[],unmatched=[];
 for(const s of spends.filter(s=>s.settledMicros>0)){
  const j=jobs.find(j=>j.ownerId===s.ownerId&&j.requestId===s.requestId);
  const u=j?.checkpoints?.[s.stage+'-usage'];
  const heading=j?.checkpoints?.generated?.pages?.[0]?.sections?.find(x=>x.type==='hero')?.title;
  const candidates=receipts.filter(r=>!used.has(r.id)&&r.actual===s.settledMicros&&
   (u?r.model===u.model&&r.usage.input_tokens===u.inputTokens&&r.usage.output_tokens===u.outputTokens:
    s.stage==='generation'&&!!heading&&r.output?.pages?.home?.heading===heading));
  if(candidates.length!==1){unmatched.push(s);continue;}
  used.add(candidates[0].id);
  matches.push({micros:s.settledMicros,kind:u?'model-and-token-usage':'amount-and-unique-generated-heading'});
 }
 const providerSettled=rows.filter(r=>r.status==='completed'&&r.actual!==null).reduce((a,r)=>a+r.actual,0);
 const providerHolds=rows.filter(r=>r.status!=='completed'||r.actual===null).reduce((a,r)=>a+r.reserved,0);
 const jobSettled=spends.reduce((a,s)=>a+(s.settledMicros||0),0);
 const jobHolds=spends.filter(s=>s.settledMicros===null).reduce((a,s)=>a+s.reservedMicros,0);
 const overlap=matches.reduce((a,m)=>a+m.micros,0);
 const exposure=providerSettled+providerHolds+jobSettled+jobHolds-overlap;
 console.log(JSON.stringify({units:'micro-USD; estimated usage, not an invoice',
  providerSettled,providerHolds,providerHoldCount:rows.filter(r=>r.status!=='completed'||r.actual===null).length,
  jobSettled,jobHolds,matchedByTokens:matches.filter(m=>m.kind==='model-and-token-usage').length,
  matchedByHeadingAndAmount:matches.filter(m=>m.kind==='amount-and-unique-generated-heading').length,
  unmatchedPositiveJobEntries:unmatched.length,overlap,conservativeExposure:exposure,
  remainingUnderCap:Math.max(0,27_000_000-exposure)},null,2));
})().catch(e=>{console.error('Audit stopped:',e.message);process.exitCode=1;})
 .finally(async()=>{ledger.close();await db.$disconnect();});
