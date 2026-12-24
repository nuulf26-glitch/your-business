const {chromium}=require('@playwright/test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'}),results=[];
 try{
  for(const industry of ['fashion','jewelry','restaurant']){
   const state=JSON.parse(fs.readFileSync('.local-qa/live-provider/evidence/'+industry+'/state.json'));
   assert(/^live-qa-/.test(state.slug));
   for(const width of [1440,390]){
    const page=await browser.newPage({viewport:{width,height:900}});
    try{
     await page.goto('http://127.0.0.1:4175/store/'+state.slug);
     await page.locator('.cyb-site').first().waitFor();
     let focused=0;for(let n=0;n<25;n++){await page.keyboard.press('Tab');if(await page.evaluate(()=>!!document.activeElement?.matches('a,button,input,select,textarea')))focused++;}
     assert(focused>0,'No keyboard focusable controls');
     if(width===390){
      await page.reload();
      const menu=page.getByRole('button',{name:/menu/i}).first();
      if(await menu.count()){await menu.focus();await page.keyboard.press('Enter');assert.equal(await menu.getAttribute('aria-expanded'),'true');}
     }
     results.push({industry,width,focused,pass:true});
    }catch(e){results.push({industry,width,pass:false,error:e.message.slice(0,160)});}
    finally{await page.close();}
   }
  }
 }finally{await browser.close();}
 fs.writeFileSync('.local-qa/live-provider/keyboard-acceptance.json',JSON.stringify(results,null,2),{mode:0o600});
 console.log(results);if(results.some(r=>!r.pass))process.exitCode=1;
})().catch(()=>{process.exitCode=1;});
