import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

const screenshots = 'artifacts/setup-guide';
const email = process.env.E2E_TEST_EMAIL;
const password = process.env.E2E_TEST_PASSWORD;
const secondEmail = process.env.E2E_SECOND_TEST_EMAIL;
const secondPassword = process.env.E2E_SECOND_TEST_PASSWORD;

async function signIn(page, address, pass) {
  await page.goto('/login');
  await page.locator('input[type=email]').fill(address);
  await page.locator('input[type=password]').fill(pass);
  await page.locator('form button[type=submit]').click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

test('real onboarding guide is optional, scoped, accessible and survives a new session', async ({ page, browser }) => {
  test.skip(process.env.CYB_ONBOARDING_E2E !== '1', 'Requires the dedicated local onboarding seed.');
  await mkdir(screenshots, { recursive: true });
  const costlyRequests = [];
  page.on('request', request => {
    if (/\/(ai|publish|providers\/connect)(\/|$)/.test(new URL(request.url()).pathname) && request.method() !== 'GET') {
      costlyRequests.push(request.url());
    }
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await signIn(page, email, password);
  const dialog = page.locator('.cyb-guide-dialog');
  await expect(dialog).toContainText('Welcome, Samira');
  await page.screenshot({ path: `${screenshots}/welcome-desktop.png` });
  await dialog.getByRole('button', { name: 'Explore on My Own' }).click();
  await expect(dialog).toHaveCount(0);
  const checklist = page.locator('.cyb-setup-checklist');
  await expect(checklist.getByRole('link', { name: 'Complete business information' }).locator('..')).toContainText('Complete · Required');
  await expect(checklist.getByRole('link', { name: 'Publish your website' }).locator('..')).toContainText('To do');
  await expect(checklist.getByText('Set up bookings').locator('..')).toContainText('Not applicable');

  await checklist.getByRole('button', { name: 'Help & Getting Started' }).click();
  await dialog.getByText('Dashboard walkthrough', { exact: true }).locator('..').getByRole('button', { name: 'Restart' }).click();
  const panel = page.locator('.cyb-guide-panel');
  await expect(panel.getByRole('heading')).toHaveText('Your dashboard');
  await panel.getByRole('button', { name: 'Next' }).click();
  await expect(panel.getByRole('heading')).toHaveText('Create your website');
  await expect(page.locator('.cyb-guide-spot')).toBeVisible();
  await page.screenshot({ path: `${screenshots}/walkthrough-desktop.png` });
  await panel.getByRole('button', { name: 'Focus highlighted control' }).click();
  const create = page.locator('[data-guide-nav="/create-website"]');
  await expect(create).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/create-website$/);
  await expect(page.getByRole('heading', { name: 'Create your business website' })).toBeVisible();

  await page.goto('/dashboard');
  await expect(dialog).toHaveCount(0);
  await checklist.getByRole('button', { name: 'Help & Getting Started' }).click();
  await dialog.getByText('Dashboard walkthrough', { exact: true }).locator('..').getByRole('button', { name: 'Resume' }).click();
  await expect(panel.getByRole('heading')).toHaveText('Create your website');
  await panel.getByRole('button', { name: 'Close and pause' }).click();

  const offerings = checklist.getByRole('link', { name: 'Add products, services, or projects' });
  await expect(offerings.locator('..')).toContainText('To do');
  await offerings.click();
  await page.locator('#name').fill('Onboarding demo product');
  await page.locator('#sellingPrice').fill('25');
  await page.locator('#stock').fill('4');
  await page.locator('#category').fill('Demo');
  await page.getByRole('button', { name: 'Add product', exact: true }).click();
  await expect(page.getByText('Onboarding demo product', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Overview', exact: true }).click();
  await expect(offerings.locator('..')).toContainText('Complete · Required');

  await page.setViewportSize({ width: 768, height: 1024 });
  await checklist.getByRole('button', { name: 'Help & Getting Started' }).click();
  await dialog.getByText('Website creation guide', { exact: true }).locator('..').getByRole('button', { name: 'Open' }).click();
  for (const title of ['Business basics', 'Open the website editor', 'Start with AI']) {
    await panel.getByRole('button', { name: 'Next' }).click();
    await expect(panel.getByRole('heading')).toHaveText(title);
  }
  await page.locator('[data-guide="ai-open"]').click();
  await expect(page.locator('.ai-dialog')).toBeVisible();
  await panel.getByRole('button', { name: 'Next' }).click();
  await expect(panel.getByRole('heading')).toHaveText('Choose how to create');
  await expect(page.locator('.guided-mode')).toBeVisible();
  await page.screenshot({ path: `${screenshots}/guided-creation-tablet.png` });
  await page.getByRole('button', { name: 'Use a complete prompt instead' }).click();
  await expect(page.locator('[data-guide="direct-form"]')).toBeVisible();
  await panel.getByRole('button', { name: 'Next' }).click();
  await expect(panel.getByRole('heading')).toHaveText('Review and generate');
  await panel.getByRole('button', { name: 'Close and pause' }).focus();
  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);
  await page.locator('.ai-dialog').getByRole('button', { name: 'Close', exact: true }).click();
  page.once('dialog', async confirmation => {
    expect(confirmation.message()).toContain('Publish this version');
    await confirmation.dismiss();
  });
  await page.locator('[data-guide="publish"]').click();
  const draftSaved = page.waitForResponse(response => response.url().endsWith('/websites/draft') && response.request().method() === 'PUT');
  await page.locator('[data-guide="save"]').click();
  expect((await draftSaved).ok()).toBe(true);
  const previewRecorded = page.waitForResponse(response => response.url().endsWith('/businesses/mine/setup-guide')
    && response.request().method() === 'PUT' && response.request().postDataJSON()?.data?.key === 'preview');
  await page.locator('[data-guide="preview-open"]').click();
  await expect(page.locator('[data-guide="preview-close"]')).toBeVisible();
  expect((await previewRecorded).ok()).toBe(true);
  await page.locator('[data-guide="preview-close"]').click();
  await page.getByRole('link', { name: 'Dashboard' }).click();
  await expect(checklist.getByRole('link', { name: 'Preview your website' }).locator('..')).toContainText('Complete');
  await expect(checklist.getByRole('link', { name: 'Publish your website' }).locator('..')).toContainText('To do');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/dashboard');
  await checklist.getByRole('button', { name: 'Help & Getting Started' }).click();
  await dialog.getByRole('combobox').selectOption('ar');
  await expect(dialog).toHaveAttribute('dir', 'rtl');
  await page.screenshot({ path: `${screenshots}/help-mobile-ar.png` });
  await dialog.getByText('دليل إعداد النشاط', { exact: true }).locator('..').getByRole('button', { name: 'فتح' }).click();
  await expect(panel.getByRole('heading')).toHaveText('بيانات النشاط');
  await expect(panel.locator('..')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('.cyb-guide-spot')).toBeVisible();
  await page.screenshot({ path: `${screenshots}/walkthrough-mobile-ar.png` });
  await panel.getByRole('button', { name: 'إغلاق وإيقاف مؤقت' }).click();
  await page.goto('/dashboard');
  const activeStore = page.getByRole('combobox', { name: 'Active store' });
  const storeId = await activeStore.inputValue();
  await activeStore.selectOption({ label: 'Studio Noor' });
  await expect(checklist.getByRole('link', { name: 'أعدّ الحجوزات' })).toBeVisible();
  await expect(checklist.getByText('أعدّ مدفوعات العملاء').locator('..')).toContainText('لا ينطبق');
  await page.getByRole('button', { name: 'Logout' }).click();
  await expect(page).toHaveURL(/\/login$/);

  const base = new URL(page.url()).origin;
  const separateDevice = await browser.newPage({ baseURL: base });
  try {
    await signIn(separateDevice, email, password);
    const help = separateDevice.locator('.cyb-setup-checklist');
    await help.getByRole('button', { name: 'Help & Getting Started' }).click();
    await expect(separateDevice.getByText('Business setup walkthrough', { exact: true }).locator('..').getByRole('button', { name: 'Resume' })).toBeVisible();
    await separateDevice.locator('.cyb-guide-dialog').getByRole('button', { name: 'Close', exact: true }).click();
    await separateDevice.getByRole('button', { name: 'Logout' }).click();
    await signIn(separateDevice, secondEmail, secondPassword);
    const isolation = await separateDevice.evaluate(async ({ id, origin }) => {
      const endpoint = `${origin}/api/v1/businesses/mine/setup-guide`;
      const headers = { 'x-cyb-business-id': id, 'Content-Type': 'application/json' };
      const get = await fetch(endpoint, { credentials: 'include', headers });
      const put = await fetch(endpoint, { method: 'PUT', credentials: 'include', headers, body: JSON.stringify({ data: { key: 'welcome', status: 'dismissed' } }) });
      return [get.status, put.status];
    }, { id: storeId, origin: process.env.CYB_ONBOARDING_API || '' });
    expect(isolation).toEqual([404, 404]);
    await expect(separateDevice.locator('.cyb-guide-dialog')).toHaveCount(0);
  } finally {
    await separateDevice.close();
  }
  expect(costlyRequests).toEqual([]);
});
