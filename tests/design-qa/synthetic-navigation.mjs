import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const base=process.env.CYB_LOCAL_PREVIEW_URL||'http://127.0.0.1:4181';
if(!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(base)) throw Error('Loopback preview required');
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
try {
 for(let index=0;index<12;index++){
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  await page.goto(base+'/tests/design-qa/synthetic-preview.html?site='+index);
  const nav=page.locator('.cyb-nav nav');
  await nav.waitFor();
  const links=nav.locator('a');
  const labels=await links.allTextContents();
  const normalize=s=>s.normalize('NFKC').replace(/[\u0640\u064b-\u065f\u0670]/g,'').trim().replace(/\s+/g,' ').toLowerCase();
  assert.equal(new Set(labels.map(normalize)).size,labels.length);
  for(let i=1;i<labels.length;i++){
   await links.nth(i).click();
   await page.waitForFunction(()=>document.activeElement===document.querySelector('.cyb-site main'));
   assert.equal(await page.locator('main h1').count(),1);
   assert.ok((await page.locator('main h1').textContent()).trim());
   assert.equal(await links.nth(i).getAttribute('aria-current'),'page');
   await links.nth(0).click();
   await page.locator('.cyb-hero').waitFor();
  }
  console.log('Site '+index+' checked '+labels.length+' navigation links');
  await page.close();
 }
} finally {await browser.close();}
