import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

const base='http://127.0.0.1:4181/tests/launch-demo/preview.html';
const out='artifacts/launch-sprint-demo';
await fs.mkdir(out,{recursive:true});
const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
const results=[];
try {
  for(let site=0;site<4;site++) for(const [device,width,height] of [
    ['desktop',1440,900],['tablet',820,1180],['mobile',390,844]
  ]) {
    const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'});
    const page=await context.newPage();
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto(base+'?site='+site,{waitUntil:'networkidle'});
    const root=page.locator('.cyb-site');
    await root.waitFor();
    await root.locator('img').evaluateAll(images=>Promise.all(images.map(async image=>{
      image.loading='eager'; await image.decode();
    })));
    const state=await root.evaluate(el=>({
      overflow:el.scrollWidth>el.clientWidth+2,
      headings:el.querySelectorAll('main h1').length,
      arrangement:el.querySelector('.cyb-hero')?.dataset.heroLayout
    }));
    const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
    await page.screenshot({path:out+'/'+site+'-'+device+'.jpg',type:'jpeg',quality:85});
    if(device==='desktop') await page.screenshot({path:out+'/'+site+'-full.jpg',fullPage:true,type:'jpeg',quality:80});
    const toggle=page.locator('.cyb-menu-toggle');
    if(await toggle.isVisible()) await toggle.click();
    await page.locator('.cyb-nav nav').getByRole('link',{name:'Contact',exact:true}).click();
    await page.getByRole('textbox',{name:'Your name'}).fill('Demo Visitor');
    await page.getByRole('textbox',{name:'Email'}).fill('demo@example.test');
    await page.getByRole('textbox',{name:'Message'}).fill('Local demonstration inquiry.');
    await page.getByRole('button',{name:'Send inquiry'}).click();
    await page.getByRole('status').filter({hasText:'received'}).waitFor();
    const result={site,device,...state,errors,violations:axe.violations.map(v=>v.id),contact:true};
    results.push(result);
    await context.close();
    assert.equal(state.overflow,false);
    assert.equal(state.headings,1);
    assert.deepEqual(errors,[]);
    assert.deepEqual(result.violations,[]);
    console.log(site,device,'passed');
  }
} finally {
  await fs.writeFile(out+'/results.json',JSON.stringify(results,null,2)+'\n');
  await browser.close();
}
