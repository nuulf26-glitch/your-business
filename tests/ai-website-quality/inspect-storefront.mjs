import {chromium} from '@playwright/test';
import fs from 'node:fs';
const out='docs/qa/commercial-revision-20261220/storefront';
fs.mkdirSync(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-sandbox']});
const results=[];
try{
 for(const [device,width,height] of [['desktop',1440,900],['tablet',768,1024],['mobile',390,844]]){
  const page=await browser.newPage({viewport:{width,height}});
  await page.route('**/api/v1/**',async route=>{
   const url=route.request().url();
   const body=url.includes('/businesses/public/')?{settings:{commerceSettings:{currency:'AED'}}}:
     url.includes('/bookings/options')?[{start:'2030-04-12T05:00:00.000Z'}]:
     url.includes('/public/bookings')?{id:'synthetic-booking',start:'2030-04-12T05:00:00.000Z',timeZone:'Asia/Dubai'}:
     url.includes('/public/orders')?{id:'synthetic-order'}:{};
   await route.fulfill({json:body});
  });
  await page.addInitScript(()=>localStorage.setItem('businessCart',JSON.stringify([{id:'synthetic-product',name:'منتج',price:18,quantity:1,storeUrl:'synthetic',storeLanguage:'ar',currency:'AED'}])));
  const base=process.env.CYB_QA_URL||'http://127.0.0.1:4179';
  async function verify(label,selector){
   const element=page.locator(selector).first();await element.waitFor();
   if(await element.getAttribute('dir')!=='rtl')throw Error(label+' missing RTL');
   if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))throw Error(label+' overflow');
   await page.screenshot({path:out+'/'+device+'-'+label+'.jpg',fullPage:true,quality:80});
   results.push({device,journey:label,rtl:true,overflow:false});
  }
  await page.goto(base+'/tests/ai-website-quality/storefront-qa.html');
  await page.evaluate(()=>{history.replaceState({},'', '/checkout');window.dispatchEvent(new PopStateEvent('popstate'));});
  await verify('checkout','.checkout-page');
  await page.locator('#fullName').fill('عميل تجريبي');
  await page.locator('#email').fill('qa@example.test');
  await page.locator('#phone').fill('+971500000000');
  await page.locator('#address').fill('عنوان تجريبي');
  await page.locator('#city').fill('دبي');
  await page.getByRole('button',{name:'المتابعة إلى الدفع'}).click();
  await verify('payment','.payment-page');
  await page.evaluate(()=>{history.replaceState({},'', '/booking-qa');window.dispatchEvent(new PopStateEvent('popstate'));});
  await page.getByLabel('الخدمة').selectOption('consult');
  await page.getByLabel(/التاريخ/).fill('2030-04-12');
  await page.getByLabel('الوقت المتاح').selectOption('2030-04-12T05:00:00.000Z');
  await verify('booking','form.cyb-form');
  await page.getByLabel('اسمك').fill('عميل تجريبي');
  await page.getByLabel('البريد الإلكتروني').fill('qa@example.test');
  await page.getByRole('button',{name:'تأكيد الحجز'}).click();
  await page.getByText('تم تأكيد موعدك.').waitFor();
  await page.close();
 }
}finally{await browser.close();}
fs.writeFileSync(out+'/results.json',JSON.stringify(results,null,2)+'\n');
