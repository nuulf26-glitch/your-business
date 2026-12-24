// Read-only screenshots and automated accessibility evidence from actual staging publications.
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('@playwright/test'),{AxeBuilder}=require('@axe-core/playwright');
const run=process.argv[2],industries=process.argv.slice(3),base='http://127.0.0.1:4177';
if(!['final-20261224-e','final-20261224-f','final-20261224-g'].includes(run)||!industries.length||industries.some(i=>!['fashion','jewelry','restaurant','technology'].includes(i)))throw Error('Isolated run and industries required.');
const root=path.resolve('.local-qa/live-provider',run);
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
function save(f,v){fs.writeFileSync(f+'.tmp',JSON.stringify(v,null,2),{mode:0o600});fs.renameSync(f+'.tmp',f);}
async function load(page,url,selector){
 const response=await page.goto(url,{waitUntil:'domcontentloaded',timeout:60000});
 if(!response?.ok())throw Error('Local page HTTP '+response?.status());
 await page.locator(selector).first().waitFor({timeout:30000});
}
async function route(page,url){
 await page.evaluate(url=>{history.pushState({ ...history.state },'',url);window.dispatchEvent(new PopStateEvent('popstate',{state:history.state}));},url);
 await page.waitForTimeout(180);
 await page.locator('.cyb-site').first().waitFor({timeout:15000});
}
(async()=>{
 const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
 try{for(const industry of industries){
  const dir=path.join(root,industry),state=read(path.join(dir,'state.json'));
  if(!state.complete)throw Error('Completed publication required.');
  const recheckFile=path.join(dir,'recheck-state.json');
  const rechecked=fs.existsSync(recheckFile)&&read(recheckFile).published;
  const model=rechecked?read(path.join(dir,'recheck.json')).model:read(path.join(dir,'edited.json')).model;
  const out=path.join(dir,'browser-current');fs.mkdirSync(out,{recursive:true,mode:0o700});
  const manifest=path.join(out,'manifest.json'),prior=fs.existsSync(manifest)?read(manifest):{entries:[]};
  const targets=model.pages.map(p=>({id:p.id,url:base+'/store/'+state.slug+(p.slug?'/'+encodeURIComponent(p.slug):'')}));
  const products=new Set();
  for(const width of [1440,768,390]){
   const context=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block',reducedMotion:'reduce'});
   try{
    const page=await context.newPage();await load(page,targets[0].url,'.cyb-site');
    async function capture(target,isProduct){
     const key=target.id+'-'+width;
     const existing=prior.entries.find(e=>e.key===key);
     // Refresh product evidence captured before product metadata was added.
     if(existing&&!(isProduct&&(!existing.description||!existing.canonical)))return;
     if(existing)prior.entries=prior.entries.filter(e=>e.key!==key);
     const dom=await page.evaluate(async()=>{
      await document.fonts.ready;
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
      violations:axe.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target)}))});save(manifest,prior);
    }
    for(const target of targets){
     await route(page,target.url);
     for(let n=0;n<10;n++){
      for(const link of await page.locator('a[href*="/product/"]').evaluateAll(a=>a.map(x=>x.href))){
       const u=new URL(link);if(u.origin===base&&/^\/product\/[a-zA-Z0-9_-]+$/.test(u.pathname))products.add(u.href);
      }
      if(width===1440)await capture(target,false);
      else if(n===0)await capture(target,false);
      const next=page.locator('.cyb-catalog-pagination button').filter({hasText:/^(?:Next|التالي)$/}).first();
      if(!await next.count()||!await next.isEnabled())break;
      await next.click();
     }
    }
    for(const url of products){
     await load(page,url,'.product-page');
     await capture({id:'product-'+new URL(url).pathname.split('/').pop(),url},true);
    }
   }finally{await context.close();}
  }
  console.log(industry,'captured',prior.entries.length,'page/viewport combinations;',products.size,'product details');
 }}finally{await browser.close();}
})().catch(e=>{console.error('Browser audit stopped:',e.message.slice(0,180));process.exitCode=1;});
