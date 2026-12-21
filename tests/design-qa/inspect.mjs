import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs/promises';
import path from 'node:path';
import briefs from './briefs.cjs';

const base = new URL(process.env.CYB_DESIGN_QA_URL || 'http://127.0.0.1:4180/qa-design/');
if (!['127.0.0.1','cyb-commercial-qa-pr124-u2j5.onrender.com'].includes(base.hostname))
  throw new Error('Only the isolated design QA service or localhost is permitted.');
const out = path.resolve(process.env.CYB_DESIGN_QA_OUTPUT || '/private/tmp/cyb-design-qa');
await fs.mkdir(path.join(out,'screenshots'),{recursive:true});
const browser = await chromium.launch({
  ...(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : {}),
  headless:true
});
const checkpoint = path.join(out,'browser-results.json');
const results = process.env.CYB_DESIGN_QA_RESUME==='true'
  ? await fs.readFile(checkpoint,'utf8').then(JSON.parse).catch(()=>[]) : [];
async function capture(page, filename) {
  for (let attempt=0;attempt<2;attempt++) {
    try { await page.screenshot({path:filename,fullPage:true,quality:82,timeout:60000,animations:'disabled'}); return; }
    catch(error) { if(attempt===1) throw error; await page.evaluate(()=>window.scrollTo(0,0)); }
  }
}
const replay = process.env.CYB_DESIGN_QA_REPLAY === 'true';
const paid = process.env.CYB_DESIGN_QA_PAID === 'true';
if ((replay || paid) && base.hostname !== '127.0.0.1') throw new Error('Pilot replay is local only.');
const allCases = paid ? Array.from({length:10},(_,i)=>[String(i+1)]) : replay ? ['fashion-1','fashion-2','jewelry-3','jewelry-4','beauty-5','beauty-6',
  'restaurant-7','restaurant-8','technology-15','technology-16'].map(id=>[id]) : briefs;
const selected = process.env.CYB_DESIGN_QA_IDS?.split(',');
const cases = selected ? allCases.filter(([id])=>selected.includes(id)) : allCases;
try {
  for (const [id] of cases) {
    for (const [device,width,height] of [['desktop',1440,900],['tablet',768,1024],['mobile',390,844]]) {
      if(process.env.CYB_DESIGN_QA_RESUME==='true' && results.some(r=>r.id===id&&r.device===device)) continue;
      const context = await browser.newContext({viewport:{width,height}, reducedMotion:'reduce'});
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror',error=>errors.push(error.message));
      const url = new URL(base); url.searchParams.set('site',id);
      if(process.env.CYB_DESIGN_QA_AFTER==='true') url.searchParams.set('after','1');
      const response = await page.goto(url.href,{waitUntil:'networkidle'});
      if (!response?.ok()) throw new Error('Preview unavailable: '+response?.status());
      await page.locator('img').evaluateAll(images=>Promise.all(images.map(async image=>{
        image.loading='eager'; try { await image.decode(); } catch { /* reported below */ }
      })));
      await page.evaluate(()=>document.fonts.ready);
      const state = await page.evaluate(()=>({
        overflow:document.documentElement.scrollWidth>innerWidth,
        headings:document.querySelectorAll('main h1').length,
        brokenImages:[...document.images].filter(image=>!image.complete||!image.naturalWidth).map(image=>image.alt),
        composition:document.querySelector('.cyb-hero')?.getAttribute('data-composition'),
        direction:document.querySelector('.cyb-site')?.getAttribute('dir')
      }));
      await capture(page,path.join(out,'screenshots',id+'-'+device+'.jpg'));
      const axe = await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
      await page.keyboard.press('Tab');
      const skipFocused = await page.evaluate(()=>document.activeElement?.textContent?.trim());
      const action = page.locator('.cyb-hero .cyb-action').first();
      await action.click();
      const changedPage = !(await page.locator('.cyb-hero').count());
      if (paid && device==='desktop') {
        url.searchParams.set('edited','1');
        await page.goto(url.href,{waitUntil:'networkidle'});
        await page.locator('img').evaluateAll(images=>Promise.all(images.map(async image=>{
          image.loading='eager'; try { await image.decode(); } catch { /* reported by main audit */ }
        })));
        await capture(page,path.join(out,'screenshots',id+'-edited-desktop.jpg'));
      }
      results.push({id,device,...state,skipFocused,changedPage,errors,
        violations:axe.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.length}))});
      await fs.writeFile(checkpoint,JSON.stringify(results,null,2)+'\n');
      await context.close();
    }
  }
} finally { await browser.close(); }
await fs.writeFile(path.join(out,'browser-results.json'),JSON.stringify(results,null,2)+'\n');
const failures=results.filter(r=>r.overflow||r.brokenImages.length||r.errors.length||r.headings!==1||!r.changedPage||r.violations.length).length;
console.log(JSON.stringify({checks:results.length,failures}));
if(failures) process.exitCode=1;
