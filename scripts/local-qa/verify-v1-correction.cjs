// Compare actual rendered saved originals and reviewer proposals without AI.
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('@playwright/test');
const {loadSites}=require('./v1-acceptance-sites.cjs');
const {measureMobileStoryCrops}=require('../visual-builder/render-diagnostics.cjs');
const historical=process.argv.includes('--historical');
const out=path.resolve('.local-qa/v1-acceptance-viewer',historical?'comparisons-historical':'comparisons'),origin='http://127.0.0.1:4791';
fs.mkdirSync(out,{recursive:true,mode:0o700});
(async()=>{const sites=await loadSites(),browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'}),results=[];
 try{const context=await browser.newContext({reducedMotion:'reduce',serviceWorkers:'block'});
  await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  const page=await context.newPage();
  for(const [industry,site] of Object.entries(sites)){
   const dir=path.join(out,industry);fs.mkdirSync(dir,{recursive:true,mode:0o700});
   const changes=historical?site.historicalChanges:site.reviewChanges;
   for(const id of new Set(changes.map(c=>c.pageId))){
    const p=site.before.model.pages.find(p=>p.id===id);if(!p)throw Error('Missing page.');
    for(const [device,width,height] of [['desktop',1440,900],['mobile',390,844]]){
     const pair={industry,pageId:id,device,changes:changes.filter(c=>c.pageId===id)};
     for(const [mode,route] of [['before','original'],['reviewed',historical?'candidate':'reviewed']]){
      await page.setViewportSize({width,height});
      const response=await page.goto(origin+'/'+route+'/'+industry+(p.slug?'/'+encodeURIComponent(p.slug):''));
      if(!response.ok())throw Error('Comparison route failed.');
      await page.locator('.cyb-site').waitFor();
      await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(async i=>{i.loading='eager';try{await i.decode();}catch{}}));});
      const crops=await page.evaluate(measureMobileStoryCrops);
      const metrics=await page.evaluate(changes=>({overflow:document.documentElement.scrollWidth>innerWidth+1,
       brokenImages:[...document.querySelectorAll('.cyb-site img')].filter(i=>!i.naturalWidth).length,
       headings:document.querySelectorAll('.cyb-site h1').length,
       links:[...document.querySelectorAll('.cyb-site a[href]')].map(a=>a.getAttribute('href').replace(/^\/(original|reviewed|candidate)\//,'/site/')).sort(),
       sections:changes.map(c=>{const el=document.getElementById(c.sectionId),r=el?.getBoundingClientRect();
        return {id:c.sectionId,present:!!el,height:r?Math.round(r.height):null};})}),pair.changes);
      pair[mode]={...metrics,storyCropRisks:device==='mobile'?crops:[]};
      await page.addStyleTag({content:'#cyb-acceptance-bar{display:none!important}'});
      await page.screenshot({path:path.join(dir,`${id}-${mode}-${device}.png`),fullPage:true,animations:'disabled'});
     }
     pair.linksPreserved=JSON.stringify(pair.before.links)===JSON.stringify(pair.reviewed.links);
     delete pair.before.links;delete pair.reviewed.links;results.push(pair);
     fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(results,null,2),{mode:0o600});
    }
   }
  }
  await context.close();console.log('Compared',results.length,'rendered viewport pairs.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e.message);process.exitCode=1;});
