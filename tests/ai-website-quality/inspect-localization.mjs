import { chromium } from '@playwright/test';
import fs from 'node:fs';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-sandbox']});
const results=[];
try {
 for(const [device,width,height] of [['desktop',1440,900],['tablet',768,1024],['mobile',390,844]]){
  const page=await browser.newPage({viewport:{width,height}});
  await page.goto((process.env.CYB_QA_URL||'http://127.0.0.1:4179')+'/tests/ai-website-quality/?site=jewelry-ar');
  await page.locator('.cyb-hero h1').waitFor();
  if(await page.locator('.cyb-site').getAttribute('dir')!=='rtl') throw Error('RTL missing');
  const toggle=page.getByRole('button',{name:'فتح قائمة التنقل'});
  if(await toggle.isVisible()) await toggle.click();
  await page.locator('.cyb-nav nav a').nth(2).click();
  await page.getByText('لا توجد منتجات معروضة حالياً.').waitFor();
  if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))throw Error('Overflow');
  results.push({device,rtl:true,localizedEmptyCatalog:true});
  await page.close();
 }
} finally {await browser.close();}
fs.writeFileSync('docs/qa/commercial-pilot-20261220/localization-checks.json',JSON.stringify(results,null,2));
