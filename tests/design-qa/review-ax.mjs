// Browser accessibility-tree and keyboard review. This is not a screen reader.
import { chromium } from '@playwright/test';
import fs from 'node:fs/promises';
const out=process.env.CYB_AX_OUTPUT||'/private/tmp/cyb-ax.json';
const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true});
const results=[];
try {
  for(let site=1;site<=10;site++){
    const page=await browser.newPage({viewport:{width:390,height:844}});
    await page.goto('http://127.0.0.1:4181/tests/design-qa/paid-preview.html?after=1&site='+site,{waitUntil:'networkidle'});
    const cdp=await page.context().newCDPSession(page);
    const {nodes}=await cdp.send('Accessibility.getFullAXTree');
    const visible=nodes.filter(n=>!n.ignored);
    const role=n=>n.role?.value;
    const name=n=>String(n.name?.value||'');
    await page.keyboard.press('Tab');
    const skip=await page.evaluate(()=>document.activeElement?.classList.contains('cyb-skip-link'));
    await page.keyboard.press('Enter');
    const main=await page.evaluate(()=>document.activeElement?.tagName==='MAIN');
    const toggle=page.locator('.cyb-menu-toggle');
    await toggle.focus(); await page.keyboard.press('Enter'); await page.keyboard.press('Tab'); await page.keyboard.press('Escape');
    const menu=await toggle.getAttribute('aria-expanded')==='false' && await toggle.evaluate(e=>e===document.activeElement);
    const direction=await page.locator('.cyb-site').getAttribute('dir');
    results.push({site,direction,skip,main,menu,landmarks:visible.filter(n=>['main','navigation','banner','contentinfo'].includes(role(n))).map(n=>({role:role(n),name:name(n)})),
      headings:visible.filter(n=>role(n)==='heading').map(n=>({name:name(n),level:n.properties?.find(p=>p.name==='level')?.value?.value})),
      unnamedLinks:visible.filter(n=>role(n)==='link'&&!name(n)).length,
      unnamedImages:visible.filter(n=>role(n)==='image'&&!name(n)).length});
    await page.close();
  }
} finally {await browser.close();}
await fs.writeFile(out,JSON.stringify(results,null,2)+'\n');
if(results.some(r=>!r.skip||!r.main||!r.menu||r.unnamedLinks||r.unnamedImages)) process.exitCode=1;
console.log(JSON.stringify({sites:results.length,failures:results.filter(r=>!r.skip||!r.main||!r.menu||r.unnamedLinks||r.unnamedImages).length}));
