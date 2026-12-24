// Keyboard and accessibility-tree checks on published synthetic sites only.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('@playwright/test');
const run=process.argv[2],folio=run==='final-20261224-d',base='http://127.0.0.1:4177';
if(!['final-20261224-e','final-20261224-f','final-20261224-g'].includes(run))throw Error('Isolated QA run required.');
const root=path.resolve('.local-qa/live-provider',run);
(async()=>{
 const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'}),results=[];
 try{
  for(const industry of (folio?['technology','fashion']:['technology','fashion','jewelry','restaurant']))for(const width of [1440,390]){
   const state=JSON.parse(fs.readFileSync(path.join(root,industry,'state.json')));
   assert(state.complete&&state.slug===run+'-'+industry);
   const context=await browser.newContext({viewport:{width,height:900}});
   try{
    const page=await context.newPage();await page.goto(base+'/store/'+state.slug,{waitUntil:'commit'});
    await page.locator('.cyb-site').waitFor();await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(()=>document.activeElement?.textContent?.trim()),'Skip to content');
    await page.keyboard.press('Enter');assert.equal(await page.evaluate(()=>document.activeElement?.tagName),'MAIN');
    const toggle=page.getByRole('button',{name:'Menu Toggle navigation'});
    if(width===390){await toggle.focus();await page.keyboard.press('Enter');assert.equal(await toggle.getAttribute('aria-expanded'),'true');
     await page.keyboard.press('Escape');assert.equal(await toggle.getAttribute('aria-expanded'),'false');}
    const headings=await page.locator('.cyb-site').getByRole('heading').count();assert(headings>0);
    const tree=await page.locator('.cyb-site').ariaSnapshot();assert(/heading/.test(tree));
    results.push({industry,width,skipLink:true,menuKeyboard:width===390?true:null,headings,accessibleTree:true});
   }finally{await context.close();}
  }
 }finally{await browser.close();}
 fs.writeFileSync(path.join(root,'keyboard-acceptance.json'),JSON.stringify(results,null,2),{mode:0o600});
 console.log('Keyboard checks passed for',results.length,'viewports.');
})().catch(e=>{console.error(e.message);process.exitCode=1;});
