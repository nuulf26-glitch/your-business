// Local disposable database only. Credentials stay on the authorized staging SSH service.
const fs=require('node:fs'),path=require('node:path');
const {createHash}=require('node:crypto');
const dbUrl=new URL(process.env.DATABASE_URL||'postgresql://invalid');
if(process.env.NODE_ENV!=='test'||!['127.0.0.1','localhost'].includes(dbUrl.hostname)||
 dbUrl.pathname!=='/cyb_e2e'||process.env.CYB_LOCAL_QA!=='true'||process.env.OPENAI_API_KEY!=='isolated-ai-fixture')
 throw Error('Live acceptance requires the disposable local test environment.');
const {openLedger,estimateReservation,reserve,record}=require('../../scripts/visual-builder/budget.cjs');
const {stagingBridge}=require('../../scripts/visual-builder/staging-bridge.cjs');
const root=path.resolve('artifacts/visual-builder');
const ledger=openLedger(path.join(root,'budget.sqlite'));
// Permit replay of the historical live response after deterministic editorial
// enrichment only when removing that enrichment reproduces its exact digest.
// This is a test-only compatibility path and never sends a provider request.
function matchesEarlierCheckpoint(stage,payload,expected){
 try{
  const prior=structuredClone(payload);
  if(stage==='draft'){
   const input=JSON.parse(prior.input);
   if(!Array.isArray(input.assets)||!input.assets.length||!input.assets.every(a=>/^editorial-\d+$/.test(a.id)))return false;
   input.assets=[];prior.input=JSON.stringify(input);
  }else if(stage==='edit'){
   prior.instructions=prior.instructions.replace('For product collections, update_section may use fields.catalogView (all, featured, new, sale), categoryFilter (an existing category or empty), and limit (1 to 24). For a two column group','For a two column group');
   const prefix='Existing editable website JSON:\n',end=prior.input.indexOf('\n\nUser request:');
   if(!prior.input.startsWith(prefix)||end<0)return false;
   const model=JSON.parse(prior.input.slice(prefix.length,end));let removed=0;
   const alias=model.sections?.[0];
   function clean(value){if(!value||typeof value!=='object')return;
    if(value.type==='hero'&&typeof value.image==='string'&&/^\/images\/editorial\/[a-z-]+\.(jpg|svg)$/.test(value.image)){
     if(value===alias)value.image='';else delete value.image;
     delete value.alt;delete value.caption;removed++;
    }
    Object.values(value).forEach(clean);
   }
   clean(model);if(!removed)return false;
   prior.input=prefix+JSON.stringify(model)+prior.input.slice(end);
  }else return false;
  return createHash('sha256').update('/v1/responses\n'+JSON.stringify(prior)).digest('hex')===expected;
 }catch{return false;}
}
async function call(stage,payload){
 const file=path.join(root,'acceptance-live-'+stage+'.json');
 const serialized=JSON.stringify(payload);
 const digest=createHash('sha256').update('/v1/responses\n'+serialized).digest('hex');
 if(fs.existsSync(file)){
  const saved=JSON.parse(fs.readFileSync(file,'utf8'));
  if(saved.requestDigest!==digest&&!(process.env.CYB_ACCEPTANCE_REPLAY_ONLY==='1'&&matchesEarlierCheckpoint(stage,payload,saved.requestDigest)))throw Error('Acceptance request identity changed.');
  return saved.response;
 }
 const prior=ledger.prepare('SELECT id,model,status FROM reservations WHERE stage=?').get('acceptance-live-'+stage);
 if(prior){
  const bridge=stagingBridge();
  try{
   const result=await bridge.fetch('https://api.openai.com/v1/responses',{
    method:'CHECKPOINT',body:JSON.stringify({digest})});
   if(!result.ok)throw Error('No matching checkpoint.');
   const saved=await result.json(),data=saved.data;
   if(data.model!==prior.model||data.status!=='completed'||!data.usage)throw Error('Invalid checkpoint.');
   record(ledger,prior.id,prior.model,data.usage,'completed');
   fs.writeFileSync(file+'.tmp',JSON.stringify({requestDigest:digest,response:data}),{mode:0o600});
   fs.renameSync(file+'.tmp',file);
   return data;
  }catch{throw Error('Unresolved acceptance reservation. No repeat request.');}
  finally{bridge.close();}
 }
 if(process.env.CYB_ACCEPTANCE_REPLAY_ONLY==='1')throw Error('No verified live checkpoint. Paid requests disabled for replay.');
 const id=reserve(ledger,payload.model,'acceptance-live-'+stage,estimateReservation(payload.model,payload));
 fs.writeFileSync(file+'.identity',digest,{mode:0o600,flag:'wx'});
 const bridge=stagingBridge();
 try{
  const r=await bridge.fetch('https://api.openai.com/v1/responses',{method:'POST',body:JSON.stringify(payload)});
  const data=await r.json();
  record(ledger,id,payload.model,data.usage,r.ok&&data.model===payload.model&&data.status==='completed'?'completed':'provider-error');
  if(!r.ok||data.model!==payload.model||data.status!=='completed'||!data.usage)throw Error('Provider response invalid.');
  fs.writeFileSync(file+'.tmp',JSON.stringify({requestDigest:digest,response:data}),{mode:0o600});fs.renameSync(file+'.tmp',file);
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
