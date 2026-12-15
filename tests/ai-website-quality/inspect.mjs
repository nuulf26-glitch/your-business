// Run against a local Vite server. No provider calls or merchant data.
import { chromium } from '@playwright/test';
import fs from 'node:fs';
const sites = JSON.parse(fs.readFileSync(new URL('./fixtures.generated.json', import.meta.url)));
const output = process.env.CYB_QA_OUTPUT || '/tmp/cyb-visual';
fs.mkdirSync(output, { recursive: true });
const browser = await chromium.launch({ ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}), args: ['--no-sandbox'] });
const results = [];
try {
  for (const site of sites) {
    const result = { site: site.id, pages: site.model.pages.length, checks: [] };
    for (const [device, width, height] of [['desktop',1440,900], ['tablet',768,1024], ['mobile',390,844]]) {
      const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto((process.env.CYB_QA_URL || 'http://127.0.0.1:4179') + '/tests/ai-website-quality/?site=' + site.id);
      await page.locator('.cyb-hero h1').waitFor();
      await page.locator('.cyb-hero img').first().evaluate(image => image.decode());
      if (device !== 'tablet') await page.screenshot({ path: output + '/' + site.id + '-' + device + '.png' });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
      if (overflow) throw Error(site.id + ' ' + device + ' horizontal overflow');
      if (device === 'mobile') await page.getByRole('button', { name: 'Toggle navigation' }).click();
      const links = page.locator('.cyb-nav nav a');
      for (let index = 1; index < site.model.pages.length; index++) {
        await links.nth(index).click();
        if (!(await links.nth(index).getAttribute('aria-current'))) throw Error('Navigation failed: ' + site.id);
        if (device === 'mobile' && !(await page.getByRole('button', { name: 'Toggle navigation' }).getAttribute('aria-expanded') === 'true'))
          await page.getByRole('button', { name: 'Toggle navigation' }).click();
      }
      if (errors.length) throw Error(errors.join('; '));
      result.checks.push(device + ': navigation, image, overflow, runtime passed');
      await page.close();
    }
    results.push(result);
    console.log(site.id + ' passed');
  }
} finally { await browser.close(); }
fs.writeFileSync(output + '/results.json', JSON.stringify(results, null, 2));
