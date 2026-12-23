import {test,expect} from '@playwright/test';
import process from 'node:process';

test('authenticated visual generation, correction and recovery',async({page,browser})=>{
 test.setTimeout(240000);
 await page.goto('/login');
 await page.locator('#loginEmail').fill('commercial-jewelry@example.test');
 await page.locator('input[autocomplete="current-password"]').fill(process.env.E2E_TEST_PASSWORD);
 await page.getByRole('button',{name:'Log in'}).click();
 await expect(page).toHaveURL(/dashboard/);
 const api=async(p,method='GET',body)=>page.evaluate(async({p,method,body})=>{
  const r=await fetch('/api/v1'+p,{method,credentials:'include',headers:{'Content-Type':'application/json'},
   ...(body?{body:JSON.stringify(body)}:{})});
  return {status:r.status,data:await r.json().catch(()=>null)};
 },{p,method,body});
 const product=await api('/products','POST',{data:{name:'Fictional silver ring',category:'Rings',sellingPrice:90,
  stock:5,imageUrl:'/images/editorial/rings.jpg',description:'A simple sample band.',status:'active'}});
 expect(product.status).toBeLessThan(300);
 const requestId=globalThis.crypto.randomUUID();
 const input={requestId,mode:'builder',builderEngine:'flexible',businessName:'QA Jewelry',
  prompt:'Create a jewelry studio website with a product collection and an inquiry page.'};
 const start=await api('/websites/ai/jobs','POST',input);expect(start.status).toBeLessThan(300);
 let job;
 for(let i=0;i<100;i++){
  job=(await api('/websites/ai/jobs/'+requestId)).data;
  if(job.status==='completed'||job.status==='needs-review')break;
  await new Promise(r=>setTimeout(r,1000));
 }
 expect(job.status,JSON.stringify(job)).toBe('completed');
 expect(job.result.visualReview.criteria).toHaveLength(13);
 expect(job.result.visualReview.changes.some(c=>c.action==='product-layout')).toBeTruthy();
 const replay=await api('/websites/ai/jobs','POST',input);expect(replay.data.status).toBe('completed');
 const conflict=await api('/websites/ai/jobs','POST',{...input,prompt:'Different business request'});
 expect(conflict.status).toBe(409);
 const other=await browser.newPage();
 await other.goto('/login');await other.locator('#loginEmail').fill('commercial-fashion@example.test');
 await other.locator('input[autocomplete="current-password"]').fill(process.env.E2E_TEST_PASSWORD);
 await other.getByRole('button',{name:'Log in'}).click();await expect(other).toHaveURL(/dashboard/);
 const status=await other.evaluate(async id=>(await fetch('/api/v1/websites/ai/jobs/'+id)).status,requestId);
 expect(status).toBe(404);await other.close();
 const saved=await api('/websites/draft','PUT',{model:job.result.model});expect(saved.status).toBeLessThan(300);
 const published=await api('/websites/publish','POST',{model:job.result.model});expect(published.status).toBeLessThan(300);
 await page.goto('/store/qa-jewelry');await expect(page.locator('.cyb-site')).toBeVisible();
});
