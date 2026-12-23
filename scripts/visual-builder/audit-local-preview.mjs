import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs';

const out = 'artifacts/visual-builder/local-preview';
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CYB_CHROMIUM_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true
});
const results = [];
try {
  for (const width of [1440, 390]) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    const page = await context.newPage();
    await page.goto(process.env.CYB_PREVIEW_URL || 'http://127.0.0.1:5173/visual-demo.html');
    for (const site of ['jewelry', 'fashion', 'restaurant', 'technology']) {
      await page.getByLabel('Website', { exact: true }).selectOption(site);
      await page.getByRole('button', { name: width === 390 ? 'Mobile' : 'Desktop', exact: true }).click();
      const options = await page.getByLabel('Page', { exact: true }).locator('option')
        .evaluateAll(items => items.map(item => ({ value: item.value, title: item.textContent })));
      for (const item of options) {
        await page.getByLabel('Page', { exact: true }).selectOption(item.value);
        await page.locator('.cyb-site').waitFor();
        await page.evaluate(() => document.fonts.ready);
        await page.locator('.cyb-site img').evaluateAll(async images => {
          await Promise.all(images.map(async image => {
            image.loading = 'eager';
            try { await image.decode(); } catch { /* Report broken images below. */ }
          }));
        });
        const audit = await new AxeBuilder({ page }).include('.cyb-site').analyze();
        const brokenImages = await page.locator('.cyb-site img').evaluateAll(images =>
          images.filter(image => image.complete && !image.naturalWidth).map(image => image.getAttribute('src')));
        results.push({ site, width, page: item.title, slug: item.value, brokenImages,
          violations: audit.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.length })) });
        if (!item.value || item.value.startsWith('product-') || ['menu', 'pricing'].includes(item.value)) {
          await page.locator('.cyb-site').screenshot({ path: out + '/' + site + '-' + (item.value || 'home') + '-' + width + '.png', animations: 'disabled' });
        }
      }
      console.log(site, width, options.length);
    }
    await context.close();
  }
} finally {
  fs.writeFileSync('docs/qa/local-preview-accessibility-20261224.json', JSON.stringify({
    scope: 'Saved synthetic preview; automated axe checks only, not human acceptance', results
  }, null, 2) + '\n');
  await browser.close();
}
