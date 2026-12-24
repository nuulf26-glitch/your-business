// Non-billable browser review of the isolated, published QA websites.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('@playwright/test'),{AxeBuilder}=require('@axe-core/playwright');
const root=path.resolve('.local-qa/live-provider'),owners=JSON.parse(fs.readFileSync(path.join(root,'owners.json'),'utf8'));
const base='http://127.0.0.1:4175';
const {criteria}=require('../visual-builder/scorecard.cjs');
function save(file,value){fs.writeFileSync(file,JSON.stringify(value,null,2),{mode:0o600});}
(async()=>{
 const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
 try{
  for(const industry of process.argv.slice(2)){
   if(!owners[industry])throw Error('Invalid industry.');
   const out=path.join(root,'evidence',industry),state=JSON.parse(fs.readFileSync(path.join(out,'state.json'),'utf8'));
   if((!state.complete&&!state.manualSaved)||!/^live-qa-/.test(state.slug))throw Error('Completed isolated publication required.');
   const context=await browser.newContext(),page=await context.newPage();
   try{
    const login=await context.request.post(base+'/api/v1/auth/login',{data:owners[industry]});
    assert(login.ok(),'Login failed');
    const draftResponse=await context.request.get(base+'/api/v1/websites/draft');assert(draftResponse.ok());
    const draft=await draftResponse.json(),model=draft.draft;
    const checks={};
    await page.goto(base+'/editor');await page.getByLabel('Business name').waitFor();
    const name=await page.getByLabel('Business name').inputValue();
    await page.getByLabel('Business name').fill(name+' QA');
    await page.getByRole('button',{name:'Undo',exact:true}).click();
    assert.equal(await page.getByLabel('Business name').inputValue(),name);
    await page.getByRole('button',{name:'Redo',exact:true}).click();
    assert.equal(await page.getByLabel('Business name').inputValue(),name+' QA');
    await page.getByRole('button',{name:'Undo',exact:true}).click();
    assert.equal(await page.getByLabel('Business name').inputValue(),name);
    checks.undoRedo=true;
    await page.getByRole('button',{name:'Preview Website'}).click();
    await page.getByRole('button',{name:'Back to editor'}).click();checks.preview=true;
    await page.getByRole('button',{name:'Save Draft'}).click();
    await page.getByLabel('Draft save status').filter({hasText:'Saved'}).waitFor({timeout:30000});checks.save=true;
    await page.reload();await page.getByLabel('Business name').waitFor();
    assert.equal(await page.getByLabel('Business name').inputValue(),name);checks.reopen=true;
    await page.getByRole('button',{name:'Publish',exact:true}).click();
    await page.getByLabel('Draft save status').filter({hasText:'Published'}).waitFor({timeout:30000});checks.republish=true;
    const urls=model.pages.map(p=>({id:p.id,url:base+'/store/'+state.slug+(p.slug?'/'+encodeURIComponent(p.slug):'')}));
    await page.goto(base+'/store/'+state.slug);
    await page.locator('.cyb-site').first().waitFor();
    const productLinks=await page.locator('.cyb-site a[href^="/product/"]').evaluateAll(a=>[...new Set(a.map(x=>x.href))]);
    for(const url of productLinks)urls.push({id:'product-'+new URL(url).pathname.split('/').pop(),url});
    const pages=[];
    for(const target of urls){
     for(const width of [1440,390]){
      await page.setViewportSize({width,height:900});
      const response=await page.goto(target.url,{waitUntil:'networkidle',timeout:45000});
      assert(response?.ok(),'Page response failed');
      const rootSelector=target.id.startsWith('product-')?'main, .product-page':' .cyb-site';
      await page.locator(rootSelector).first().waitFor({timeout:20000});
      const dom=await page.evaluate(()=>{
       const images=[...document.images];return {title:document.title,description:document.querySelector('meta[name="description"]')?.content||null,
        h1:[...document.querySelectorAll('h1')].map(x=>x.textContent.trim()),
        brokenImages:images.filter(i=>i.complete&&i.naturalWidth===0).map(i=>i.getAttribute('alt')||'(no alt)'),
        horizontalOverflow:document.documentElement.scrollWidth>innerWidth+1,
        links:[...document.querySelectorAll('a[href]')].map(a=>a.getAttribute('href')).filter(Boolean)};
      });
      const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
      const shot=target.id.replace(/[^a-zA-Z0-9_-]/g,'_')+'-audit-'+width+'.png';
      await page.screenshot({path:path.join(out,shot),fullPage:true,timeout:30000});
      pages.push({id:target.id,url:target.url,width,screenshot:shot,...dom,
       violations:axe.violations.map(v=>({id:v.id,impact:v.impact,description:v.description,
        nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))})),passes:axe.passes.length});
      save(path.join(out,'browser-audit.json'),{checks,pages,humanAccessibilityReviewed:false});
     }
    }
    const review=state.visualReview?.criteria||[];
    save(path.join(out,'acceptance-evidence.json'),{reviewer:'Automated multimodal review; human review pending',
     criteria:criteria.map(name=>({name,score:review.find(c=>c.name.toLowerCase()===name.toLowerCase())?.score??null,
      evidence:review.find(c=>c.name.toLowerCase()===name.toLowerCase())?.evidence||'Not established by the visual review.'})),
     checks,automatedBrowserAudit:'browser-audit.json',humanAccessibilityReviewed:false,
     criticalFailures:pages.filter(p=>p.violations.some(v=>v.impact==='critical')||p.brokenImages.length||p.horizontalOverflow).map(p=>p.id+' '+p.width),
     accepted:false});
    console.log(industry,'audited',pages.length,'viewport/page combinations');
   }finally{await context.close();}
  }
 }finally{await browser.close();}
})().catch(e=>{console.error('Browser audit failed:',e.message.slice(0,200));process.exitCode=1;});
