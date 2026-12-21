import {chromium} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const base=process.env.CYB_LOCAL_PREVIEW_URL||'http://127.0.0.1:4181';
if(!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(base))throw Error('Local review only.');
const sites=JSON.parse(await fs.readFile('artifacts/strategic-pilot/sites.json','utf8'));
const out='artifacts/strategic-pilot/screenshots';await fs.mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
const results=[];
try {
 for(const index of (process.env.CYB_SITE_IDS||sites.map((_,i)=>i).join(',')).split(',').map(Number)){
  const site=sites[index];
  for(const [device,width,height] of [['desktop',1440,900],['tablet',820,1180],['mobile',390,844]]){
   const context=await browser.newContext({viewport:{width,height}}),page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   const url=(slug='',edited=false)=>base+'/tests/design-qa/strategic-preview.html?'+new URLSearchParams({site:String(index),slug,edited:edited?'1':'0'});
   await page.goto(url(),{waitUntil:'networkidle'});
   await page.locator('.cyb-hero').waitFor();
   await page.locator('img').evaluateAll(images=>Promise.all(images.map(async img=>{img.loading='eager';try{await img.decode()}catch{}})));
   const state=await page.locator('.cyb-site').evaluate(el=>({
    dir:el.dir,lang:el.lang,overflow:el.scrollWidth>el.clientWidth+2,
    broken:[...el.querySelectorAll('img')].filter(i=>!i.naturalWidth).length,
    images:[...el.querySelectorAll('img')].map(i=>i.getAttribute('src')),
    h1:el.querySelectorAll('main h1').length,
    heroOverlap:(()=>{
     const a=el.querySelector('.cyb-hero-copy')?.getBoundingClientRect();
     const b=el.querySelector('.cyb-hero .cyb-editorial-image')?.getBoundingClientRect();
     return !!(a&&b&&Math.min(a.right,b.right)-Math.max(a.left,b.left)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2);
    })()
   }));
   assert.equal(state.heroOverlap,false,'Hero text and image overlap');
   const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
   await page.screenshot({path:out+'/'+index+'-home-'+device+'.jpg',type:'jpeg',quality:85,fullPage:true});
   const toggle=page.locator('.cyb-menu-toggle');if(await toggle.isVisible())await toggle.click();
   const nav=page.locator('.cyb-nav nav a');const labels=await nav.allTextContents();
   const about=nav.nth(1);await about.click();
   await page.waitForFunction(()=>document.activeElement===document.querySelector('.cyb-site main'));
   results.push({index,device,...state,labels,errors,axe:axe.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.length})),navigationFocus:true});
   if(device==='desktop'){
    await page.goto(url(),{waitUntil:'networkidle'});
    const links=page.locator('.cyb-nav nav a');
    const linkCount=await links.count();
    for(let n=1;n<linkCount;n++){
     await links.nth(n).click();
     assert.equal(await links.nth(n).getAttribute('aria-current'),'page','Navigation selection');
     await page.waitForFunction(()=>document.activeElement===document.querySelector('.cyb-site main'));
    }
    results.at(-1).navigationLinks=linkCount;
    for(const p of site.website.pages.slice(1)){
     await page.goto(url(p.slug),{waitUntil:'networkidle'});
     await page.locator('main').waitFor();
     await page.locator('img').evaluateAll(images=>Promise.all(images.map(async img=>{img.loading='eager';try{await img.decode()}catch{}})));
     await page.screenshot({path:out+'/'+index+'-page-'+p.id+'.jpg',type:'jpeg',quality:82,fullPage:true});
    }
    const target=site.briefIndex===0?'about':'contact';
    const p=site.edited.pages.find(p=>p.id===target);
    await page.goto(url(p.slug,true),{waitUntil:'networkidle'});
    await page.locator('main').waitFor();
    await page.screenshot({path:out+'/'+index+'-edited-'+target+'.jpg',type:'jpeg',quality:85,fullPage:true});
   }
   await context.close();
   console.log('Reviewed',index,device);
  }
 }
} finally {
 await fs.writeFile('artifacts/strategic-pilot/browser-results.json',JSON.stringify(results,null,2));
 await browser.close();
}
