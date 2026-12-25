import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'});
await server.listen();
const origin='http://127.0.0.1:'+server.httpServer.address().port;
const browser=await chromium.launch({channel:'chrome',headless:true});
try {
  for(const scenario of [
    {background:'#ffffff',ink:'#111111',expected:'rgb(255, 255, 255)',expectedInk:'rgb(17, 17, 17)'},
    {background:'#123456',ink:'#ffffff',expected:'rgb(18, 52, 86)',expectedInk:'rgb(255, 255, 255)',language:'ar'},
    {background:'#ffffff',ink:'#111111',expected:'rgb(68, 85, 102)',expectedInk:'rgb(255, 255, 255)',section:true}
  ]) {
    const context=await browser.newContext({viewport:{width:1440,height:900}});
    const page=await context.newPage();
    const model={brandName:'Sample',language:scenario.language||'en',typographySystem:'v1',
      designSystem:'editorial-v1',designProfile:'interface',backgroundColor:scenario.background,
      textColor:scenario.ink,headingFont:'Inter',bodyFont:'Inter',pages:[{id:'home',slug:'',title:'Home',
        sections:[{id:'hero',type:'hero',title:'Sample heading',body:'Sample body',
          style:scenario.section?{backgroundColor:'#445566',color:'#ffffff'}:{color:scenario.ink}}]}]};
    await page.addInitScript(model=>{window.__CYB_VISUAL_INPUT__={model,device:'auto'};},model);
    await page.goto(origin+'/visual-render.html');
    await page.locator('.cyb-type-hero').waitFor();
    const colors=await page.locator('.cyb-type-hero').evaluate(el=>({
      background:getComputedStyle(el).backgroundColor,
      ink:getComputedStyle(el.querySelector('.cyb-hero-copy')).color
    }));
    assert.equal(colors.background,scenario.expected);
    assert.equal(colors.ink,scenario.expectedInk);
    if(scenario.language==='ar')assert.equal(await page.locator('.cyb-site').getAttribute('dir'),'rtl');
    await context.close();
  }
  console.log('Generated site palette and Arabic direction checks passed.');
} finally {await browser.close();await server.close();}
