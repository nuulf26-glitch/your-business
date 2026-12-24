// Review published isolated QA pages without generating new AI content.
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('@playwright/test'),{AxeBuilder}=require('@axe-core/playwright');
const root='.local-qa/live-provider/evidence',base='http://127.0.0.1:4175';
(async()=>{
 const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
 try{
  for(const industry of ['fashion','jewelry','restaurant']){
   const dir=path.join(root,industry),state=JSON.parse(fs.readFileSync(path.join(dir,'state.json')));
   if(!/^live-qa-/.test(state.slug))throw Error('Isolated QA only.');
   const model=JSON.parse(fs.readFileSync(path.join(dir,'generation.json'))).model;
   const out=path.join(dir,'latest-review');fs.mkdirSync(out,{recursive:true});
   const context=await browser.newContext(),page=await context.newPage(),results=[];
   try{
    const store=base+'/store/'+state.slug;
    const targets=model.pages.map(p=>({id:p.id,url:store+(p.slug?'/'+encodeURIComponent(p.slug):'')}));
    await page.goto(store);await page.locator('.cyb-site').first().waitFor();
    const products=await page.locator('.cyb-site a[href^="/product/"]').evaluateAll(a=>[...new Set(a.map(x=>x.href))]);
    for(const [i,url] of products.entries())targets.push({id:'product-'+i,url});
    for(const target of targets)for(const width of [1440,390]){
     await page.setViewportSize({width,height:900});
     const response=await page.goto(target.url,{waitUntil:'networkidle'});if(!response?.ok())throw Error('Page unavailable.');
     await page.locator('.cyb-site, .product-page').first().waitFor();
     await page.locator('img').evaluateAll(async imgs=>Promise.all(imgs.map(async img=>{img.loading='eager';try{await img.decode();}catch{}})));
     const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
     const dom=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth+1,
       brokenImages:[...document.images].filter(i=>i.complete&&!i.naturalWidth).length}));
     const screenshot=target.id.replace(/[^a-z0-9_-]/gi,'_')+'-'+width+'.png';
     await page.screenshot({path:path.join(out,screenshot),fullPage:true});
     results.push({page:target.id,width,screenshot,...dom,violations:axe.violations.map(v=>({id:v.id,impact:v.impact}))});
    }
    fs.writeFileSync(path.join(out,'audit.json'),JSON.stringify(results,null,2));
    console.log(industry,results.length,'views',results.filter(r=>r.overflow||r.brokenImages||r.violations.length).length,'flagged');
   }finally{await context.close();}
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e.message);process.exitCode=1;});
