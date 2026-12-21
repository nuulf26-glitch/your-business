import {chromium} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs/promises';
const base='http://127.0.0.1:4181';
const out='artifacts/fresh-pilot/screenshots';
await fs.mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
const results=[];
try{
 for(const index of (process.env.CYB_QA_IDS||'0,1,2,3').split(',').map(Number)){
  const site=JSON.parse(await fs.readFile('artifacts/fresh-pilot/site-'+index+'.json','utf8'));
  for(const phase of (process.env.CYB_REFINED?['refined']:['original',...(site.edited?['edited']:[])])){
   for(const [device,width,height] of [['desktop',1440,900],['tablet',820,1180],['mobile',390,844]]){
    const context=await browser.newContext({viewport:{width,height}});
    const page=await context.newPage();
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(base+'/tests/design-qa/fresh-preview.html?site='+index+(phase==='edited'?'&edited=1':phase==='refined'?'&refined=1':''),{waitUntil:'networkidle'});
    await page.locator('.cyb-hero').waitFor();
    await page.locator('.cyb-hero img').waitFor({state:'visible'});
    await page.locator('img').evaluateAll(images=>Promise.all(images.map(async img=>{img.loading='eager';try{await img.decode();}catch{}})));
    const state=await page.locator('.cyb-site').evaluate(el=>({
      lang:el.lang,dir:el.dir,profile:el.dataset.designProfile,composition:el.querySelector('.cyb-hero')?.dataset.composition,
      overflow:el.scrollWidth>el.clientWidth+2,broken:[...el.querySelectorAll('img')].filter(i=>!i.naturalWidth).map(i=>i.getAttribute('src')),
      heading:el.querySelector('main h1')?.textContent
    }));
    const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
    const stem=index+'-'+phase+'-'+device;
    await page.screenshot({path:out+'/'+stem+'.jpg',type:'jpeg',quality:82,timeout:60000});
    const toggle=page.locator('.cyb-menu-toggle');if(await toggle.isVisible())await toggle.click();
    const nav=page.locator('.cyb-nav nav'),labels=await nav.locator('a').allTextContents();
    const journey=nav.getByRole('link',{name:site.model.language==='ar'?'الخطوات':'How it works',exact:true});
    let journeyHeading=null,focus=null;
    if(await journey.count()){
      await journey.click();
      await page.waitForFunction(()=>document.activeElement===document.querySelector('.cyb-site main'));
      journeyHeading=await page.locator('main h1').textContent();
      focus=true;
      if(device==='desktop')await page.screenshot({path:out+'/'+stem+'-journey.jpg',type:'jpeg',quality:82});
    }
    results.push({index,name:site.name,phase,device,...state,labels,journeyHeading,focus,errors,
      violations:axe.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.length}))});
    await fs.writeFile('artifacts/fresh-pilot/browser-results-'+index+(process.env.CYB_REFINED?'-refined':'')+'.json',JSON.stringify(results,null,2)+'\n');
    await context.close();console.log(stem+' reviewed');
   }
  }
 }
}finally{await browser.close();}
