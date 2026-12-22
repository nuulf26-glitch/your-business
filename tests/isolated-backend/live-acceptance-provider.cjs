// Local disposable database only. Credentials stay on the authorized staging SSH service.
const fs=require('node:fs'),path=require('node:path');
const dbUrl=new URL(process.env.DATABASE_URL||'postgresql://invalid');
if(process.env.NODE_ENV!=='test'||!['127.0.0.1','localhost'].includes(dbUrl.hostname)||
 dbUrl.pathname!=='/cyb_e2e'||process.env.CYB_LOCAL_QA!=='true'||process.env.OPENAI_API_KEY!=='isolated-ai-fixture')
 throw Error('Live acceptance requires the disposable local test environment.');
const {openLedger,estimateReservation,reserve,record}=require('../../scripts/visual-builder/budget.cjs');
const {stagingBridge}=require('../../scripts/visual-builder/staging-bridge.cjs');
const root=path.resolve('artifacts/visual-builder');
const ledger=openLedger(path.join(root,'budget.sqlite'));
async function call(stage,payload){
 const file=path.join(root,'acceptance-live-'+stage+'.json');
 if(fs.existsSync(file))return JSON.parse(fs.readFileSync(file,'utf8'));
 if(ledger.prepare('SELECT id FROM reservations WHERE stage=?').get('acceptance-live-'+stage))
  throw Error('Unresolved acceptance reservation. No repeat request.');
 const id=reserve(ledger,payload.model,'acceptance-live-'+stage,estimateReservation(payload.model,payload));
 const bridge=stagingBridge();
 try{
  const r=await bridge.fetch('https://api.openai.com/v1/responses',{method:'POST',body:JSON.stringify(payload)});
  const data=await r.json();
  record(ledger,id,payload.model,data.usage,r.ok&&data.model===payload.model&&data.status==='completed'?'completed':'provider-error');
  if(!r.ok||data.model!==payload.model||data.status!=='completed'||!data.usage)throw Error('Provider response invalid.');
  fs.writeFileSync(file+'.tmp',JSON.stringify(data),{mode:0o600});fs.renameSync(file+'.tmp',file);
  return data;
 }catch(e){
  const row=ledger.prepare('SELECT status FROM reservations WHERE id=?').get(id);
  if(row.status==='reserved')record(ledger,id,payload.model,null,'network-failure');
  throw Error('Acceptance request failed; reservation retained.');
 }finally{bridge.close();}
}
const flexible=require('../../backend/dist/flexible-staging');
flexible.flexibleMockProvider=async(stage,input)=>{
 const payload={model:'gpt-5.4-2026-03-05',reasoning:{effort:'none'},max_output_tokens:5500,
  instructions:String(input.instructions),input:JSON.stringify({...input,instructions:undefined,schema:undefined}),
  text:{format:{type:'json_schema',name:'cyb_flexible_'+stage,strict:true,schema:input.schema}}};
 const data=await call(stage,payload);
 return JSON.parse(data.output_text||data.output?.flatMap(x=>x.content||[]).find(x=>x.type==='output_text')?.text);
};
const original=global.fetch;
global.fetch=async(url,options)=>{
 if(String(url)==='https://api.openai.com/v1/responses'){
  const payload=JSON.parse(options.body);
  if(payload.model!=='gpt-5.4-mini-2026-03-17'||!String(payload.input).includes('Existing editable website JSON'))
   throw Error('Unexpected paid request.');
  return new Response(JSON.stringify(await call('edit',payload)),{status:200,headers:{'content-type':'application/json'}});
 }
 return original(url,options);
};
