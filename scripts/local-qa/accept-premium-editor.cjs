// Exercise the authenticated editor on synthetic loopback accounts only.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('@playwright/test');
const run=process.argv[2],folio=['final-20261224-d','final-20261224-e','final-20261224-f','final-20261224-g'].includes(run),base=['final-20261224-e','final-20261224-f','final-20261224-g'].includes(run)?'http://127.0.0.1:4177':folio?'http://127.0.0.1:4176':'http://127.0.0.1:4175';
if(!/^final-[a-z0-9-]{8,60}$/.test(run||''))throw Error('Isolated QA run required.');
const root=path.resolve('.local-qa/live-provider',run),accounts=JSON.parse(fs.readFileSync(path.join(root,'accounts.json')));
(async()=>{
 const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'}),results={};
 try{
  const scope=process.argv.slice(3);
  if(scope.some(i=>!['technology','fashion','jewelry','restaurant'].includes(i)))throw Error('Invalid industry.');
  for(const industry of (scope.length?scope:run==='final-20261224-d'?['technology','fashion']:['technology','fashion','jewelry','restaurant'])){
   const state=JSON.parse(fs.readFileSync(path.join(root,industry,'state.json')));
   assert(state.complete&&state.slug===run+'-'+industry);
   const context=await browser.newContext();
   try{
    const a=accounts[industry],login=await context.request.post(base+'/api/v1/auth/login',{data:{email:a.email,password:a.password}});
    assert(login.ok());const page=await context.newPage();await page.goto(base+'/editor');
    const name=page.getByLabel('Business name');await name.waitFor();const original=await name.inputValue();
    await name.fill(original+' QA');await page.getByRole('button',{name:'Undo',exact:true}).click();assert.equal(await name.inputValue(),original);
    await page.getByRole('button',{name:'Redo',exact:true}).click();assert.equal(await name.inputValue(),original+' QA');
    await page.getByRole('button',{name:'Undo',exact:true}).click();assert.equal(await name.inputValue(),original);
    if(folio){
      const section=page.locator('.editor-section[data-folio-layout]').first();
      if(await section.count()){
       await section.click({position:{x:8,y:8}});
       const composition=page.getByLabel('Page composition');await composition.waitFor();
       const originalLayout=await composition.inputValue();
       await composition.selectOption('standard');
       await page.getByRole('button',{name:'Undo',exact:true}).click();
       assert.equal(await composition.inputValue(),originalLayout);
      }
    }
    await page.getByRole('button',{name:'Preview Website'}).click();await page.getByRole('button',{name:'Back to editor'}).click();
    await page.getByRole('button',{name:'Save Draft'}).click();await page.getByLabel('Draft save status').filter({hasText:'Saved'}).waitFor({timeout:30000});
    await page.reload();await name.waitFor();assert.equal(await name.inputValue(),original);
    await page.getByRole('button',{name:'Publish',exact:true}).click();
    await page.getByLabel('Draft save status').filter({hasText:'Published'}).waitFor({timeout:30000});
    results[industry]={undoRedo:true,preview:true,saveReopen:true,republish:true};
   }catch(e){results[industry]={error:String(e.message).slice(0,180)};process.exitCode=1;}
   finally{await context.close();}
   fs.writeFileSync(path.join(root,'editor-acceptance.json'),JSON.stringify(results,null,2),{mode:0o600});
  }
 }finally{await browser.close();}
 console.log(results);
})().catch(e=>{console.error(e.message);process.exitCode=1;});
