// Non-billable renderer QA. These are synthetic plans, never live AI outputs.
import { chromium } from '@playwright/test';
import fs from 'node:fs';
const sites = JSON.parse(fs.readFileSync(new URL('./fixtures.generated.json', import.meta.url))).filter(site => !process.env.CYB_QA_SITE || site.id === process.env.CYB_QA_SITE);
const output = process.env.CYB_QA_OUTPUT || '/tmp/cyb-visual';
fs.mkdirSync(output, { recursive: true });
const browser = await chromium.launch({ ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}), args: ['--no-sandbox'] });
const results = [];
try {
  async function inspectSite(site) {
    const result = { site: site.id, source: 'synthetic', pages: [] };
    for (const [device, width, height] of [['desktop',1440,900],['tablet',768,1024],['mobile',390,844]]) {
      const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('console', message => { if (/Encountered two children with the same key|unique "key" prop/i.test(message.text())) errors.push(message.text()); });
      await page.goto((process.env.CYB_QA_URL || 'http://127.0.0.1:4179') + '/tests/ai-website-quality/?site=' + site.id);
      await page.locator('.cyb-hero h1').waitFor();
      await page.keyboard.press('Tab');
      if (!(await page.getByRole('button', { name: 'Skip to content' }).evaluate(element => element === document.activeElement))) throw Error('Skip-to-content control not focused');
      await page.keyboard.press('Enter');
      if (!(await page.locator('.cyb-site main').evaluate(element => element === document.activeElement))) throw Error('Skip-to-content control did not transfer focus');
      await page.locator('.cyb-site main').evaluate(element => element.blur());
      for (const [index, target] of site.model.pages.entries()) {
        if (index > 0) {
          const toggle = page.getByRole('button', { name: 'Toggle navigation' });
          if (await toggle.isVisible() && await toggle.getAttribute('aria-expanded') !== 'true') await toggle.click();
          await page.locator('.cyb-nav nav a').nth(index).click();
          if (!(await page.locator('.cyb-nav nav a').nth(index).getAttribute('aria-current'))) throw Error('Navigation failed: ' + site.id);
        }
        await page.getByRole('heading', { level: 1 }).waitFor();
        if (await page.getByRole('heading', { level: 1 }).count() !== 1) throw Error('Expected one H1: ' + site.id + '/' + target.slug);
        for (const image of await page.locator('main img').all()) {
          await image.scrollIntoViewIfNeeded();
          await image.evaluate(element => element.decode());
          if (!(await image.getAttribute('alt'))) throw Error('Missing image alt: ' + site.id);
        }
        if (await page.locator('.cyb-hero h1').count()) {
          const headingOverflow = await page.locator('.cyb-hero h1').evaluate(element => element.scrollWidth > element.clientWidth + 1);
          if (headingOverflow) throw Error('Heading overlaps artwork: ' + site.id + ' ' + device);
        }
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
        if (overflow) throw Error('Horizontal overflow: ' + site.id + ' ' + device + '/' + target.slug);
        await page.evaluate(() => window.scrollTo(0, 0));
        const screenshot = output + '/' + site.id + '-' + device + '-' + (target.slug || 'home') + '.jpg';
        await page.screenshot({ path: screenshot, fullPage: true, animations: 'disabled', quality: 88 });
        if (await page.locator('details summary').count()) {
          const summary = page.locator('details summary').first();
          await summary.click();
          if (!(await page.locator('details').first().getAttribute('open') !== null)) throw Error('FAQ did not open');
        }
        if (await page.locator('form.cyb-form').count()) {
          if (!(await page.getByLabel('Your name').count()) || !(await page.getByLabel('Email').count())) throw Error('Missing form labels');
        }
        // Exercise every internal section CTA, then return to this page.
        const actions = await page.locator('main a.cyb-action[href]').count();
        for (let actionIndex = 0; actionIndex < actions; actionIndex++) {
          const action = page.locator('main a.cyb-action[href]').nth(actionIndex);
          const destination = await action.getAttribute('href');
          await action.click();
          if (await page.locator('.cyb-nav nav a[aria-current="page"]').getAttribute('href') !== destination)
            throw Error('CTA destination mismatch: ' + site.id + '/' + target.slug + ' to ' + destination);
          await page.getByRole('heading', { level: 1 }).waitFor();
          const menu = page.getByRole('button', { name: 'Toggle navigation' });
          if (await menu.isVisible() && await menu.getAttribute('aria-expanded') !== 'true') await menu.click();
          await page.locator('.cyb-nav nav a').nth(index).click();
        }
        const perf = await page.evaluate(() => {
          const navigation = performance.getEntriesByType('navigation')[0];
          return navigation ? { domContentLoadedMs: Math.round(navigation.domContentLoadedEventEnd), transferBytes: navigation.transferSize, resources: performance.getEntriesByType('resource').length } : null;
        });
        result.pages.push({ device, slug: target.slug, screenshot: screenshot.split('/').pop(), checks: 'heading, navigation, section CTAs, images, overflow, form labels, keyboard skip link, React console', localNavigationPerformance: perf });
      }
      if (errors.length) throw Error(errors.join('; '));
      await page.close();
    }
    results.push(result);
    console.log(site.id + ' passed');
  }
  let next = 0;
  const workers = Math.min(4, sites.length);
  await Promise.all(Array.from({ length: workers }, async () => {
    while (next < sites.length) await inspectSite(sites[next++]);
  }));
} finally { await browser.close(); }
fs.writeFileSync(output + '/results.json', JSON.stringify(results, null, 2));
