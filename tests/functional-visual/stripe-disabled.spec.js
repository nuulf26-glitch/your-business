import { expect, test } from '@playwright/test';

test('disabled checkout ignores stale Stripe options and payment returns', async ({ page }) => {
  const requests = [];
  await page.route('**/api/v1/**', async route => {
    const path = new URL(route.request().url()).pathname;
    requests.push(path);
    const methods = ['stripe', 'bank_transfer', 'cash_on_delivery', 'external_payment_link', 'tap'].map(id => ({
      id, label: id === 'stripe' ? 'Stripe' : id, enabled: true,
    }));
    await route.fulfill({ json: { methods } });
  });
  await page.addInitScript(() => {
    localStorage.setItem('pendingOrder', JSON.stringify({
      id: 'demo', backendId: 'sample', cashOnDeliveryToken: 'synthetic', items: [],
    }));
  });
  await page.goto('/platform-payment?session_id=stale');
  await expect(page.getByText(/New purchases are unavailable/)).toBeVisible();
  await page.getByRole('button', { name: 'Contact CYB support' }).click();
  await expect(page).toHaveURL(/\/contact$/);
  await page.goto('/payment?stripe_order=sample&payment_intent=stale');
  await expect(page.getByRole('heading', { name: 'Payment status unavailable' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Confirm cash on delivery' })).toHaveCount(0);
  await page.goto('/payment');
  const options = page.locator('.payment-option strong');
  await expect(options).toHaveText(['bank_transfer', 'cash_on_delivery', 'external_payment_link', 'tap']);
  await expect(page.getByRole('button', { name: 'Confirm cash on delivery' })).toBeEnabled();
  await page.getByRole('button', { name: /bank_transfer/ }).click();
  await expect(page.getByRole('button', { name: 'Show bank transfer details' })).toBeEnabled();
  expect(requests).toEqual(['/api/v1/public/orders/sample/payment-methods']);
});
