// Read-only browser evidence for completed isolated staging publications.
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('@playwright/test'),{AxeBuilder}=require('@axe-core/playwright');
const run=process.argv[2],industries=process.argv.slice(3),base='http://127.0.0.1:4175';
if(!/^final-[a-z0-9-]{8,60}$/.test(run||'')||!industries.length)throw Error('Run and industries required.');
const root=path.resolve('.local-qa/live-provider',run);
function save(file,data){fs.writeFileSync(file+'.tmp',JSON.stringify(data,null,2),{mode:0o600});fs.renameSync(file+'.tmp',file);}
// Only retry read-only local page loads. Captured screenshots remain checkpointed.
async function navigate(page,url,selector){
 let throttled=false;
 const observe=response=>{if(response.status()===429)throttled=true;};
 page.on('response',observe);
 try{
 for(let attempt=0;attempt<3;attempt++){
  try{
   // Keep read-only browser traffic below the local API's request rate limit.
   await new Promise(resolve=>setTimeout(resolve,3000));
   const response=await page.goto(url,{waitUntil:'domcontentloaded',timeout:60000});
   if(!response?.ok())throw Error('Page HTTP '+response?.status());
   await page.locator(selector).first().waitFor({timeout:20000});return;
  }catch(error){
   if(attempt===2)throw Error('Local page failed '+new URL(url).pathname+': '+error.message.slice(0,100));
   await new Promise(resolve=>setTimeout(resolve,throttled?65000:2000*(attempt+1)));
   throttled=false;
  }
 }
 }finally{page.off('response',observe);}
}
(async()=>{
 const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
 try{
  for(const industry of industries){
   if(!['technology','fashion','jewelry','restaurant'].includes(industry))throw Error('Invalid industry.');
   const dir=path.join(root,industry),state=JSON.parse(fs.readFileSync(path.join(dir,'state.json')));
   if(!state.complete||!state.slug||!state.slug.startsWith(run))throw Error('Completed isolated publication required.');
   const current=process.env.CYB_QA_CURRENT==='1';
   const replayCheckpoint=path.join(dir,'replay/publish-checkpoint.json');
   const replayPublished=current&&fs.existsSync(replayCheckpoint)&&JSON.parse(fs.readFileSync(replayCheckpoint)).status==='published';
   const model=replayPublished?JSON.parse(fs.readFileSync(path.join(dir,'replay/edited-model.json'))):
     JSON.parse(fs.readFileSync(path.join(dir,'edited.json'))).model;
   const out=path.join(dir,current?'browser-current':'browser');fs.mkdirSync(out,{recursive:true,mode:0o700});
   const manifest=path.join(out,'manifest.json'),prior=fs.existsSync(manifest)?JSON.parse(fs.readFileSync(manifest)):{entries:[]};
   const refreshPage=current&&(process.env.CYB_QA_REFRESH_HOME==='1'?model.pages[0].id:process.env.CYB_QA_REFRESH_PAGE);
   if(refreshPage){
    if(!model.pages.some(p=>p.id===refreshPage))throw Error('Invalid refresh page.');
    const backup=path.join(dir,process.env.CYB_QA_REFRESH_HOME==='1'?'grid-before':'page-before');fs.mkdirSync(backup,{recursive:true,mode:0o700});
    for(const entry of prior.entries.filter(e=>e.key.startsWith(refreshPage+'-'))){
     const original=path.join(backup,entry.screenshot);
     if(!fs.existsSync(original))fs.copyFileSync(path.join(out,entry.screenshot),original);
    }
    prior.entries=prior.entries.filter(e=>!e.key.startsWith(refreshPage+'-'));save(manifest,prior);
   }
   const targets=model.pages.filter(p=>!refreshPage||p.id===refreshPage).map(p=>({id:p.id,url:base+'/store/'+state.slug+(p.slug?'/'+encodeURIComponent(p.slug):'')}));
   const products=new Set();
   for(const target of targets){
    const page=await browser.newPage();
    try{
     await navigate(page,target.url,'.cyb-site');
     for(let n=0;n<10;n++){
      const links=await page.locator('a[href*="/product/"]').evaluateAll(a=>a.map(x=>x.href));
      for(const link of links){const u=new URL(link);if(u.origin===base&&/^\/product\/[a-zA-Z0-9_-]+$/.test(u.pathname))products.add(u.href);}
      const next=page.locator('.cyb-catalog-pagination button').filter({hasText:/^(?:Next|التالي)$/}).first();
      if(!await next.count()||!await next.isEnabled())break;
      await next.click();
     }
    }finally{await page.close();}
   }
   if(!refreshPage)for(const url of products)targets.push({id:'product-'+new URL(url).pathname.split('/').pop(),url});
   for(const target of targets)for(const width of [1440,768,390]){
    const key=target.id+'-'+width;
    if(prior.entries.some(e=>e.key===key))continue;
    const context=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block'});
    try{
     const page=await context.newPage();
     await navigate(page,target.url,target.id.startsWith('product-')?'.product-page':'.cyb-site');
     const dom=await page.evaluate(async()=>{
      const imgs=[...document.images];await Promise.all(imgs.map(async i=>{i.loading='eager';try{await i.decode();}catch{}}));
      return {title:document.title,description:document.querySelector('meta[name="description"]')?.content||null,
       canonical:document.querySelector('link[rel=canonical]')?.href||null,
       h1:[...document.querySelectorAll('h1')].map(h=>h.textContent.trim()),
       brokenImages:imgs.filter(i=>!i.naturalWidth).map(i=>i.alt||'(missing alt)'),
       overflow:document.documentElement.scrollWidth>innerWidth+1};
     });
     const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
     const screenshot=key.replace(/[^a-zA-Z0-9_-]/g,'_')+'.png';
     await page.screenshot({path:path.join(out,screenshot),fullPage:true,timeout:30000});
     prior.entries.push({key,url:target.url,width,screenshot,...dom,passes:axe.passes.length,
      violations:axe.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target)}))});
     save(manifest,prior);
    }finally{await context.close();}
   }
   console.log(industry,'captured',prior.entries.length,'page/viewport combinations;',products.size,'product details');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error('Browser audit stopped:',e.message.slice(0,180));process.exitCode=1;});
