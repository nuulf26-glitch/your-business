// Authenticated, checkpointed live QA. Each paid job/edit is submitted at most once.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {chromium}=require('@playwright/test');
const root=path.resolve('.local-qa/live-provider'),owners=JSON.parse(fs.readFileSync(path.join(root,'owners.json'),'utf8'));
const base='http://127.0.0.1:4175';
const briefs={
 fashion:'Create a complete editorial fashion storefront for QA Atelier Fashion, a contemporary womenswear studio. Include a shoppable collection, lookbook and size guide. Use the existing catalog and make navigation clear.',
 jewelry:'Create a complete luxury jewelry website for QA Jewelry Atelier. Include the existing pieces, collection browsing, materials and care, and a commission inquiry. Use refined editorial typography.',
 restaurant:'Create a complete inviting restaurant website for QA Restaurant. Include the supplied menu, opening hours and table reservations, with clear visit information and accessible navigation.',
 technology:'Create a complete modern software website for QA Workflow. Include supplied pricing plans, integrations, product demonstrations and use cases. Make the workflow and inquiry journey clear.'
};
const requestedEdits={
 fashion:'On the home page, make the introduction more concise and direct visitors to the existing collection. Preserve all products and prices.',
 jewelry:'On the home page, clarify the commission inquiry call to action. Preserve all product details.',
 restaurant:'On the menu page, make the category introduction easier to scan. Preserve all menu items and prices.',
 technology:'On the pricing page, clarify the inquiry call to action without changing plan prices or features.'
};
function save(file,value){const tmp=file+'.tmp';fs.writeFileSync(tmp,JSON.stringify(value,null,2),{mode:0o600});fs.renameSync(tmp,file);}
(async()=>{
 const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
 try{
  for(const industry of process.argv.slice(2)){
   if(!briefs[industry])throw Error('Unknown industry');
   const out=path.join(root,'evidence',industry);fs.mkdirSync(out,{recursive:true,mode:0o700});
   const stateFile=path.join(out,'state.json'),state=fs.existsSync(stateFile)?JSON.parse(fs.readFileSync(stateFile,'utf8')):{requestId:crypto.randomUUID(),editId:crypto.randomUUID()};
   save(stateFile,state);
   const context=await browser.newContext({viewport:{width:1440,height:900}}),page=await context.newPage();
   const request=page.request;
   async function call(method,url,data){
    const response=await request[method](base+'/api/v1'+url,{...(data?{data}:{}),timeout:60000});
    if(!response.ok())throw Error(url+' returned '+response.status());
    return response.json();
   }
   try{
    await call('post','/auth/login',owners[industry]);
    await page.goto(base+'/dashboard');
    if(!state.submitted){
     state.submitted=true;save(stateFile,state);
     await call('post','/websites/ai/jobs',{mode:'builder',requestId:state.requestId,businessName:owners[industry].email.split('@')[0],prompt:briefs[industry]});
    }
    let job;
    for(let i=0;i<180;i++){
     job=await call('get','/websites/ai/jobs/'+state.requestId);
     if(job.status==='completed'||job.status==='needs-review')break;
     await new Promise(r=>setTimeout(r,3000));
    }
    if(job?.status!=='completed')throw Error('Generation status '+job?.status);
    const model=job.result.model;
    save(path.join(out,'generation.json'),job.result);
    state.generated=true;state.visualReview=job.result.visualReview||null;save(stateFile,state);
    if(!state.editSubmitted){
     state.editSubmitted=true;save(stateFile,state);
     const edited=await call('post','/websites/ai/design',{mode:'modify',requestId:state.editId,model,prompt:requestedEdits[industry]});
     save(path.join(out,'edited.json'),edited);state.edited=true;save(stateFile,state);
    }
    if(!state.edited)throw Error('Edit outcome unresolved. No redispatch.');
    const edited=JSON.parse(fs.readFileSync(path.join(out,'edited.json'),'utf8')).model;
    let draft=await call('get','/websites/draft');
    if(!state.saved){
     const manual=structuredClone(edited);manual.pages[0].sections[0].eyebrow='Local QA preview';
     if(manual.sections)manual.sections=manual.pages[0].sections;
     draft=await call('put','/websites/draft',{model:manual,expectedRevision:draft.revision});
     state.saved=true;save(stateFile,state);
    }
    draft=await call('get','/websites/draft');
    await page.goto(base+'/editor');await page.locator('.cyb-site').first().waitFor({timeout:30000});
    await page.screenshot({path:path.join(out,'editor.png'),fullPage:false});
    if(!state.published){
     const published=await call('post','/websites/publish',{model:draft.draft,expectedRevision:draft.revision});
     state.published=true;state.slug=published.slug;state.versionId=published.versionId;save(stateFile,state);
    }
    for(const width of [1440,390]){
     await page.setViewportSize({width,height:900});
     for(const p of draft.draft.pages){
      const url=base+'/store/'+state.slug+(p.slug?'/'+p.slug:'');
      const response=await page.goto(url,{waitUntil:'networkidle',timeout:45000});
      if(!response?.ok())throw Error('Published page unavailable.');
      await page.locator('.cyb-site').first().waitFor({timeout:20000});
      await page.locator('.cyb-site img').evaluateAll(async images=>{
       await Promise.all(images.map(async img=>{img.loading='eager';try{await img.decode();}catch{}}));
      });
      await page.locator('.cyb-site').first().screenshot({path:path.join(out,p.id+'-'+width+'.png')});
     }
    }
    state.checkedPages=draft.draft.pages.length;state.complete=true;save(stateFile,state);
    console.log(industry,'completed',state.checkedPages,'published pages');
   }catch(error){console.error(industry,error.message);state.blocker=error.message;save(stateFile,state);process.exitCode=1;}
   finally{await context.close();}
  }
 }finally{await browser.close();}
})().catch(()=>{console.error('Live QA runner failed.');process.exitCode=1;});
