import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
try {
  const page=await browser.newPage({viewport:{width:390,height:844}});
  await page.addInitScript(()=>localStorage.setItem('businessCart',JSON.stringify([{
    productId:'demo-product',name:'منتج تجريبي',price:10,quantity:1,storeUrl:'demo',
    storeLanguage:'ar',currency:'AED'
  }])));
  await page.route('**/api/v1/**',route=>route.fulfill({json:{settings:{}}}));
  await page.goto('http://127.0.0.1:4181/cart');
  await page.getByRole('heading',{name:'سلة التسوق'}).waitFor();
  assert.equal(await page.locator('.cart-page').getAttribute('dir'),'rtl');
  await page.getByRole('button',{name:'المتابعة إلى الدفع'}).click();
  await page.getByRole('heading',{name:'تفاصيل التوصيل'}).waitFor();
  assert.equal(await page.locator('.checkout-page').getAttribute('dir'),'rtl');
  await fs.mkdir('artifacts/launch-sprint-locale',{recursive:true});
  await page.screenshot({path:'artifacts/launch-sprint-locale/checkout-ar-mobile.jpg',type:'jpeg'});
  console.log('Arabic cart and checkout RTL passed.');
} finally { await browser.close(); }
