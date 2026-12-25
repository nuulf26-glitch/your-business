// Checkpoint complete-page screenshots of the local V1 acceptance viewer.
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('@playwright/test');
const {loadSites}=require('./v1-acceptance-sites.cjs');
const out=path.resolve('.local-qa/v1-acceptance-viewer/screenshots'),origin='http://127.0.0.1:4791';
fs.mkdirSync(out,{recursive:true,mode:0o700});
(async()=>{const sites=await loadSites(),browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
 const manifest=path.join(out,'manifest.json');let entries=fs.existsSync(manifest)&&!process.argv.includes('--refresh')?JSON.parse(fs.readFileSync(manifest,'utf8')):[];
 try{const context=await browser.newContext({reducedMotion:'reduce',serviceWorkers:'block'});
  await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  for(const [industry,site] of Object.entries(sites)){
   const dir=path.join(out,industry);fs.mkdirSync(dir,{recursive:true,mode:0o700});
   for(const p of site.after.model.pages)for(const [device,width,height] of [['desktop',1440,900],['mobile',390,844]]){
    const file=p.id+'-'+device+'.png';
    if(entries.some(e=>e.industry===industry&&e.file===file)&&fs.existsSync(path.join(dir,file)))continue;
    errors.length=0;await page.setViewportSize({width,height});
    const route='/site/'+industry+(p.slug?'/'+encodeURIComponent(p.slug):'');
    const response=await page.goto(origin+route,{waitUntil:'load',timeout:30000});
    if(!response.ok())throw Error('Viewer route failed.');
    await page.locator('.cyb-site').waitFor({timeout:20000});
    await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(async i=>{i.loading='eager';try{await i.decode();}catch{}}));});
    const checks=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth+1,
     broken:[...document.images].filter(i=>!i.naturalWidth).length,h1:document.querySelectorAll('h1').length}));
    await page.addStyleTag({content:'#cyb-acceptance-bar{display:none!important}'});
    await page.screenshot({path:path.join(dir,file),fullPage:true,animations:'disabled',timeout:30000});
    entries.push({industry,pageId:p.id,title:p.title,slug:p.slug,device,width,file,checks,errors:[...errors]});
    fs.writeFileSync(manifest+'.tmp',JSON.stringify(entries,null,2),{mode:0o600});fs.renameSync(manifest+'.tmp',manifest);
   }
  }
  await context.close();console.log('Captured',entries.length,'views;',entries.filter(e=>e.checks.overflow||e.checks.broken||e.errors.length).length,'flagged.');
 }finally{await browser.close();}
})().catch(e=>{console.error('Capture stopped:',e.message);process.exitCode=1;});
