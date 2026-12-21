import { chromium } from '@playwright/test';
import fs from 'node:fs/promises';
const base = new URL(process.env.CYB_DESIGN_QA_URL || 'http://127.0.0.1:4180/qa-design/');
if (!['127.0.0.1','cyb-commercial-qa-pr124-u2j5.onrender.com'].includes(base.hostname)) throw new Error('Unapproved QA host');
const browser = await chromium.launch({...(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : {}),headless:true});
const results = [];
try {
  for (const id of ['jewelry-commission','jewelry-arabic']) {
    const page = await browser.newPage({viewport:{width:390,height:844}});
    const url = new URL(base); url.searchParams.set('site',id);
    await page.goto(url.href,{waitUntil:'networkidle'});
    await page.keyboard.press('Tab');
    const skip = await page.evaluate(()=>document.activeElement?.classList.contains('cyb-skip-link'));
    await page.keyboard.press('Enter');
    const mainFocus = await page.evaluate(()=>document.activeElement?.tagName==='MAIN');
    const toggle = page.locator('.cyb-menu-toggle');
    await toggle.focus(); await page.keyboard.press('Enter');
    const opened = await toggle.getAttribute('aria-expanded') === 'true';
    await page.keyboard.press('Tab'); await page.keyboard.press('Escape');
    const closed = await toggle.getAttribute('aria-expanded') === 'false';
    const focusReturned = await toggle.evaluate(el=>document.activeElement===el);
    await page.keyboard.press('Enter');
    const contact = page.locator('.cyb-nav nav a').last();
    await contact.focus(); await page.keyboard.press('Enter');
    const formLabels = await page.locator('.cyb-form label').count();
    const focusOnPage = await page.evaluate(()=>document.activeElement?.tagName==='MAIN');
    const direction = await page.locator('.cyb-site').getAttribute('dir');
    results.push({id,skip,mainFocus,opened,closed,focusReturned,formLabels,focusOnPage,direction});
    await page.close();
  }
} finally { await browser.close(); }
const out = process.env.CYB_DESIGN_QA_OUTPUT || '/private/tmp/cyb-design-qa';
await fs.mkdir(out,{recursive:true});
await fs.writeFile(out+'/keyboard-results.json',JSON.stringify(results,null,2)+'\n');
if (results.some(r=>!r.skip||!r.mainFocus||!r.opened||!r.closed||!r.focusReturned||r.formLabels<3||!r.focusOnPage)) process.exitCode=1;
console.log(JSON.stringify(results));
