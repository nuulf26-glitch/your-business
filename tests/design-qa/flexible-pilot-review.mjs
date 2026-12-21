import {chromium} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs/promises';
const models=JSON.parse(await fs.readFile('docs/qa/flexible-pilot-20261223/fixtures.json','utf8'));
const names=['fashion','restaurant','technology'];
const root=process.env.CYB_REVIEW_DIR||'artifacts/flexible-pilot-review';await fs.mkdir(root,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
const results=[];
try{
 for(let site=0;site<models.length;site++)for(const [device,width,height] of [['desktop',1440,900],['tablet',820,1180],['mobile',390,844]]){
  const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  const model=models[site],industry=names[site%3],version=site<3?'generated':'edited';
  for(let p=0;p<model.pages.length;p++){
   const slug=model.pages[p].slug;
   await page.goto('http://127.0.0.1:4181/tests/design-qa/flexible-staging.html?source=pilot&site='+site+'&slug='+encodeURIComponent(slug),{waitUntil:'networkidle'});
   await page.locator('.cyb-site').waitFor();
   await page.locator('img').evaluateAll(images=>Promise.all(images.map(async i=>{i.loading='eager';try{await i.decode()}catch{}})));
   const state=await page.locator('.cyb-site').evaluate(el=>({overflow:el.scrollWidth>el.clientWidth+2,
    broken:[...el.querySelectorAll('img')].filter(i=>!i.naturalWidth).length,
    h1:el.querySelectorAll('main h1').length,images:el.querySelectorAll('img').length,
    links:el.querySelectorAll('nav a').length,grids:el.querySelectorAll('.cyb-layout-grid').length}));
   const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
   const file=industry+'-'+version+'-'+device+'-page'+p+'.jpg';
   await page.screenshot({path:root+'/'+file,type:'jpeg',quality:83,fullPage:true});
   let keyboardNavigation=null;
   if(p===0){
    const toggle=page.locator('.cyb-menu-toggle');if(await toggle.isVisible()){await toggle.focus();await page.keyboard.press('Enter');}
    const nav=page.locator('.cyb-nav nav a');
    if(await nav.count()>1){await nav.nth(1).focus();await page.keyboard.press('Enter');
      await page.waitForFunction(()=>document.activeElement===document.querySelector('.cyb-site main'));keyboardNavigation=true;}
   }
   results.push({industry,version,device,page:slug,file,...state,keyboardNavigation,errors:[...errors],
    axe:axe.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.length}))});
  }
  await context.close();console.log('Reviewed',industry,version,device);
 }
}finally{await fs.writeFile(root+'/browser-results.json',JSON.stringify(results,null,2));await browser.close();}
