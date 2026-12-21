import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
const results=[];
try {
  for(const site of [0,10,11]) {
    const page=await browser.newPage({viewport:{width:390,height:844}});
    await page.goto('http://127.0.0.1:4181/tests/design-qa/synthetic-preview.html?site='+site,{waitUntil:'networkidle'});
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(()=>document.activeElement?.classList.contains('cyb-skip-link')),true);
    await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(()=>document.activeElement?.tagName),'MAIN');
    const toggle=page.locator('.cyb-menu-toggle');
    await toggle.focus();
    await page.keyboard.press('Enter');
    assert.equal(await toggle.getAttribute('aria-expanded'),'true');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Escape');
    assert.equal(await toggle.getAttribute('aria-expanded'),'false');
    assert.equal(await toggle.evaluate(el=>document.activeElement===el),true);
    await page.keyboard.press('Enter');
    const links=page.locator('.cyb-nav nav a');
    const labels=await links.allTextContents();
    const keys=labels.map(label=>label.normalize('NFKC').replace(/[\u064b-\u065f\u0670]/g,'').replace(/\s+/g,' ').trim().toLowerCase());
    assert.equal(new Set(keys).size,keys.length);
    const contact=links.last();
    await contact.focus();
    await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(()=>document.activeElement?.tagName),'MAIN');
    const dir=await page.locator('.cyb-site').getAttribute('dir');
    if(site!==0) assert.equal(dir,'rtl');
    assert.ok(await page.locator('.cyb-form label').count()>=3);
    results.push({site,dir,skip:true,menu:true,focusRestored:true,uniqueNavigation:true,contactFocus:true});
    await page.close();
  }
} finally {
  await fs.mkdir('artifacts/launch-sprint-rtl',{recursive:true});
  await fs.writeFile('artifacts/launch-sprint-rtl/keyboard.json',JSON.stringify(results,null,2)+'\n');
  await browser.close();
}
console.log(JSON.stringify(results));
