// Non-billable continuation after the saved restaurant conversational-edit request failed.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('@playwright/test');
const root=path.resolve('.local-qa/live-provider'),industry='restaurant',out=path.join(root,'evidence',industry);
const owner=JSON.parse(fs.readFileSync(path.join(root,'owners.json'),'utf8')).restaurant;
const state=JSON.parse(fs.readFileSync(path.join(out,'state.json'),'utf8'));
if(!state.generated||state.edited||!state.editSubmitted)throw Error('Expected a saved generation and failed conversational edit.');
const result=JSON.parse(fs.readFileSync(path.join(out,'generation.json'),'utf8'));
function save(file,v){fs.writeFileSync(file,JSON.stringify(v,null,2),{mode:0o600});}
(async()=>{
 const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
 try{
  const context=await browser.newContext(),page=await context.newPage();
  try{
   const login=await context.request.post('http://127.0.0.1:4175/api/v1/auth/login',{data:owner});assert(login.ok());
   let d=await (await context.request.get('http://127.0.0.1:4175/api/v1/websites/draft')).json();
   const model=structuredClone(result.model),home=model.pages[0];
   const section=home.sections.find(s=>typeof s.eyebrow==='string');
   if(section)section.eyebrow='Local QA manual edit';
   else home.sections[0].title=home.sections[0].title+' · updated';
   const saved=await context.request.put('http://127.0.0.1:4175/api/v1/websites/draft',{data:{model,expectedRevision:d.revision}});
   assert(saved.ok(),'Manual draft save failed');
   d=await (await context.request.get('http://127.0.0.1:4175/api/v1/websites/draft')).json();
   assert.equal(d.draft.pages[0].sections[0].eyebrow||d.draft.pages[0].sections[0].title,
    section? 'Local QA manual edit':home.sections[0].title);
   const published=await context.request.post('http://127.0.0.1:4175/api/v1/websites/publish',{data:{model:d.draft,expectedRevision:d.revision}});
   assert(published.ok(),'Manual draft publish failed');const p=await published.json();
   state.manualSaved=true;state.published=true;state.slug=p.slug;state.versionId=p.versionId;state.complete=false;
   state.blocker='Conversational edit returned HTTP 400. Manual edit/save/publish were verified.';
   save(path.join(out,'state.json'),state);
   save(path.join(out,'manual-fallback.json'),{manualSave:true,saveReopen:true,published:true,
    conversationalEdit:'failed; not retried to avoid duplicate AI requests',slug:p.slug});
   await page.goto('http://127.0.0.1:4175/store/'+p.slug);await page.locator('.cyb-site').first().waitFor();
   console.log('Restaurant manual edit, save, reopen and publish verified.');
  }finally{await context.close();}
 }finally{await browser.close();}
})().catch(e=>{console.error('Manual fallback failed:',e.message);process.exitCode=1;});
