// Local-only checks for collection images, editor persistence and menu navigation.
// The original draft is restored. No publication or provider call is made.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('@playwright/test'),base='http://127.0.0.1:4175';
const root=path.resolve('.local-qa/live-provider/final-20261224-b');
const account=JSON.parse(fs.readFileSync(path.join(root,'accounts.json'))).fashion;
(async()=>{
 const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
 try{
  const publicPage=await browser.newPage({viewport:{width:390,height:844}});
  await publicPage.goto(base+'/store/final-20261224-c-restaurant/menu');
  const index=publicPage.getByRole('navigation',{name:'Menu categories'});
  await index.getByRole('link',{name:'Salads',exact:true}).click();
  assert(await publicPage.evaluate(()=>!!document.getElementById(decodeURIComponent(location.hash.slice(1)))));
  await publicPage.close();
  const context=await browser.newContext();
  let original,changed=false;
  try{
   const login=await context.request.post(base+'/api/v1/auth/login',{data:{email:account.email,password:account.password}});
   assert(login.ok());
   const read=async()=>{const response=await context.request.get(base+'/api/v1/websites/draft');assert(response.ok());return response.json();};
   original=await read();
   fs.writeFileSync(path.join(root,'fashion','collection-edit-original.json'),JSON.stringify(original.draft),{mode:0o600});
   const page=await context.newPage();await page.goto(base+'/editor');
   await page.getByText('Evening Edit',{exact:true}).first().click();
   const control=page.getByLabel('Show matching collection product image');await control.waitFor();
   await control.uncheck();
   changed=true;await page.getByRole('button',{name:'Save Draft'}).click();
   await page.getByLabel('Draft save status').filter({hasText:'Saved'}).waitFor({timeout:30000});
   await page.reload();await page.getByText('Evening Edit',{exact:true}).first().click();
   assert.equal(await control.isChecked(),false);
   console.log('Menu category navigation and collection image edit/save/reopen passed.');
  }finally{
   if(original&&changed){
    const currentResponse=await context.request.get(base+'/api/v1/websites/draft');assert(currentResponse.ok());
    const current=await currentResponse.json();
    const restored=await context.request.put(base+'/api/v1/websites/draft',{data:{model:original.draft,expectedRevision:current.revision}});
    assert(restored.ok(),'Original local draft must be restored.');
   }
   await context.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error('Local acceptance stopped:',e.message.slice(0,180));process.exitCode=1;});
