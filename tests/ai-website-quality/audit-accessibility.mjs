import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs';
const sites=JSON.parse(fs.readFileSync(new URL('./pilot-revised.json',import.meta.url)));
const executablePath=process.env.CHROMIUM_PATH || (process.platform==='darwin' ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : undefined);
const browser=await chromium.launch({...(executablePath?{executablePath}:{}),args:['--no-sandbox']});
const results=[];
try{
 let next=0;
 await Promise.all(Array.from({length:3},async()=>{
  while(next<sites.length){
   const site=sites[next++];
   for(const [device,width,height] of [['desktop',1440,900],['tablet',768,1024],['mobile',390,844]]){
    const context=await browser.newContext({viewport:{width,height}});
    const page=await context.newPage();
    try{
     await page.goto((process.env.CYB_QA_URL||'http://127.0.0.1:4179')+'/tests/ai-website-quality/?revised=1&site='+site.id);
     await page.locator('.cyb-hero h1').waitFor();
     const audit=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
     results.push({site:site.id,device,violations:audit.violations.map(v=>({id:v.id,impact:v.impact,description:v.description,targets:v.nodes.map(n=>n.target)}))});
    }finally{await context.close();}
   }
   console.log(site.id+' audited');
  }
 }));
}finally{await browser.close();}
fs.writeFileSync('docs/qa/commercial-revision-20261220/accessibility.json',JSON.stringify(results,null,2)+'\n');

if(results.some(row=>row.violations.some(v=>['critical','serious'].includes(v.impact)))) {
  console.error('Serious or critical accessibility findings remain.');
  process.exitCode=1;
}
