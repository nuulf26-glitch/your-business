// Synthetic renderer evidence. Requires the local Vite preview on CYB_QA_URL.
const { chromium } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');
const root = __dirname;
process.env.TS_NODE_PROJECT = path.resolve(root, '../../backend/tsconfig.json');
require('../../backend/node_modules/ts-node/register');
const { buildAiWebsite } = require('../../backend/src/ai-website-builder');
const fixtures = JSON.parse(fs.readFileSync(path.join(root, 'fixtures.generated.json')));
const ar = buildAiWebsite({
  industry:'jewelry', features:{commerce:true}, palette:{primaryColor:'#76552d',backgroundColor:'#faf4e7',textColor:'#222222'},
  design:{heroVariant:'framed',sectionVariant:'offset',density:'compact',artDirection:'illustration'},
  pages:{
    home:{heading:'مجوهرات بتصاميم مميزة',intro:'تصفح مجموعة المجوهرات واستفسر عن التصاميم التي تناسبك.'},
    about:{heading:'عن دار المجوهرات',intro:'تعرف على نهجنا في عرض المجوهرات.'},
    offering:{heading:'مجموعة المجوهرات',intro:'تصفح القطع المتاحة في المتجر.'},
    contact:{heading:'اتصل بنا',intro:'أرسل استفسارك عن المجموعة.'}
  }
}, 'دار المجوهرات', 'متجر مجوهرات باللغة العربية');
fixtures.push({id:'jewelry-ar',model:ar.model});
fs.writeFileSync(path.join(root,'fixtures.generated.json'),JSON.stringify(fixtures));
const selected = fixtures.filter(site => site.id.endsWith('-1')).concat(fixtures.at(-1));
const out = path.resolve(root, '../../docs/qa/commercial-20261220/screenshots');
fs.mkdirSync(out,{recursive:true});
(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  const results = [];
  try {
    for (const site of selected) for (const [device,width,height] of [['desktop',1440,900],['tablet',768,1024],['mobile',390,844]]) {
      const page = await browser.newPage({viewport:{width,height}});
      const errors=[]; page.on('pageerror',e=>errors.push(e.message));
      await page.goto((process.env.CYB_QA_URL || 'http://127.0.0.1:4179')+'/tests/ai-website-quality/?site='+site.id);
      await page.locator('.cyb-hero h1').waitFor();
      const file=site.id+'-'+device+'.png';
      await page.screenshot({path:path.join(out,file),fullPage:true,animations:'disabled'});
      const checks=[];
      for (let index=0;index<site.model.pages.length;index++) {
        if(index) {
          const toggle=page.locator('.cyb-menu-toggle');
          if(await toggle.isVisible() && await toggle.getAttribute('aria-expanded')!=='true') await toggle.click();
          await page.locator('.cyb-nav nav a').nth(index).click();
        }
        await page.getByRole('heading',{level:1}).waitFor();
        const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
        const images=await page.locator('main img').evaluateAll(async imgs=>{
          await Promise.all(imgs.map(i=>i.decode()));
          return imgs.every(i=>!!i.alt && i.naturalWidth>0);
        });
        const direction=await page.locator('.cyb-site').getAttribute('dir');
        checks.push({page:site.model.pages[index].slug||'home',overflow,images,direction});
      }
      results.push({site:site.id,device,screenshot:file,checks,errors});
      await page.close();
    }
  } finally { await browser.close(); }
  fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(results,null,2));
  const failures=results.filter(r=>r.errors.length||r.checks.some(c=>c.overflow||!c.images||(r.site==='jewelry-ar'&&c.direction!=='rtl')));
  console.log(JSON.stringify({sites:selected.length,viewports:results.length,checkedPages:results.reduce((n,r)=>n+r.checks.length,0),failures:failures.length}));
  if(failures.length) process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
