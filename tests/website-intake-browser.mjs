import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'});
await server.listen();
const port=server.httpServer.address().port;
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
  const page=await browser.newPage({viewport:{width:390,height:844}});
  let saved=null,revision=0;
  const products=[{id:'p1',name:'Gold ring',sellingPrice:120,stock:3,status:'active'}];
  await page.route('**/api/v1/**',async route=>{
    const req=route.request(),path=new URL(req.url()).pathname;
    if(path.endsWith('/website-intake')){
      if(req.method()==='PUT'){
        const body=req.postDataJSON().data;
        assert.equal(body.revision,revision);
        saved=body.draft;revision++;
        return route.fulfill({json:{draft:saved,revision}});
      }
      return route.fulfill({json:{draft:saved,revision,business:{name:'Test shop',category:'store',currency:'AED'}}});
    }
    if(path.endsWith('/products/p1')&&req.method()==='PUT'){
      Object.assign(products[0],req.postDataJSON().data);
      return route.fulfill({json:{id:'p1',name:products[0].name,data:products[0]}});
    }
    if(path.endsWith('/products'))return route.fulfill({json:products.map(p=>({id:p.id,name:p.name,data:p}))});
    if(path.endsWith('/catalog'))return route.fulfill({json:{businessCategory:'restaurant',currency:'AED',timeZone:'UTC',menu:[{id:'m1',name:'Coffee',price:18}]}});
    return route.fulfill({status:404,json:{message:'Unexpected request'}});
  });
  await page.goto('http://127.0.0.1:'+port+'/tests/fixtures/website-intake.html');
  await page.getByLabel('What does your business do?').fill('A jewelry store selling handmade rings.');
  await page.getByRole('button',{name:'Continue'}).click();
  await page.getByText('Gold ring · AED 120').waitFor();
  await page.getByRole('button',{name:'Edit',exact:true}).click();
  await page.getByLabel('Price (AED)').fill('135');
  await page.getByRole('button',{name:'Save product'}).click();
  await page.getByText('Gold ring · AED 135').waitFor();
  assert.equal(products[0].sellingPrice,135);
  await page.getByRole('button',{name:'Close intake'}).click();
  await page.getByRole('button',{name:'Reopen intake'}).click();
  await page.getByText('Gold ring · AED 135').waitFor();
  await page.getByRole('button',{name:'Continue'}).click();
  await page.getByLabel('Background color (optional)').fill('#123456');
  await page.getByLabel('Heading font (optional)').selectOption('Tahoma');
  await page.getByLabel('Website language').selectOption('ar');
  await page.getByRole('button',{name:'Continue'}).click();
  await page.getByText('Gold ring · AED 135').waitFor();
  assert.equal(await page.getByRole('button',{name:'Generate website'}).isDisabled(),true);
  await page.getByLabel('I have finished entering my information and confirm this brief.').check();
  await page.getByRole('button',{name:'Generate website'}).click();
  const payload=JSON.parse(await page.getByTestId('generated').textContent());
  assert.equal(payload.businessName,'Test shop');
  assert.equal(payload.businessType,'store');
  assert.equal(payload.websiteLanguage,'ar');
  assert.equal(payload.designPreferences.backgroundColor,'#123456');
  assert.equal(payload.designPreferences.headingFont,'Tahoma');
  await page.getByRole('button',{name:'1. Business'}).click();
  await page.getByLabel('Business type').selectOption('restaurant');
  await page.getByRole('button',{name:'Continue'}).click();
  await page.getByRole('button',{name:'Coffee'}).waitFor();
  await page.getByLabel('Opening hours (optional)').waitFor();
  assert.equal(await page.getByLabel('Materials, sizes or care guidance (optional)').count(),0);
  console.log('Guided creation browser checks passed.');
}finally{await browser.close();await server.close();}
