// Apply the already billed, saved restaurant edit to the isolated QA draft.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {request}=require('@playwright/test');
const {applyAiWebsiteOperations}=require('../../backend/dist/ai-website');
const dir='.local-qa/live-provider',owners=JSON.parse(fs.readFileSync(dir+'/owners.json'));
const file=fs.readdirSync(dir).find(f=>/^54fbbd56718b[a-f0-9]+\.json$/.test(f));
if(!file)throw Error('Saved response missing.');
const data=JSON.parse(fs.readFileSync(dir+'/'+file));
const output=JSON.parse(data.output_text||data.output.flatMap(x=>x.content||[]).find(x=>x.type==='output_text').text);
(async()=>{
 const api=await request.newContext({baseURL:'http://127.0.0.1:4175/api/v1/'});
 try{
  assert((await api.post('auth/login',{data:owners.restaurant})).ok());
  const response=await api.get('websites/draft');assert(response.ok());
  const draft=await response.json();
  const edit=applyAiWebsiteOperations(draft.draft,output,'On the menu page, make the category introduction easier to scan. Preserve all menu items and prices.');
  const saved=await api.put('websites/draft',{data:{model:edit.model,expectedRevision:draft.revision}});assert(saved.ok());
  const reopened=await (await api.get('websites/draft')).json();
  const section=reopened.draft.pages.find(p=>p.id==='offering').sections.find(s=>s.id===output.operations[0].sectionId);
  assert.equal(section.responsive.phone.maxWidth,2400);
  const published=await api.post('websites/publish',{data:{model:reopened.draft,expectedRevision:reopened.revision}});
  assert(published.ok());
  console.log('Saved restaurant response applied, reopened and published in isolated QA.');
 }finally{await api.dispose();}
})().catch(e=>{console.error(e.message.slice(0,160));process.exitCode=1;});
