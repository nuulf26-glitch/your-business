const fs=require('node:fs/promises'),path=require('node:path');
const {createServer}=require('vite');
const {chromium}=require('@playwright/test');
const Axe=require('@axe-core/playwright').default;
const {imageMiddleware}=require('./images.cjs');
const root=path.resolve('artifacts/visual-builder');
async function main(){
 const server=await createServer({configFile:'vite.config.js',plugins:[{name:'review-assets',configureServer(s){s.middlewares.use(imageMiddleware(path.join(root,'assets')));}}],server:{host:'127.0.0.1',port:4192,strictPort:true},logLevel:'error'});
 await server.listen();
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const results=[];
 try{
  for(const id of ['jewelry','fashion','restaurant','technology']){
   const site='live-'+id,version=['jewelry','fashion'].includes(id)?'curated':'cycle3-corrected';
   const model=JSON.parse(await fs.readFile(path.join(root,site+'-'+version+'.json'),'utf8'));
   const checks=[];
   for(const [device,width,height] of [['desktop',1440,900],['tablet',820,1180],['mobile',390,844]]){
    const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'});
    const page=await context.newPage();
    try{
     for(const [i,p] of model.pages.entries()){
      const url='http://127.0.0.1:4192/scripts/visual-builder/preview.html?'+new URLSearchParams({site,version,slug:p.slug});
      await page.goto(url,{waitUntil:'domcontentloaded'});await page.locator('.cyb-site').waitFor();
      await page.locator('.cyb-site img').evaluateAll(xs=>Promise.all(xs.map(x=>{x.loading='eager';return x.decode();})));
      const state=await page.locator('.cyb-site').evaluate(el=>({overflow:el.scrollWidth>el.clientWidth+2,broken:[...el.querySelectorAll('img')].filter(i=>!i.naturalWidth).length,rtl:el.dir==='rtl'}));
      const axe=await new Axe({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
      await page.screenshot({path:path.join(root,site+'-accepted-'+device+'-page'+i+'.png'),fullPage:true});
      if(device==='desktop'&&i===0)await page.screenshot({path:path.join(root,site+'-accepted-viewport.jpg'),type:'jpeg',quality:80});
      checks.push({device,page:i,...state,axe:axe.violations.map(v=>v.id)});
     }
    }finally{await context.close();}
   }
   results.push({site,version,checks});
  }
 }finally{await browser.close();await server.close();await fs.writeFile(path.join(root,'evidence-review.json'),JSON.stringify(results,null,2));}
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
