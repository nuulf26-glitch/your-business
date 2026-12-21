// Offline comparison of saved pilot models. No provider or hosted API calls.
import {chromium} from '@playwright/test';
import fs from 'node:fs/promises';
const base='http://127.0.0.1:'+(process.env.CYB_QA_PORT||4181);
const out=process.env.CYB_QA_OUTPUT||'artifacts/pilot-replay';
await fs.mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
try {
 for(const index of (process.env.CYB_QA_IDS||'0,1,2,3,4,5,6,7,8,9').split(',').map(Number))
  for(const [device,width,height] of [['desktop',1440,900],['mobile',390,844]])
   for(const phase of ['before','after']) {
    const page=await browser.newPage({viewport:{width,height}});
    await page.goto(base+'/tests/design-qa/paid-preview.html?site='+(index+1)+(phase==='after'?'&after=1':''),{waitUntil:'networkidle'});
    await page.locator('.cyb-hero').waitFor();
    await page.locator('img').evaluateAll(images=>Promise.all(images.map(async img=>{img.loading='eager';try{await img.decode();}catch{}})));
    await page.screenshot({path:out+'/'+index+'-'+device+'-'+phase+'.jpg',type:'jpeg',quality:75,timeout:60000});
    await page.close();
    console.log(index,device,phase);
   }
} finally {await browser.close();}
