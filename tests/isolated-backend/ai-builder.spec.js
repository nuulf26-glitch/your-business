import { test, expect } from '@playwright/test';
import process from 'node:process';

const industries = ['beauty','restaurant','fashion','jewelry','home','fitness','education','technology',
  'realestate','wellness','travel','creative','retail','other'];

test('AI builder generates, edits, saves and publishes connected sites in isolated staging', async ({ page }) => {
  page.setDefaultTimeout(15_000);
  const keyWarnings = [];
  page.on("console", message => { if (/Encountered two children with the same key|unique "key" prop/i.test(message.text())) keyWarnings.push(message.text()); });
  const slug = process.env.E2E_STORE_SLUG;
  expect(slug).toBeTruthy();
  await page.goto('/login');
  await page.locator('#loginEmail').fill(process.env.E2E_TEST_EMAIL);
  await page.locator('input[autocomplete="current-password"]').fill(process.env.E2E_TEST_PASSWORD);
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page).toHaveURL(/\/dashboard(?:$|\?)/);

  test.setTimeout(480_000);
  await page.goto('/editor');
  await page.getByRole('button', { name: /Design with AI/ }).click();
  await page.getByLabel('Business name (optional)').fill('Synthetic beauty');
  await page.getByLabel('Describe your website').fill('A synthetic business for staging industry=beauty');
  await page.getByRole('button', { name: 'Create my website' }).click();
  await expect(page.getByRole('dialog').getByText('Before publishing', { exact: true })).toBeVisible();
  const previewMenu = page.getByRole('dialog').getByRole('button', { name: 'Toggle navigation' });
  if (await previewMenu.isVisible()) await previewMenu.click();
  await page.getByRole('dialog').getByRole('link', { name: 'About', exact: true }).click();
  await expect(page.getByRole('dialog').getByRole('heading', { name: 'About our business' })).toBeVisible();
  const apply = page.getByRole('button', { name: /Replace website|Apply design/ });
  await apply.click();
  const confirm = page.getByRole('button', { name: 'Confirm replacement' });
  if (await confirm.isVisible()) await confirm.click();
  await page.getByLabel('What should I change?').fill('Change the primary color to navy');
  await page.getByRole('button', { name: 'Preview changes' }).click();
  await page.getByRole('button', { name: 'Apply changes' }).click();
  await expect(page.getByLabel('Recent editing conversation')).toBeVisible();
  const history = page.getByLabel('Website change history');
  await history.getByRole('button', { name: 'Undo' }).click();
  await history.getByRole('button', { name: 'Redo' }).click();
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  const businessName = page.getByLabel('Business name', { exact: true });
  const originalName = await businessName.inputValue();
  await businessName.fill('Synthetic manual edit');
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(businessName).toHaveValue(originalName);
  await page.getByRole('button', { name: 'Redo', exact: true }).click();
  await expect(businessName).toHaveValue('Synthetic manual edit');
  await page.getByRole('button', { name: 'Save Draft' }).click();
  await expect(page.getByLabel('Draft save status')).toHaveText('Saved');
  await page.reload();
  await expect(page.getByLabel('Business name', { exact: true })).toHaveValue('Synthetic manual edit');
  await page.getByRole('button', { name: 'Mobile preview' }).click();
  await page.getByRole('button', { name: 'Preview Website' }).click();
  await expect(page.getByRole('button', { name: 'Back to editor' })).toBeVisible();
  await page.getByRole('button', { name: 'Back to editor' }).click();

  await page.goto('/dashboard');

  async function api(path, method, data) {
    const result = await page.evaluate(async ({ path, method, data }) => {
      const response = await fetch('/api/v1' + path, { method, credentials: 'include',
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      return { status: response.status, body: await response.json() };
    }, { path, method, data });
    expect(result.status, method + ' ' + path + ': ' + JSON.stringify(result.body)).toBeLessThan(400);
    return result.body;
  }

  for (const [index, industry] of industries.entries()) {
    // Respect the unchanged API throttle in the isolated environment.
    if ([3, 7, 11].includes(index)) await new Promise(resolve => setTimeout(resolve, 61_000));
    const result = await api('/websites/ai/design', 'POST', {
      mode: 'builder', businessName: 'Synthetic ' + industry,
      prompt: 'A synthetic business for staging industry=' + industry
    });
    const model = result.model;
    expect(model.pages.length).toBeGreaterThanOrEqual(4);
    expect(model.pages[0].slug).toBe('');
    if (['beauty','restaurant','fashion','jewelry','technology'].includes(industry)) {
      expect(model.pages[0].sections[0].image).toMatch(/^\/images\/editorial\/[a-z-]+\.jpg$/);
      expect(model.designSystem).toBe('editorial-v1');
    } else {
      expect(model.pages[0].sections[0].image).toMatch(new RegExp('^/images/cyb-builder-' + industry + '(-line)?\\.svg$'));
    }
    expect(result.review.length).toBeGreaterThan(0);
    const edited = await api('/websites/ai/design', 'POST', {
      mode: 'modify', prompt: 'Change the primary color to navy', model
    });
    expect(edited.model.primaryColor).toBe('#243b53');
    expect(edited.model.pages).toEqual(model.pages);
    await api('/websites/draft', 'PUT', { model: edited.model });
    const publication = await api('/websites/publish', 'POST', { model: edited.model });
    expect(publication.published).toBe(true);
    await page.goto('/store/' + encodeURIComponent(slug));
    await expect(page.getByRole('heading', { level: 1 })).toContainText(industry);
    const image = page.locator('main img').first();
    await expect(image).toBeVisible();
    await expect.poll(() => image.evaluate(element => element.complete && element.naturalWidth > 0)).toBe(true);
    await page.getByRole('link', { name: 'Explore', exact: false }).first().click();
    await expect(page).toHaveURL(new RegExp('/store/' + slug + '/'));
    await page.getByRole('navigation', { name: 'Website pages' }).getByRole('link', { name: 'Contact', exact: true }).click();
    await expect(page.locator('form.cyb-form')).toBeVisible();
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByRole('button', { name: /Toggle navigation/ })).toBeVisible();
    await page.getByRole('button', { name: /Toggle navigation/ }).click();
    await page.getByRole('navigation', { name: 'Website pages' }).getByRole('link', { name: 'Home', exact: true }).click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText(industry);
    await page.setViewportSize({ width: 1440, height: 900 });
  }
  expect(keyWarnings).toEqual([]);
});
