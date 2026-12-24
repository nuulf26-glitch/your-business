// Apply the original verified AI edit to the recompiled synthetic draft.
// Optional publication is restricted to the isolated loopback QA accounts.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{DatabaseSync}=require('node:sqlite');
const {request}=require('@playwright/test');
const run=process.argv[2],publish=process.argv.includes('--publish-local');
if(run!=='final-20261224-b')throw Error('The documented isolated run is required.');
const root=path.resolve('.local-qa/live-provider',run),accounts=JSON.parse(fs.readFileSync(path.join(root,'accounts.json')));
const {validateWebsite}=require('../../backend/dist/website-policy');
const {applyAiWebsiteOperations}=require('../../backend/dist/ai-website');
const source=fs.readFileSync('backend/src/routes.ts','utf8');
const literal=source.match(/: isModify\s*\? ('(?:\\.|[^'\\])*')/);
const additional=source.match(/instructions \+ (' Additional operations are [^'\\]*(?:\\.[^'\\]*)*') : instructions/);
if(!literal||!additional)throw Error('Edit instructions unavailable.');
const instructions=Function('return '+literal[1]+' + '+additional[1])();
const prompts={technology:'On the pricing page, clarify the inquiry call to action. Preserve all plan prices, features and links.',
 fashion:'On the home page, make the collection introduction more concise. Preserve all products, prices and links.',
 jewelry:'On the home page, clarify the commission inquiry action. Preserve product details and links.',
 restaurant:'On the menu page, make the category introduction easier to scan. Preserve menu items, prices and links.'};
const ledger=new DatabaseSync('artifacts/visual-builder/budget.sqlite',{readOnly:true});
function save(file,value){fs.writeFileSync(file+'.tmp',JSON.stringify(value,null,2),{mode:0o600});fs.renameSync(file+'.tmp',file);}
(async()=>{
 try{
  const industries=process.argv.includes('--skip-restaurant')?['technology','fashion','jewelry']:['technology','fashion','jewelry','restaurant'];
  for(const industry of industries){
   const dir=path.join(root,industry),state=JSON.parse(fs.readFileSync(path.join(dir,'state.json')));
   if(!state.complete||state.slug!==run+'-'+industry)throw Error('Completed isolated site required.');
   const original=validateWebsite(JSON.parse(fs.readFileSync(path.join(dir,'generation.json'))).model,false);
   const replay=JSON.parse(fs.readFileSync(path.join(dir,'replay/model.json'))),prompt=prompts[industry];
   const body={model:'gpt-5.4-mini-2026-03-17',max_output_tokens:2400,instructions,
    input:`Existing editable website JSON:\n${JSON.stringify(original)}\n\nUser request:\n${prompt}\n\nRecent conversation (context only): (none)\n\nReturn JSON operations only. Do not repeat the existing website.`,
    text:{format:{type:'json_object'}},reasoning:{effort:'none'}};
   const digest=crypto.createHash('sha256').update(JSON.stringify(body)).digest('hex');
   const receipt=ledger.prepare('SELECT * FROM reservations WHERE stage=? ORDER BY id DESC LIMIT 1').get('authenticated-live-'+digest);
   if(receipt?.status!=='completed'||!(receipt.actual>0))throw Error(industry+': exact edit receipt unavailable.');
   const response=JSON.parse(fs.readFileSync(path.join(path.dirname(root),digest+'.json')));
   if(response.model!==body.model||!response.usage)throw Error('Invalid edit receipt.');
   const operations=JSON.parse(response.output_text||response.output?.flatMap(x=>x.content||[]).find(x=>x.type==='output_text')?.text);
   let edited;
   try{edited=applyAiWebsiteOperations(replay,operations,prompt);}
   catch(error){console.error(industry,'cached edit cannot be safely applied to the new structure',
    operations.operations?.map(op=>({type:op.type,pageId:op.pageId,sectionId:op.sectionId,fields:Object.keys(op.fields||{})})));throw error;}
   save(path.join(dir,'replay/edited-model.json'),edited.model);
   if(!publish){console.log(industry,'verified replay edit');continue;}
   const checkpoint=path.join(dir,'replay/publish-checkpoint.json');
   if(fs.existsSync(checkpoint))throw Error(industry+': publication already attempted; reconcile first.');
   const api=await request.newContext({baseURL:'http://127.0.0.1:4175/api/v1/'});
   try{
    const a=accounts[industry],login=await api.post('auth/login',{data:{email:a.email,password:a.password}});
    if(!login.ok())throw Error('Local login failed.');
    const draftResponse=await api.get('websites/draft');if(!draftResponse.ok())throw Error('Draft unavailable.');
    const draft=await draftResponse.json();save(checkpoint,{status:'save-started',priorRevision:draft.revision});
    const saved=await api.put('websites/draft',{data:{model:edited.model,expectedRevision:draft.revision}});
    if(!saved.ok())throw Error('Local draft save failed.');
    const current=await saved.json();save(checkpoint,{status:'publish-started',revision:current.revision});
    const published=await api.post('websites/publish',{data:{model:current.draft,expectedRevision:current.revision}});
    if(!published.ok())throw Error('Local publish failed.');
    const result=await published.json();if(result.slug!==state.slug)throw Error('Unexpected publication target.');
    save(checkpoint,{status:'published',slug:result.slug,versionId:result.versionId,source:'Cached AI draft and exact cached edit; no new AI calls'});
    console.log(industry,'recompiled replay published to isolated staging');
   }finally{await api.dispose();}
  }
 }finally{ledger.close();}
})().catch(e=>{console.error('Replay stopped:',e.message);process.exitCode=1;});
