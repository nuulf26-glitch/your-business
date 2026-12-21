// The credential is supplied through the process environment and never printed.
import {chromium,expect} from '@playwright/test';
import {createHmac} from 'node:crypto';
import fs from 'node:fs';
const origin=process.env.CYB_QA_ORIGIN||'';
const url=new URL(origin);
if(!((/^https:$/.test(url.protocol)&&/^cyb-commercial-qa-pr124-[a-z0-9]+\.onrender\.com$/.test(url.hostname)) || (process.env.CYB_LOCAL_QA==='true'&&url.hostname==='127.0.0.1'&&url.port==='3089'))||
   !process.env.CYB_QA_ACCESS)throw Error('An isolated QA origin and access token are required.');
const access=process.env.CYB_QA_ACCESS;
const password=createHmac('sha256',access).update('cyb-commercial-qa-browser').digest('hex');
const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
try{
 const context=await browser.newContext({httpCredentials:{username:'qa',password:access,origin},viewport:{width:1440,height:900}});
 const page=await context.newPage();
 if(process.env.CYB_QA_CAPTURE_ONLY!=='true'){
 await page.goto(origin+'/login',{waitUntil:'domcontentloaded',timeout:60000});
 await page.locator('#loginEmail').fill('browser-owner@example.test');
 await page.locator('input[autocomplete="current-password"]').fill(password);
 await page.getByRole('button',{name:'Log in'}).click();
 await expect(page).toHaveURL(/\/dashboard(?:$|\?)/);
 await page.goto(origin+'/editor',{waitUntil:'domcontentloaded',timeout:60000});
 await page.getByRole('button',{name:/Design with AI/}).click();
 await page.getByLabel('Business name (optional)').fill('Synthetic Browser Jewelry');
 await page.getByLabel('Describe your website').fill('Bespoke gold jewelry studio with commissions and appointments');
 await page.getByRole('button',{name:'Create my website'}).click();
 await expect(page.getByRole('dialog').getByText('Before publishing',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:/Replace website|Apply design/}).click();
 const confirm=page.getByRole('button',{name:'Confirm replacement'});
 if(await confirm.isVisible())await confirm.click();
 await page.getByLabel('What should I change?').fill('Change the primary color to navy');
 await page.getByRole('button',{name:'Preview changes'}).click();
 await page.getByRole('button',{name:'Apply changes'}).click();
 await page.getByRole('button',{name:'Close',exact:true}).click();
 await page.getByRole('button',{name:'Save Draft'}).click();
 await expect(page.getByLabel('Draft save status')).toHaveText('Saved');
 await page.reload({waitUntil:'domcontentloaded',timeout:60000});
 await expect(page.getByLabel('Business name',{exact:true})).toHaveValue('Synthetic Browser Jewelry');
 const result=await page.evaluate(async()=>{
   const draft=await fetch('/api/v1/websites/draft',{credentials:'include'}).then(r=>r.json());
   const response=await fetch('/api/v1/websites/publish',{method:'POST',credentials:'include',
     headers:{'Content-Type':'application/json'},body:JSON.stringify({model:draft.draft})});
   return {status:response.status,body:await response.json()};
 });
 expect(result.status).toBeLessThan(400);
 expect(result.body.published).toBe(true);
 await page.goto(origin+'/store/cyb-qa-browser-jewelry',{waitUntil:'domcontentloaded',timeout:60000});
 await expect(page.getByRole('heading',{level:1})).toContainText('Bespoke gold jewelry');
 }
 if(process.env.CYB_QA_SCREENSHOTS){
   fs.mkdirSync(process.env.CYB_QA_SCREENSHOTS,{recursive:true});
   for(const [device,width,height] of [['desktop',1440,900],['tablet',768,1024],['mobile',390,844]]){
     await page.setViewportSize({width,height});
     await page.goto(origin+'/store/cyb-qa-browser-jewelry',{waitUntil:'domcontentloaded',timeout:60000});
     await expect(page.getByRole('heading',{level:1})).toBeVisible();
     await page.locator('.cyb-hero img').first().evaluate(async image=>{await image.decode();if(!image.naturalWidth)throw Error('Hero image failed to load');});
     expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
     await page.screenshot({path:process.env.CYB_QA_SCREENSHOTS+'/'+device+'.jpg',fullPage:true,quality:82});
   }
 }
 console.log(process.env.CYB_QA_CAPTURE_ONLY==='true'?'Hosted screenshots captured.':'Hosted browser acceptance passed for generation, editing, save, reopen and publication.');
 await context.close();
}finally{await browser.close();}
