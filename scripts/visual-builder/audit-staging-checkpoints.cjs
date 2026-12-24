const {stagingBridge}=require('./staging-bridge.cjs');
const bridge=stagingBridge();
(async()=>{
 const response=await bridge.fetch('https://api.openai.com/v1/responses',{method:'AUDIT'});
 if(!response.ok)throw Error();
 const {entries}=await response.json();
 console.log(JSON.stringify(entries.filter(e=>e.mtime>Date.now()-86400000).map(e=>({
  digest:e.digest,kind:e.kind,time:new Date(e.mtime).toISOString(),status:e.status,
  model:e.model,responseId:e.responseId,usage:e.usage
 })),null,2));
})().catch(()=>{console.error('Read-only staging audit unavailable.');process.exitCode=1;}).finally(()=>bridge.close());
