const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawnSync}=require('node:child_process');
test('checkpoint lookup distinguishes explicit rejection from unknown pending and saved usage',()=>{
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'cyb-bridge-test-'));
 try{
  const service='srv-dbf7a6u7bikc73cevhjg',cache=path.join(temp,'cyb-visual-checkpoints-'+service);
  fs.mkdirSync(cache);
  const rejected='a'.repeat(64),unknown='b'.repeat(64),saved='c'.repeat(64);
  fs.writeFileSync(path.join(cache,rejected+'.pending'),'pending');
  fs.writeFileSync(path.join(cache,rejected+'.json.failure.json'),JSON.stringify({
   kind:'provider',status:429,code:'credit_balance_exhausted',requestId:'req_test123'}));
  fs.writeFileSync(path.join(cache,unknown+'.pending'),'pending');
  fs.writeFileSync(path.join(cache,saved+'.json'),JSON.stringify({status:200,data:{
   model:'gpt-5.4-mini-2026-03-17',usage:{input_tokens:5,output_tokens:2}}}));
  const req=(id,method,digest)=>JSON.stringify({id,method,url:'https://api.openai.com/v1/responses',body:JSON.stringify({digest})});
  const run=spawnSync(process.execPath,['scripts/visual-builder/bridge-remote.cjs'],{
   env:{PATH:process.env.PATH,TMPDIR:temp,RENDER_SERVICE_ID:service,OPENAI_API_KEY:'fixture-only'},
   input:[req(1,'CHECKPOINT_USAGE',rejected),req(2,'CHECKPOINT_USAGE',unknown),
    req(3,'CHECKPOINT_USAGE',saved),req(4,'CHECKPOINT',rejected)].join('\n')+'\n',encoding:'utf8'});
  assert.equal(run.status,0);
  const messages=run.stdout.trim().split('\n').map(JSON.parse);
  assert.equal(messages[1].data.failure.code,'credit_balance_exhausted');
  assert.equal(messages[2].data.failure,null);
  assert.equal(messages[2].data.pending,true);
  assert.equal(messages[3].data.data.usage.output_tokens,2);
  assert.equal(messages[4].status,404);
  assert.equal(messages[4].data.failure.requestId,'req_test123');
 }finally{fs.rmSync(temp,{recursive:true,force:true});}
});
