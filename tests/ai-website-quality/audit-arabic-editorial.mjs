import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-sandbox']});
const results=[];
try {
 for(const [device,width,height] of [['desktop',1440,900],['tablet',768,1024],['mobile',390,844]]) {
  const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'});
  const page=await context.newPage();
  await page.goto('http://127.0.0.1:4179/tests/ai-website-quality/?editorial=1&site=arabic-jewelry');
  await page.locator('.cyb-hero h1').waitFor();
  const direction=await page.locator('.cyb-site').getAttribute('dir');
  const audit=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();
  await page.screenshot({path:'docs/qa/commercial-design-20261220/screenshots/arabic-'+device+'.jpg',fullPage:true,quality:85});
  const toggle=page.locator('.cyb-menu-toggle');
  if(await toggle.isVisible()) await toggle.click();
  await page.locator('.cyb-nav nav a').filter({hasText:'اتصل بنا'}).first().click();
  const labels=await page.locator('form label').allTextContents();
  await page.keyboard.press('Tab');
  const contactAudit=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();
  results.push({device,direction,labels,homeViolations:audit.violations.map(v=>v.id),contactViolations:contactAudit.violations.map(v=>v.id),overflow:await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)});
  await context.close();
 }
} finally {await browser.close();fs.writeFileSync('docs/qa/commercial-design-20261220/arabic-checks.json',JSON.stringify(results,null,2)+'\n');}
