import { chromium } from '@playwright/test';
import fs from 'node:fs';
const sites=JSON.parse(fs.readFileSync(new URL('./pilot-revised.json',import.meta.url)));
const out='docs/qa/commercial-revision-20261220/screenshots';
fs.mkdirSync(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-sandbox']});
const results=[];
try {
 let next=0;
 await Promise.all(Array.from({length:4},async()=>{
  while(next<sites.length){
   const site=sites[next++], checks=[];
   for(const [device,width,height] of [['desktop',1440,900],['tablet',768,1024],['mobile',390,844]]){
    const page=await browser.newPage({viewport:{width,height}});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    try {
     await page.goto('http://127.0.0.1:4179/tests/ai-website-quality/?revised=1&site='+site.id);
     await page.locator('.cyb-hero h1').waitFor();
     const pages=device==='desktop'?site.model.pages:[site.model.pages[0]];
     for(const [index,p] of pages.entries()){
      if(index){
       const toggle=page.getByRole('button',{name:'Toggle navigation'});
       if(await toggle.isVisible()&&await toggle.getAttribute('aria-expanded')!=='true')await toggle.click();
       await page.locator('.cyb-nav nav a').nth(index).click();
      }
      const images=await page.locator('main img').all();
      for(const image of images){await image.scrollIntoViewIfNeeded();await image.evaluate(e=>e.decode());}
      const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
      const headings=await page.getByRole('heading',{level:1}).count();
      const heroOverflow=await page.locator('.cyb-hero h1').count()?await page.locator('.cyb-hero h1').evaluate(e=>e.scrollWidth>e.clientWidth+1):false;
      const file=site.id+'-'+device+'-'+(p.slug||'home')+'.jpg';
      await page.evaluate(()=>window.scrollTo(0,0));
      await page.screenshot({path:out+'/'+file,fullPage:true,quality:82,animations:'disabled'});
      checks.push({device,page:p.slug||'home',overflow,headings,heroOverflow,screenshot:file});
     }
    }catch(e){errors.push(e.message);}
    await page.close();
    if(errors.length)checks.push({device,errors});
   }
   results.push({site:site.id,checks});console.log(site.id+' reviewed');
  }
 }));
} finally {await browser.close();}
fs.writeFileSync(out+'/results.json',JSON.stringify(results,null,2));
