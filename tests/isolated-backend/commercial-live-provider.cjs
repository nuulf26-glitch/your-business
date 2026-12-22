// Live provider only for the disposable local commercial acceptance harness.
// The Render bridge keeps the staging credential on the authorized service.
const fs=require('node:fs'),path=require('node:path');
const {createHash}=require('node:crypto');
const dbUrl=new URL(process.env.DATABASE_URL||'postgresql://invalid');
const run=process.env.CYB_COMMERCIAL_LIVE_RUN;
if(process.env.NODE_ENV!=='test'||process.env.CYB_LOCAL_QA!=='true'||
 !['127.0.0.1','localhost'].includes(dbUrl.hostname)||dbUrl.port!=='55439'||
 dbUrl.pathname!=='/cyb_e2e'||process.env.OPENAI_API_KEY!=='isolated-ai-fixture'||
 !/^[a-f0-9]{32}$/.test(run||'')) throw Error('Disposable live QA configuration required.');
const {openLedger,estimateReservation,reserve,record}=require('../../scripts/visual-builder/budget.cjs');
const {stagingBridge}=require('../../scripts/visual-builder/staging-bridge.cjs');
const root=path.resolve('artifacts/visual-builder');
const ledger=openLedger(path.join(root,'budget.sqlite'));
const folder=path.join(root,'commercial-live',run);
fs.mkdirSync(folder,{recursive:true,mode:0o700});
const strong='gpt-5.4-2026-03-05',mini='gpt-5.4-mini-2026-03-17';
async function call(stage,payload){
 if(!['draft','layout','edit'].includes(stage)||payload.model!==(stage==='edit'?mini:strong))
  throw Error('Unexpected model or stage.');
 const serialized=JSON.stringify(payload);
 const digest=createHash('sha256').update('/v1/responses\n'+serialized).digest('hex');
 const file=path.join(folder,digest+'.json');
 if(fs.existsSync(file))return JSON.parse(fs.readFileSync(file,'utf8')).response;
 // A schema extension can safely reuse the exact completed pre-extension
 // draft. The original digest must match after removing only the two new enum
 // entries. Missing or unresolved checkpoints never trigger a repeat request.
 if(stage==='draft'){
  const old=structuredClone(payload);
  const values=old.text?.format?.schema?.properties?.pages?.items?.properties?.sections?.items?.properties?.type?.enum;
  if(Array.isArray(values)&&values.includes('plans')&&values.includes('integrations')){
   old.text.format.schema.properties.pages.items.properties.sections.items.properties.type.enum=values.filter(v=>!['plans','integrations'].includes(v));
   const previous=createHash('sha256').update('/v1/responses\n'+JSON.stringify(old)).digest('hex');
   const checkpoint=path.join(folder,previous+'.json');
   if(fs.existsSync(checkpoint)){
    const saved=JSON.parse(fs.readFileSync(checkpoint,'utf8')).response;
    if(saved.model===payload.model&&saved.status==='completed'&&saved.usage)return saved;
   }
  }
  if(process.env.CYB_COMMERCIAL_RESUME_ONLY==='true')throw Error('Exact completed draft checkpoint required for recovery.');
 }
 const key='commercial-'+run+'-'+stage+'-'+digest;
 const prior=ledger.prepare('SELECT id,model,status FROM reservations WHERE stage=?').get(key);
 if(prior){
  const bridge=stagingBridge();
  try{
   const r=await bridge.fetch('https://api.openai.com/v1/responses',{method:'CHECKPOINT',body:JSON.stringify({digest})});
   if(!r.ok)throw Error();
   const {data}=await r.json();
   if(data.model!==payload.model||data.status!=='completed'||!data.usage)throw Error();
   record(ledger,prior.id,payload.model,data.usage,'completed');
   fs.writeFileSync(file+'.tmp',JSON.stringify({digest,response:data}),{mode:0o600});fs.renameSync(file+'.tmp',file);
   return data;
  }catch{throw Error('Unresolved request; no repeat allowed.');}finally{bridge.close();}
 }
 // Limit each stage to the four approved fresh site attempts, including unknowns.
 const n=ledger.prepare('SELECT count(*) AS n FROM reservations WHERE stage LIKE ?').get('commercial-'+run+'-'+stage+'-%').n;
 if(n>=4)throw Error('Commercial acceptance call limit reached.');
 const id=reserve(ledger,payload.model,key,estimateReservation(payload.model,payload));
 fs.writeFileSync(path.join(folder,digest+'.identity'),JSON.stringify({id:Number(id),stage,model:payload.model}),{mode:0o600,flag:'wx'});
 const bridge=stagingBridge();
 try{
  const r=await bridge.fetch('https://api.openai.com/v1/responses',{method:'POST',body:serialized});
  const data=await r.json();
  if(!r.ok||data.model!==payload.model||data.status!=='completed'||!data.usage){
   record(ledger,id,payload.model,data.usage,'provider-error');throw Error();
  }
  record(ledger,id,payload.model,data.usage,'completed');
  fs.writeFileSync(file+'.tmp',JSON.stringify({digest,response:data}),{mode:0o600});fs.renameSync(file+'.tmp',file);
  return data;
 }catch{
  const row=ledger.prepare('SELECT status FROM reservations WHERE id=?').get(id);
  if(row.status==='reserved')record(ledger,id,payload.model,null,'network-failure');
  throw Error('Provider call failed; reservation retained. No automatic retry.');
 }finally{bridge.close();}
}
const flexible=require('../../backend/dist/flexible-staging');
flexible.flexibleMockProvider=async(stage,input)=>{
 const data=await call(stage,{model:strong,reasoning:{effort:'none'},max_output_tokens:5500,
  instructions:String(input.instructions),input:JSON.stringify({...input,instructions:undefined,schema:undefined}),
  text:{format:{type:'json_schema',name:'cyb_flexible_'+stage,strict:true,schema:input.schema}}});
 return JSON.parse(data.output_text||data.output?.flatMap(x=>x.content||[]).find(x=>x.type==='output_text')?.text);
};
const original=global.fetch;
global.fetch=async(url,options)=>{
 const target=new URL(String(url));
 if(target.origin==='https://api.openai.com'&&target.pathname==='/v1/responses'){
  const payload=JSON.parse(options.body);
  if(!String(payload.input).includes('Existing editable website JSON'))throw Error('Unexpected AI request.');
  return new Response(JSON.stringify(await call('edit',payload)),{status:200,headers:{'content-type':'application/json'}});
 }
 if(!['127.0.0.1','localhost'].includes(target.hostname))throw Error('External network disabled.');
 return original(url,options);
};
