// Isolated local test API only. Provider credentials remain on the staging host.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {stagingBridge}=require('../visual-builder/staging-bridge.cjs');
const {openLedger,reserve,record}=require('../visual-builder/budget.cjs');
const {verifiedQuotaRejection}=require('./provider-failure.cjs');
const dbUrl=new URL(process.env.DATABASE_URL||'postgresql://invalid');
if(process.env.NODE_ENV!=='test'||process.env.CYB_LOCAL_LIVE_QA!=='true'||
 !['127.0.0.1','localhost'].includes(dbUrl.hostname)||dbUrl.pathname!=='/cyb_live_qa'||
 process.env.OPENAI_API_KEY!=='staging-bridge-only')throw Error('Isolated live QA configuration required.');
const dir=path.resolve('.local-qa/live-provider');fs.mkdirSync(dir,{recursive:true,mode:0o700});
const blockFile=path.join(dir,'provider-block.json');
const ledger=openLedger(path.resolve('artifacts/visual-builder/budget.sqlite'));
const extraHold=Number(process.env.CYB_LOCAL_QA_UNMIRRORED_HOLDS_MICROS);
if(!Number.isSafeInteger(extraHold)||extraHold<128464)throw Error('Unmirrored historical hold required.');
const bridge=stagingBridge(),original=global.fetch;
globalThis.__CYB_CAPPED_LOCAL_PROVIDER__=true;
globalThis.__CYB_CLOSE_LOCAL_PROVIDER__=()=>{bridge.close();ledger.close();};
global.fetch=async(url,options={})=>{
 const target=new URL(String(url));
 if(['127.0.0.1','localhost'].includes(target.hostname)&&target.protocol==='http:')return original(url,options);
 if(target.origin!=='https://api.openai.com'||target.pathname!=='/v1/responses'||options.method!=='POST')
  throw Error('External request disabled.');
 const body=JSON.parse(options.body),serialized=JSON.stringify(body);
 const preflightFailure=reason=>{
  fs.appendFileSync(path.join(dir,'preflight-failures.jsonl'),JSON.stringify({
   at:new Date().toISOString(),reason,bytes:Buffer.byteLength(serialized)
  })+'\n',{mode:0o600});
  const error=Error(reason);error.beforeDispatch=true;throw error;
 };
 if(body.model!=='gpt-5.4-mini-2026-03-17'||!Number.isSafeInteger(body.max_output_tokens)||
   body.max_output_tokens>8000||Buffer.byteLength(serialized)>12_000_000)preflightFailure('Request outside QA bounds.');
 const digest=crypto.createHash('sha256').update(serialized).digest('hex'),stage='authenticated-live-'+digest;
 const file=path.join(dir,digest+'.json');
 const existing=ledger.prepare('SELECT id,status,actual FROM reservations WHERE stage=? ORDER BY id DESC LIMIT 1').get(stage);
 const receipt=path.join(dir,digest+'.dispatch.json');
 const priorReceipt=fs.existsSync(receipt)?JSON.parse(fs.readFileSync(receipt,'utf8')):null;
 if(existing&&!(existing.status==='completed'&&existing.actual===0&&priorReceipt?.beforeDispatch===true)){
  if(existing.status==='completed'&&fs.existsSync(file))
   return new Response(fs.readFileSync(file,'utf8'),{status:200,headers:{'content-type':'application/json'}});
  throw Error('Prior request is unresolved. No redispatch.');
 }
 if(fs.existsSync(blockFile))preflightFailure('Staging provider is blocked pending reconciliation.');
 const content=Array.isArray(body.input)?body.input.flatMap(m=>Array.isArray(m.content)?m.content:[]):[];
 const images=content.filter(c=>c.type==='input_image').length;
 const textBytes=Buffer.byteLength(JSON.stringify({...body,input:JSON.stringify(body.input).replace(/data:image\/[^"\s]+/g,'[image]')}),'utf8');
 const maximum=Math.ceil((textBytes+4096+30000*images)*.75+body.max_output_tokens*4.5+10000);
 if(process.env.CYB_LOCAL_QA_DRY_RUN==='true')preflightFailure('Non-billable diagnostic stop before provider reservation.');
 // Optional durable sub-budget for the isolated folio comparison. Historical
 // reservations remain in the main ledger and are never released by this guard.
 if(process.env.CYB_LOCAL_QA_RUN_GUARD){
  const guardFile=path.resolve(process.env.CYB_LOCAL_QA_RUN_GUARD);
  if(guardFile!==path.join(dir,'final-20261224-d','budget-guard.json'))preflightFailure('Invalid run guard.');
  const guard=JSON.parse(fs.readFileSync(guardFile,'utf8'));
  if(!Number.isSafeInteger(guard.startId)||guard.maxMicros!==2500000)preflightFailure('Invalid run budget.');
  const spent=Number(ledger.prepare("SELECT coalesce(sum(CASE WHEN status='completed' AND actual IS NOT NULL THEN max(actual,0) ELSE reserved END),0) AS n FROM reservations WHERE id>?").get(guard.startId).n);
  if(spent+maximum>guard.maxMicros)preflightFailure('Folio comparison budget reached.');
 }
 const id=reserve(ledger,body.model,stage,maximum,extraHold);
 const remoteDigest=crypto.createHash('sha256').update('/v1/responses\n'+serialized).digest('hex');
 fs.writeFileSync(receipt,JSON.stringify({reservationId:Number(id),remoteDigest,beforeDispatch:false}),{mode:0o600});
 try{
  const response=await bridge.fetch(target,{method:'POST',body:serialized}),data=await response.json();
  const rejection=verifiedQuotaRejection(response,data);
  if(rejection){
   const evidence={reservationId:Number(id),remoteDigest,providerRequestId:rejection.requestId,
    status:429,code:rejection.code,checkedAt:new Date().toISOString()};
   fs.writeFileSync(path.join(dir,digest+'.rejection.json'),JSON.stringify(evidence),{mode:0o600});
   fs.writeFileSync(blockFile,JSON.stringify(evidence),{mode:0o600});
   ledger.prepare("UPDATE reservations SET status='completed',actual=0 WHERE id=? AND status='reserved'").run(id);
   return new Response(JSON.stringify({error:{code:rejection.code}}),{status:429,headers:{'content-type':'application/json'}});
  }
  if(!response.ok||data.model!==body.model||data.status!=='completed'||!data.usage)
   throw Error('Unverified provider response.');
  fs.writeFileSync(file,JSON.stringify(data),{mode:0o600,flag:'wx'});
  record(ledger,id,body.model,data.usage,'completed');
  return new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
 }catch(error){
  if(ledger.prepare('SELECT status FROM reservations WHERE id=?').get(id).status==='reserved'){
   if(error.beforeDispatch===true){
    fs.writeFileSync(receipt,JSON.stringify({reservationId:Number(id),remoteDigest,beforeDispatch:true}),{mode:0o600});
    ledger.prepare("UPDATE reservations SET status='completed',actual=0 WHERE id=?").run(id);
   }else record(ledger,id,body.model,null,'network-failure');
  }
  throw error;
 }
};
let closed=false;
const close=globalThis.__CYB_CLOSE_LOCAL_PROVIDER__;
globalThis.__CYB_CLOSE_LOCAL_PROVIDER__=()=>{if(!closed){closed=true;close();}};
process.on('exit',globalThis.__CYB_CLOSE_LOCAL_PROVIDER__);
