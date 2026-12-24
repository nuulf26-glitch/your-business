// Read-only navigation and metadata checks on published synthetic sites.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('@playwright/test');
const root=path.resolve('.local-qa/live-provider/final-20261224-d'),base='http://127.0.0.1:4176';
(async()=>{
  const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
  const results=[];
  try{
    for(const industry of ['technology','fashion']){
      const dir=path.join(root,industry),state=JSON.parse(fs.readFileSync(path.join(dir,'state.json')));
      const model=JSON.parse(fs.readFileSync(path.join(dir,'edited.json'))).model;
      assert(state.complete&&state.slug==='final-20261224-d-'+industry);
      for(const p of model.pages){
        const context=await browser.newContext({viewport:{width:1280,height:850}});
        try{
          const page=await context.newPage(),url=base+'/store/'+state.slug+(p.slug?'/'+p.slug:'');
          const response=await page.goto(url,{waitUntil:'domcontentloaded'});
          assert(response?.ok());await page.locator('.cyb-site').waitFor();
          await page.waitForFunction(()=>!!document.querySelector('link[rel="canonical"]')?.href);
          const meta=await page.evaluate(()=>({
            title:document.title,canonical:document.querySelector('link[rel="canonical"]')?.href,
            description:document.querySelector('meta[name="description"]')?.content,
            headings:document.querySelectorAll('.cyb-site h1').length,
            links:[...document.querySelectorAll('.cyb-nav nav a')].map(a=>a.getAttribute('href'))
          }));
          assert(meta.title&&meta.canonical&&meta.headings===1);
          assert(new URL(meta.canonical).pathname===new URL(url).pathname);
          assert(meta.links.every(h=>h?.startsWith('/store/'+state.slug)));
          if(meta.links.length){
            await page.locator('.cyb-nav nav a').first().click();
            await page.locator('.cyb-site').waitFor();
          }
          results.push({industry,page:p.id,title:!!meta.title,canonical:true,description:!!meta.description,
            heading:true,navLinks:meta.links.length});
        }finally{await context.close();}
        await new Promise(r=>setTimeout(r,500));
      }
    }
  }finally{await browser.close();}
  fs.writeFileSync(path.join(root,'seo-navigation-acceptance.json'),JSON.stringify(results,null,2),{mode:0o600});
  console.log('Verified',results.length,'published pages. Missing descriptions:',results.filter(r=>!r.description).length);
})().catch(e=>{console.error('Acceptance stopped:',e.message.slice(0,180));process.exitCode=1;});
