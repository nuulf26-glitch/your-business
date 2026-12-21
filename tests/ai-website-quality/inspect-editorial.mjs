import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs';
const sites = JSON.parse(fs.readFileSync('tests/ai-website-quality/pilot-editorial.json'));
const out = 'docs/qa/commercial-design-20261220';
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-sandbox']});
const results=[];
try {
 for (const site of sites.filter(s=>s.model.designSystem==='editorial-v1')) {
  for (const [device,width,height] of [['desktop',1440,900],['tablet',768,1024],['mobile',390,844]]) {
   const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'});
   const page=await context.newPage(), errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://127.0.0.1:4179/tests/ai-website-quality/?editorial=1&site='+site.id);
   await page.locator('.cyb-hero h1').waitFor();
   await page.locator('main img').evaluateAll(images=>Promise.all(images.map(i=>i.decode())));
   const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
   const file=site.id+'-'+device+'-home.jpg';
   await page.screenshot({path:out+'/screenshots/'+file,fullPage:true,quality:85,animations:'disabled'});
   const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
   await page.keyboard.press('Tab');
   const skip=await page.evaluate(()=>({text:document.activeElement?.textContent,visible:getComputedStyle(document.activeElement).clipPath==='none'}));
   await page.keyboard.press('Enter');
   const mainFocused=await page.evaluate(()=>document.activeElement?.tagName==='MAIN');
   let menu=null;
   const toggle=page.locator('.cyb-menu-toggle');
   if(await toggle.isVisible()){
    await toggle.focus(); await page.keyboard.press('Enter');
    const expanded=await toggle.getAttribute('aria-expanded');
    await page.keyboard.press('Tab'); await page.keyboard.press('Escape');
    menu={expanded,closed:await toggle.getAttribute('aria-expanded'),focusReturned:await toggle.evaluate(e=>e===document.activeElement)};
   }
   const pages=[];
   if(device==='desktop'){
    for(const slug of ['about','contact']){
     const link=page.locator('.cyb-nav nav a').filter({hasText:slug==='about'?'About':'Contact'}).first();
     await link.click();
     await page.locator('main').waitFor();
     await page.locator('main img').evaluateAll(images=>Promise.all(images.map(i=>i.decode())));
     const audit=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
     pages.push({slug,violations:audit.violations.map(v=>({id:v.id,impact:v.impact}))});
     await page.screenshot({path:out+'/screenshots/'+site.id+'-desktop-'+slug+'.jpg',fullPage:true,quality:80,animations:'disabled'});
    }
   }
   results.push({site:site.id,device,file,overflow,skip,mainFocused,menu,errors,violations:axe.violations.map(v=>({id:v.id,impact:v.impact,targets:v.nodes.map(n=>n.target)})),pages});
   await context.close();
  }
  console.log(site.id+' checked');
 }
} finally {await browser.close();fs.writeFileSync(out+'/checks.json',JSON.stringify(results,null,2)+'\n');}
