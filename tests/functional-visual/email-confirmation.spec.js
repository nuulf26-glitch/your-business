import { expect, test } from '@playwright/test';

const account = { id: 'pending', email: 'pending@example.test', emailVerified: false };

test('password signup and login require confirmation before dashboard access', async ({ page }) => {
  const calls = [];
  await page.route('**/api/v1/**', async route => {
    const req = route.request();
    const path = new URL(req.url()).pathname.split('/').pop();
    calls.push(path);
    if (path === 'resend-verification') {
      expect(req.postDataJSON()).toEqual({ email: account.email });
      return route.fulfill({ json: { ok: true } });
    }
    if (path === 'verify-email') {
      const valid = req.postDataJSON().token === 'valid';
      return route.fulfill({ status: valid ? 200 : 400, json: { verified: valid, emailVerified: valid } });
    }
    return route.fulfill({ json: { ...account, verificationSent: false } });
  });
  await page.goto('/signup');
  await page.locator('#businessName').fill('Synthetic bakery');
  await page.locator('#fullName').fill('Test Owner');
  await page.locator('#signupEmail').fill(account.email);
  await page.locator('#signupPassword').fill('synthetic-only-password');
  await page.getByRole('checkbox').check();
  await page.locator('button[type=submit]').click();
  await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible();
  await expect(page.getByRole('alert')).toContainText('could not send');
  await expect(page.getByLabel('Email address')).toHaveValue(account.email);
  await page.getByRole('button', { name: 'Resend verification email' }).click();
  await expect(page.getByRole('status')).toContainText('new link');
  await page.getByRole('link', { name: 'Go to log in' }).click();
  await page.locator('#loginEmail').fill(account.email);
  await page.locator('#loginPassword').fill('synthetic-only-password');
  await page.locator('button[type=submit]').click();
  await expect(page).toHaveURL(/\/verify-email$/);
  expect(await page.evaluate(() => [localStorage.getItem('getcyb_account_id'), sessionStorage.getItem('getcyb_session_user')])).toEqual([null, null]);
  await page.goto('/verify-email?token=expired');
  await expect(page.getByRole('heading', { name: 'This link is unavailable' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Resend verification email' })).toBeVisible();
  await page.goto('/verify-email?token=valid');
  await expect(page.getByRole('heading', { name: 'Email verified' })).toBeVisible();
  expect(calls).toEqual(['signup', 'resend-verification', 'login', 'verify-email', 'verify-email']);
});

test('protected pages ignore stale verified cache while awaiting server confirmation', async ({ page }) => {
  await page.addInitScript(user => {
    localStorage.setItem('getcyb_account_id', user.id);
    sessionStorage.setItem('getcyb_session_user', JSON.stringify({ ...user, emailVerified: true }));
  }, account);
  const calls = [];
  await page.route('**/api/v1/**', async route => {
    calls.push(new URL(route.request().url()).pathname);
    await new Promise(resolve => setTimeout(resolve, 200));
    return route.fulfill({ json: account });
  });
  await page.goto('/dashboard');
  await expect(page).toHaveURL(/\/verify-email$/);
  expect(calls).toEqual(['/api/v1/auth/me']);
});

test('confirmation requires a committed read and login requires a matching cookie session', async ({ page }) => {
  await page.route('**/api/v1/auth/verify-email', route => route.fulfill({ json: { verified: true } }));
  await page.goto('/verify-email?token=incomplete');
  await expect(page.getByRole('heading', { name: 'Verification could not be confirmed' })).toBeVisible();
  await expect(page.getByText('Email verified', { exact: true })).toHaveCount(0);
  await page.route('**/api/v1/auth/login', route => route.fulfill({ json: { ...account, emailVerified: true } }));
  await page.route('**/api/v1/auth/me', route => route.fulfill({ json: { id: 'other', emailVerified: true } }));
  await page.goto('/login');
  await page.locator('#loginEmail').fill(account.email);
  await page.locator('#loginPassword').fill('synthetic-only-password');
  await page.locator('button[type=submit]').click();
  await expect(page.getByText('We could not log you in. Please try again.')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('getcyb_account_id'))).toBeNull();
});
