import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const base=process.env.CYB_LOCAL_PREVIEW_URL||'http://127.0.0.1:4181';
if(!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(base))throw Error('Local preview only.');
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
try{
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 await page.goto(base+'/tests/design-qa/flexible-editor.html',{waitUntil:'networkidle'});
 await page.getByRole('button',{name:'Select grid'}).click();
 await page.getByLabel('Desktop tracks').selectOption('1,1,1');
 const tracks=()=>page.locator('.cyb-layout-grid').first().evaluate(el=>getComputedStyle(el).gridTemplateColumns);
 assert.equal((await tracks()).split(' ').length,3);
 await page.getByRole('button',{name:'Select first image'}).click();
 await page.getByLabel('Desktop track span').selectOption('2');
 await page.getByRole('button',{name:'Save test document'}).click();
 await page.getByRole('button',{name:'Select grid'}).click();
 await page.getByLabel('Desktop tracks').selectOption('1');
 await page.getByRole('button',{name:'Reopen test document'}).click();
 assert.equal(await page.getByLabel('Desktop tracks').inputValue(),'1,1,1');
 await page.getByRole('button',{name:'Select first image'}).click();
 assert.equal(await page.getByLabel('Desktop track span').inputValue(),'2');
 console.log('Responsive layout controls, spans and local persistence passed.');
}finally{await browser.close();}
