// Restore each isolated publication to the saved generated/AI-edited output,
// removing only temporary labels used to prove manual editing.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('@playwright/test'),root=path.resolve('.local-qa/live-provider');
const owners=JSON.parse(fs.readFileSync(path.join(root,'owners.json'),'utf8'));
(async()=>{
 const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
 try{for(const industry of ['fashion','jewelry','restaurant']){
  const out=path.join(root,'evidence',industry),state=JSON.parse(fs.readFileSync(path.join(out,'state.json'),'utf8'));
  const file=industry==='restaurant'?'generation.json':'edited.json';
  const source=JSON.parse(fs.readFileSync(path.join(out,file),'utf8')).model;
  if(industry!=='restaurant'&&!state.edited)throw Error('Saved AI edit required.');
  const context=await browser.newContext();
  try{
   const login=await context.request.post('http://127.0.0.1:4175/api/v1/auth/login',{data:owners[industry]});assert(login.ok());
   const current=await(await context.request.get('http://127.0.0.1:4175/api/v1/websites/draft')).json();
   const save=await context.request.put('http://127.0.0.1:4175/api/v1/websites/draft',{data:{model:source,expectedRevision:current.revision}});
   assert(save.ok());const next=await(await context.request.get('http://127.0.0.1:4175/api/v1/websites/draft')).json();
   const publish=await context.request.post('http://127.0.0.1:4175/api/v1/websites/publish',{data:{model:next.draft,expectedRevision:next.revision}});
   assert(publish.ok());const result=await publish.json();state.slug=result.slug;state.versionId=result.versionId;
   state.complete=industry!=='restaurant';if(industry!=='restaurant')state.blocker=null;
   fs.writeFileSync(path.join(out,'state.json'),JSON.stringify(state,null,2),{mode:0o600});
   console.log(industry,'restored saved AI output and republished');
  }finally{await context.close();}
 }}finally{await browser.close();}
})().catch(e=>{console.error('AI output restoration failed:',e.message);process.exitCode=1;});
