const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('@playwright/test');
const AxeBuilder=require('@axe-core/playwright').default;
const root=path.resolve('artifacts/visual-builder');
async function main(){
 const report=JSON.parse(await fs.readFile(path.join(root,'live-report.json'),'utf8'));
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const results=[];
 try{
  for(const item of report){
   const model=JSON.parse(await fs.readFile(path.join(root,item.site+'-after.json'),'utf8'));
   await fs.writeFile(path.join(root,item.site+'-final.json'),JSON.stringify(model,null,2));
   const checks=[];
   for(const [device,width,height] of [['desktop',1440,900],['tablet',820,1180],['mobile',390,844]]){
    const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'}),page=await context.newPage();
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    try{
     for(const [index,p] of model.pages.entries()){
      const url=new URL('http://127.0.0.1:4192/scripts/visual-builder/preview.html');
      url.search=new URLSearchParams({site:item.site,version:'final',slug:p.slug}).toString();
      await page.goto(url.href,{waitUntil:'networkidle'});await page.locator('.cyb-site').waitFor();
      await page.locator('.cyb-site img').evaluateAll(xs=>Promise.race([
       Promise.all(xs.map(x=>{x.loading='eager';return x.decode();})),
       new Promise((_,reject)=>setTimeout(()=>reject(Error('Image timeout')),20000))]));
      const state=await page.locator('.cyb-site').evaluate(el=>({
       overflow:el.scrollWidth>el.clientWidth+2,brokenImages:[...el.querySelectorAll('img')].filter(x=>!x.naturalWidth).length,
       headings:el.querySelectorAll('main h1').length,rtl:el.getAttribute('dir')==='rtl'}));
      const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
      await page.screenshot({path:path.join(root,item.site+'-final-'+device+'-page'+index+'.png'),fullPage:true});
      checks.push({device,page:index,...state,axe:axe.violations.map(v=>({id:v.id,impact:v.impact,targets:v.nodes.map(n=>n.target)}))});
     }
     if(device==='desktop'&&model.pages.length>1){
      const url=new URL('http://127.0.0.1:4192/scripts/visual-builder/preview.html');
      url.search=new URLSearchParams({site:item.site,version:'final'}).toString();
      await page.goto(url.href);await page.locator('.cyb-site').waitFor();
      await page.locator('.cyb-nav nav a').nth(1).click();
      await page.waitForFunction(()=>new URLSearchParams(location.search).has('slug'));
      checks.push({device,navigationClicked:true});
     }
    }finally{await context.close();}
    if(errors.length)checks.push({device,errors});
   }
   results.push({site:item.site,checks});
   console.log('Reviewed',item.site);
  }
 }finally{await browser.close();await fs.writeFile(path.join(root,'final-browser-review.json'),JSON.stringify(results,null,2));}
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
