import {chromium} from '@playwright/test';
import fs from 'node:fs';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-sandbox']});
const out='docs/qa/commercial-pilot-20261220/professional';
fs.mkdirSync(out,{recursive:true});
const results=[];
try{
 for(const [device,width,height] of [['desktop',1440,900],['tablet',768,1024],['mobile',390,844]]){
  const page=await browser.newPage({viewport:{width,height}});
  await page.goto('http://127.0.0.1:4179/tests/ai-website-quality/?site=professional');
  await page.locator('.cyb-hero h1').waitFor();
  const image=page.locator('.cyb-hero img'); await image.evaluate(e=>e.decode());
  await page.screenshot({path:out+'/'+device+'.jpg',fullPage:true,quality:82});
  const toggle=page.locator('.cyb-menu-toggle'); if(await toggle.isVisible()) await toggle.click();
  await page.locator('.cyb-nav nav a').nth(2).click();
  await page.getByRole('heading',{name:'Accounting services'}).waitFor();
  if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))throw Error('Overflow');
  results.push({device,imageDecoded:true,servicesNavigation:true,noOverflow:true});
  await page.close();
 }
}finally{await browser.close();}
fs.writeFileSync(out+'/results.json',JSON.stringify(results,null,2));
