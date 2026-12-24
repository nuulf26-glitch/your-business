// Recover a named, already-dispatched QA response. This never calls the provider.
const fs=require('node:fs'),path=require('node:path');
const {stagingBridge}=require('../visual-builder/staging-bridge.cjs');
const {openLedger,record}=require('../visual-builder/budget.cjs');
const digest=process.argv[2];
if(!/^[a-f0-9]{64}$/.test(digest||''))throw Error('A dispatch digest is required.');
const dir=path.resolve('.local-qa/live-provider');
const receipt=JSON.parse(fs.readFileSync(path.join(dir,digest+'.dispatch.json')));
const db=openLedger(path.resolve('artifacts/visual-builder/budget.sqlite'));
const row=db.prepare('SELECT * FROM reservations WHERE id=?').get(receipt.reservationId);
if(!row||row.status!=='network-failure'||row.model!=='gpt-5.4-2026-03-05')throw Error('Unexpected reservation state.');
const bridge=stagingBridge();
(async()=>{
 const response=await bridge.fetch('https://api.openai.com/v1/responses',{
  method:'CHECKPOINT',body:JSON.stringify({digest:receipt.remoteDigest})});
 const saved=await response.json(),data=saved.data;
 if(saved.status!==200||data?.status!=='incomplete'||data.model!==row.model||
   !Number.isSafeInteger(data.usage?.input_tokens)||!Number.isSafeInteger(data.usage?.output_tokens))
   throw Error('Incomplete checkpoint could not be verified; hold retained.');
 fs.writeFileSync(path.join(dir,digest+'.incomplete.json'),JSON.stringify(data),{mode:0o600,flag:'wx'});
 record(db,row.id,row.model,data.usage,'completed');
 console.log(JSON.stringify({reservation:row.id,status:data.status,reason:data.incomplete_details?.reason,
  inputTokens:data.usage.input_tokens,outputTokens:data.usage.output_tokens,
  estimatedMicros:db.prepare('SELECT actual FROM reservations WHERE id=?').get(row.id).actual}));
})().catch(e=>{console.error(e.message);process.exitCode=1;}).finally(()=>{bridge.close();db.close();});
