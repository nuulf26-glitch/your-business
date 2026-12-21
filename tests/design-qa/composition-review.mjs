import {chromium} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const out='artifacts/composition-demo/screenshots';
await fs.mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
const results=[];
try {
 for(const site of [0,1]) for(const arm of ['baseline','composition']) for(const [device,width,height] of [
  ['desktop',1440,900],['tablet',820,1180],['mobile',390,844]]) {
  const context=await browser.newContext({viewport:{width,height}}),page=await context.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto((process.env.CYB_LOCAL_PREVIEW_URL || 'http://127.0.0.1:4181')+'/tests/design-qa/composition-preview.html?site='+site+'&arm='+arm,{waitUntil:'networkidle'});
  await page.locator('.cyb-hero').waitFor();
  await page.locator('img').evaluateAll(images=>Promise.all(images.map(async image=>{image.loading='eager';try{await image.decode()}catch{}})));
  const state=await page.locator('.cyb-site').evaluate(el=>({
   overflow:el.scrollWidth>el.clientWidth+2,
   broken:[...el.querySelectorAll('img')].filter(i=>!i.naturalWidth).length,
   columns:el.querySelectorAll('.cyb-group-columns').length,
   headings:el.querySelectorAll('main h1').length
  }));
  const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
  await page.screenshot({path:out+'/'+site+'-'+arm+'-'+device+'.jpg',type:'jpeg',quality:80,fullPage:true});
  const toggle=page.locator('.cyb-menu-toggle');if(await toggle.isVisible())await toggle.click();
  const about=page.locator('.cyb-nav nav a').nth(1);await about.click();
  await page.waitForFunction(()=>document.activeElement===document.querySelector('.cyb-site main'));
  const result={site,arm,device,...state,violations:axe.violations.map(v=>v.id),errors,navigationFocus:true};
  results.push(result);await context.close();
  assert.equal(state.overflow,false);assert.equal(state.broken,0);assert.equal(state.headings,1);
  assert.equal(axe.violations.length,0);assert.equal(errors.length,0);
 }
} finally {
 await fs.writeFile('artifacts/composition-demo/browser-results.json',JSON.stringify(results,null,2));
 await browser.close();
}
console.log('Rendered '+results.length+' mock comparison viewports.');
