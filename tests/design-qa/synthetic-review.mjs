import {chromium} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const base=process.env.CYB_LOCAL_PREVIEW_URL||'http://127.0.0.1:4181';
const local=/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(base);
const hosted=base==='https://cyb-commercial-qa-pr124-u2j5.onrender.com';
if(!local&&!hosted) throw Error('Isolated QA preview only');
const out=process.env.CYB_QA_OUTPUT||'artifacts/synthetic-design';
await fs.mkdir(out,{recursive:true});
const sites=JSON.parse(await fs.readFile('tests/design-qa/synthetic.generated.json','utf8'));
const indices=(process.env.CYB_QA_IDS||sites.map(s=>s.index).join(',')).split(',').map(Number);
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
try {
  for(const index of indices) for(const [device,width,height] of [['desktop',1440,900],['tablet',820,1180],['mobile',390,844]]) {
    const site=sites[index], context=await browser.newContext({viewport:{width,height}});
    const page=await context.newPage(), errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(base+(local?'/tests/design-qa/':'/qa-design/')+'synthetic-preview.html?site='+index,{waitUntil:'networkidle'});
    await page.locator('.cyb-hero').waitFor();
    await page.locator('img').evaluateAll(images=>Promise.all(images.map(async img=>{img.loading='eager';try{await img.decode();}catch{}})));
    const state=await page.locator('.cyb-site').evaluate(el=>({
      dir:el.dir,lang:el.lang,profile:el.dataset.designProfile,
      composition:el.querySelector('.cyb-hero')?.dataset.composition,
      overflow:el.scrollWidth>el.clientWidth+2,
      broken:[...el.querySelectorAll('img')].filter(i=>!i.naturalWidth).map(i=>i.getAttribute('src')),
      headings:el.querySelectorAll('main h1').length
    }));
    const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
    const stem=index+'-'+device;
    await page.screenshot({path:out+'/'+stem+'.jpg',type:'jpeg',quality:78,timeout:60000});
    const toggle=page.locator('.cyb-menu-toggle');
    if(await toggle.isVisible()) await toggle.click();
    const nav=page.locator('.cyb-nav nav');
    const labels=await nav.locator('a').allTextContents();
    const journey=nav.getByRole('link',{name:site.model.language==='ar'?'الخطوات':'How it works',exact:true});
    await journey.click();
    await page.locator('main').waitFor();
    await page.waitForFunction(()=>document.activeElement===document.querySelector('.cyb-site main'));
    const journeyHeading=await page.locator('main h1').textContent();
    const focused=await page.locator('main').evaluate(el=>el===document.activeElement);
    if(device==='desktop') await page.screenshot({path:out+'/'+stem+'-journey.jpg',type:'jpeg',quality:78,timeout:60000});
    const result={index,name:site.name,device,...state,labels,journeyHeading,focused,errors,
      violations:axe.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.length}))};
    await fs.writeFile(out+'/'+stem+'.json',JSON.stringify(result,null,2)+'\n');
    await context.close();
    assert.equal(state.overflow,false,stem+' overflow');
    assert.equal(state.broken.length,0,stem+' broken images');
    assert.equal(state.headings,1,stem+' heading');
    assert.equal(errors.length,0,stem+' errors');
    assert.equal(axe.violations.length,0,stem+' axe violations');
    assert.equal(focused,true,stem+' focus after navigation');
    if(site.model.language==='ar') assert.equal(state.dir,'rtl');
    console.log(stem+' passed');
  }
} finally {await browser.close();}
