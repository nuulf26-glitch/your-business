// Explicitly invoked only by the disposable rich-catalog acceptance harness.
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
const url=new URL(process.env.DATABASE_URL||'postgresql://invalid'),run=process.env.CYB_RICH_RUN;
if(process.env.NODE_ENV!=='test'||process.env.CYB_LOCAL_QA!=='true'||url.hostname!=='127.0.0.1'||
 url.port!=='55439'||url.pathname!=='/cyb_e2e'||process.env.OPENAI_API_KEY!=='isolated-ai-fixture'||!/^[a-f0-9]{32}$/.test(run||''))
 throw Error('Disposable rich QA configuration required.');
const {openLedger,estimateReservation,reserve,record}=require('../../scripts/visual-builder/budget.cjs');
const {stagingBridge}=require('../../scripts/visual-builder/staging-bridge.cjs');
const ledger=openLedger(path.resolve('artifacts/visual-builder/budget.sqlite'));
const dir=path.resolve('artifacts/visual-builder/rich-live',run);
fs.mkdirSync(dir,{recursive:true,mode:0o700});
const model='gpt-5.4-2026-03-05';
async function call(stage,input){
 if(!['draft','layout'].includes(stage))throw Error('Unexpected stage.');
 if(stage==='draft'&&(!input.catalog||!['products','menu','plans'].some(k=>input.catalog[k]?.length)))
  throw Error('Rich catalog context required.');
 const payload={model,reasoning:{effort:'none'},max_output_tokens:5500,instructions:String(input.instructions),
  input:JSON.stringify({...input,instructions:undefined,schema:undefined}),
  text:{format:{type:'json_schema',name:'cyb_flexible_'+stage,strict:true,schema:input.schema}}};
 const serialized=JSON.stringify(payload),digest=createHash('sha256').update('/v1/responses\n'+serialized).digest('hex');
 const file=path.join(dir,digest+'.json'),key='rich-'+run+'-'+stage+'-'+digest;
 if(process.env.CYB_RICH_RECOVER==='true'&&!fs.existsSync(file)&&stage==='draft'){
  // The only schema change in this recovery is the new use-case catalog.
  // Reuse a prior draft only when its full original request digest matches.
  const prior=structuredClone(payload),input=JSON.parse(prior.input);
  delete input.catalog.useCases;delete input.capabilities.useCases;prior.input=JSON.stringify(input);
  const oldDigest=createHash('sha256').update('/v1/responses\n'+JSON.stringify(prior)).digest('hex');
  const saved=path.join(dir,oldDigest+'.json');
  if(!fs.existsSync(saved))throw Error('No exact prior draft checkpoint.');
  const data=JSON.parse(fs.readFileSync(saved,'utf8')).response;
  if(data.model!==model||data.status!=='completed'||!data.usage)throw Error('Invalid prior checkpoint.');
  return JSON.parse(data.output_text||data.output?.flatMap(x=>x.content||[]).find(x=>x.type==='output_text')?.text);
 }
 if(process.env.CYB_RICH_RECOVER==='true'&&stage==='layout'&&!fs.existsSync(file)&&!String(input.brief).includes('Signal Workspace'))
  throw Error('Prior layout checkpoint required; no repeat request.');
 if(fs.existsSync(file)){
  const data=JSON.parse(fs.readFileSync(file,'utf8')).response;
  if(data.model!==model||data.status!=='completed'||!data.usage)throw Error('Invalid checkpoint.');
  return JSON.parse(data.output_text||data.output?.flatMap(x=>x.content||[]).find(x=>x.type==='output_text')?.text);
 }
 if(ledger.prepare('SELECT id FROM reservations WHERE stage=?').get(key))
  throw Error('Unresolved request. Reconcile its checkpoint before any repeat.');
 if(ledger.prepare('SELECT count(*) n FROM reservations WHERE stage LIKE ?').get('rich-'+run+'-'+stage+'-%').n>=4)
  throw Error('Four calls per stage maximum.');
 const id=reserve(ledger,model,key,estimateReservation(model,payload));
 fs.writeFileSync(path.join(dir,digest+'.identity'),JSON.stringify({id:Number(id),stage,model}),{mode:0o600,flag:'wx'});
 const bridge=stagingBridge();
 try{
  const response=await bridge.fetch('https://api.openai.com/v1/responses',{method:'POST',body:serialized});
  const data=await response.json();
  if(!response.ok||data.model!==model||data.status!=='completed'||!data.usage){
   record(ledger,id,model,data.usage,'provider-error');throw Error('Invalid provider response.');
  }
  record(ledger,id,model,data.usage,'completed');
  fs.writeFileSync(file+'.tmp',JSON.stringify({digest,response:data}),{mode:0o600});fs.renameSync(file+'.tmp',file);
  return JSON.parse(data.output_text||data.output?.flatMap(x=>x.content||[]).find(x=>x.type==='output_text')?.text);
 }catch{
  if(ledger.prepare('SELECT status FROM reservations WHERE id=?').get(id).status==='reserved')record(ledger,id,model,null,'network-failure');
  throw Error('Request failed; reservation retained. No automatic retry.');
 }finally{bridge.close();}
}
require('../../backend/dist/flexible-staging').flexibleMockProvider=call;
const original=global.fetch;
global.fetch=(url,options)=>{
 const target=new URL(String(url));
 if(!['127.0.0.1','localhost'].includes(target.hostname))throw Error('External fetch disabled.');
 return original(url,options);
};
