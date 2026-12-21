import {chromium} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const base=process.env.CYB_LOCAL_PREVIEW_URL||'http://127.0.0.1:4181';
if(!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(base))throw Error('Local preview only.');
const out='artifacts/flexible-staging/screenshots';await fs.mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
const results=[];
try{
 for(let site=0;site<5;site++)for(const [device,width,height] of [['desktop',1440,900],['tablet',820,1180],['mobile',390,844]]){
  const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/tests/design-qa/flexible-staging.html?site='+site,{waitUntil:'networkidle'});
  await page.locator('.cyb-hero').waitFor();
  await page.locator('img').evaluateAll(images=>Promise.all(images.map(async i=>{i.loading='eager';try{await i.decode()}catch{}})));
  const state=await page.locator('.cyb-site').evaluate(el=>({overflow:el.scrollWidth>el.clientWidth+2,
   broken:[...el.querySelectorAll('img')].filter(i=>!i.naturalWidth).length,h1:el.querySelectorAll('main h1').length,
   direction:document.documentElement.dir,language:document.documentElement.lang,
   grids:[...el.querySelectorAll('.cyb-layout-grid')].map(g=>getComputedStyle(g).gridTemplateColumns),
   heroLayout:el.querySelector('.cyb-hero')?.dataset.heroLayout}));
  assert.equal(state.overflow,false);assert.equal(state.broken,0);assert.equal(state.h1,1);
  assert.equal(state.direction,site===4?'rtl':'ltr');
  const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
  await page.screenshot({path:out+'/'+site+'-'+device+'.jpg',type:'jpeg',quality:85,fullPage:true});
  const toggle=page.locator('.cyb-menu-toggle');if(await toggle.isVisible()){await toggle.focus();await page.keyboard.press('Enter');}
  const nav=page.locator('.cyb-nav nav a');const labels=await nav.allTextContents();
  assert.equal(new Set(labels.map(x=>x.trim())).size,labels.length);
  for(let i=1;i<labels.length;i++){await nav.nth(i).focus();await page.keyboard.press('Enter');await page.waitForFunction(()=>document.activeElement===document.querySelector('.cyb-site main'));if(await toggle.isVisible())await toggle.click();}
  assert.deepEqual(errors,[]);
  results.push({site,device,...state,errors,navigationLinks:labels.length,keyboardNavigation:true,axe:axe.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.length}))});
  await context.close();console.log('Reviewed',site,device);
 }
}finally{await fs.writeFile('artifacts/flexible-staging/browser-results.json',JSON.stringify(results,null,2));await browser.close();}
