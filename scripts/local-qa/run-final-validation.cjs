// Isolated live QA. Each provider-bearing action is submitted at most once.
// An uncertain submission must be reconciled, never automatically retried.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {request}=require('@playwright/test');
const run=process.argv[2],industries=process.argv.slice(3);
if(!/^final-[a-z0-9-]{8,60}$/.test(run||'')||!industries.length)throw Error('Run and industries required.');
const root=path.resolve('.local-qa/live-provider',run),accounts=JSON.parse(fs.readFileSync(path.join(root,'accounts.json')));
const briefs={
 technology:'Build a complete website for Northline Workflow, a software workspace for operations teams. Show the supplied workflows with clear interface demonstrations, plans, integrations, and use cases. Help visitors compare the supplied plans and ask about their workflow. Use a compact, precise visual identity.',
 fashion:'Create a complete editorial storefront for Atelier Meridian, a contemporary womenswear studio. Use the supplied collection and product details, with clear size guidance, a lookbook, product browsing and contact. Give collection and product pages distinct editorial layouts.',
 jewelry:'Create a complete luxury jewelry website for Serein Jewelry. Present the supplied pieces and collections, materials and care, detailed product galleries and a clear commission inquiry. Use understated luxury typography and a distinct collection composition.',
 restaurant:'Build a complete inviting website for Juniper Table. Organize the supplied menu by category with prices and dietary details, show opening hours and make table reservations easy. Use a compact, readable menu and clear visit navigation.'
};
const edits={
 technology:'On the pricing page, clarify the inquiry call to action. Preserve all plan prices, features and links.',
 fashion:'On the home page, make the collection introduction more concise. Preserve all products, prices and links.',
 jewelry:'On the home page, clarify the commission inquiry action. Preserve product details and links.',
 restaurant:'On the menu page, make the category introduction easier to scan. Preserve menu items, prices and links.'
};
if(run==='final-20261224-c'){
 if(industries.length!==1||industries[0]!=='restaurant')throw Error('Only the targeted restaurant validation is authorized.');
 briefs.restaurant='Build a complete website for Juniper Table, a neighborhood restaurant. Make the supplied menu easy to scan by category, with prices and dietary information. Include opening hours and a clear table reservation journey. Keep the menu page compact and readable on mobile.';
 edits.restaurant='On the menu page, make the category introduction more concise. Preserve all menu items, prices and links.';
}
if(run==='final-20261224-d'){
 if(industries.some(i=>!['technology','fashion'].includes(i)))throw Error('Only the scoped folio comparison is authorized.');
 briefs.technology='Build a multi-page site for Harbor Relay, a software workspace for logistics coordinators. Show the supplied operational use cases, integrations and pricing plans. Use a restrained technical visual identity and make plan inquiries easy.';
 briefs.fashion='Create a multi-page storefront for Cairn Form, a modern womenswear label focused on considered everyday tailoring. Use the supplied product and collection details, with an editorial shopping experience, size guidance and clear contact navigation.';
 edits.technology='On the pricing page, make the plan inquiry text more direct. Preserve all plan prices, features and links.';
 edits.fashion='On the home page, tighten the collection introduction. Preserve all products, prices and links.';
}
function save(file,state){fs.writeFileSync(file+'.tmp',JSON.stringify(state,null,2),{mode:0o600});fs.renameSync(file+'.tmp',file);}
(async()=>{
 for(const industry of industries){
  if(!accounts[industry]||!briefs[industry])throw Error('Unknown industry.');
  const account=accounts[industry],dir=path.join(root,industry);fs.mkdirSync(dir,{recursive:true,mode:0o700});
  const file=path.join(dir,'state.json'),state=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):{
   requestId:account.requestId,editId:account.editId,industry};
  save(file,state);
  const api=await request.newContext({baseURL:run==='final-20261224-d'?'http://127.0.0.1:3004/api/v1/':'http://127.0.0.1:4175/api/v1/',timeout:65000});
  async function call(method,url,data){
   const response=await api[method](url,{...(data?{data}:{}),timeout:65000,
    ...(/^websites\/ai\/jobs(?:\/|$)/.test(url)?{headers:{'x-cyb-qa-run':run}}:{})});
   if(!response.ok())throw Error(url+' HTTP '+response.status());
   return response.json();
  }
  try{
   await call('post','auth/login',{email:account.email,password:account.password});
   if(!state.submitted){
    state.submitted=true;save(file,state);
    try{await call('post','websites/ai/jobs',{mode:'builder',builderEngine:'flexible',requestId:state.requestId,businessName:account.name,prompt:briefs[industry]});}
    catch(e){state.submitError=e.message;save(file,state);}
   }
   let job;
   for(let n=0;n<900;n++){
    job=await call('get','websites/ai/jobs/'+state.requestId);
    state.jobStatus=job.status;save(file,state);
    if(['completed','needs-review'].includes(job.status))break;
    await new Promise(r=>setTimeout(r,3000));
   }
   if(job?.status!=='completed')throw Error('Generation '+job?.status+'; no redispatch.');
   if(!state.generated){save(path.join(dir,'generation.json'),job.result);state.generated=true;save(file,state);}
   const model=job.result.model;
   if(model.layoutSystem!=='flex-grid-v1')throw Error('Unexpected builder path; no edit submitted.');
   if(!state.editSubmitted){
    state.editSubmitted=true;save(file,state);
    const edited=await call('post','websites/ai/design',{mode:'modify',requestId:state.editId,model,prompt:edits[industry]});
    if(!edited.model)throw Error('Edit output missing.');
    save(path.join(dir,'edited.json'),edited);state.edited=true;save(file,state);
   }
   if(!state.edited)throw Error('Edit outcome uncertain; no redispatch.');
   const edited=JSON.parse(fs.readFileSync(path.join(dir,'edited.json'))).model;
   let draft=await call('get','websites/draft');
   if(!state.saved){
    const manual=structuredClone(edited);
    manual.pages[0].sections[0].eyebrow=account.name;
    manual.sections=manual.pages[0].sections;
    draft=await call('put','websites/draft',{model:manual,expectedRevision:draft.revision});
    state.saved=true;save(file,state);
   }
   draft=await call('get','websites/draft');
   if(!state.published){
    const published=await call('post','websites/publish',{model:draft.draft,expectedRevision:draft.revision});
    state.published=true;state.slug=published.slug;state.versionId=published.versionId;save(file,state);
   }
   assert(state.slug&&state.published);
   state.complete=true;delete state.blocker;save(file,state);
   console.log(industry,'completed generation, edit, save, reopen and staging publication');
  }catch(e){state.blocker=e.message.slice(0,160);save(file,state);console.error(industry,state.blocker);process.exitCode=1;}
  finally{await api.dispose();}
  if(fs.existsSync('.local-qa/live-provider/provider-block.json')){
   console.error('Provider quota block active. Stopping remaining calls.');break;
  }
 }
})().catch(e=>{console.error(e.message);process.exitCode=1;});
