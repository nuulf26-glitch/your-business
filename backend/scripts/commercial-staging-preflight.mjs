// Read-only configuration check. Does not contact providers or print secret values.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import process from 'node:process';

const require = createRequire(import.meta.url);
const { configuredLaunch } = require('../dist/subscriptions.js');

export function checkCommercialStaging(env) {
  const present = key => typeof env[key] === 'string' && !!env[key].trim();
  const missing = keys => keys.filter(key => !present(key));
  const result = (name, problems) => ({ name, ready: problems.length === 0, problems });
  const origin = (() => {
    try {
      const url = new URL(env.PUBLIC_APP_URL || '');
      return url.protocol === 'https:' && !['getcyb.fit', 'www.getcyb.fit'].includes(url.hostname)
        ? url.origin : null;
    } catch { return null; }
  })();
  const billing = missing(['CYB_PLATFORM_STRIPE_SECRET_KEY', 'CYB_PLATFORM_STRIPE_WEBHOOK_SECRET']);
  if (env.CYB_PLATFORM_BILLING_ENABLED !== 'true') billing.push('billing disabled');
  if (env.CYB_PLATFORM_BILLING_MODE !== 'test' || !env.CYB_PLATFORM_STRIPE_SECRET_KEY?.startsWith('sk_test_'))
    billing.push('Stripe test mode required');
  if (present('CYB_PLATFORM_STRIPE_WEBHOOK_SECRET') && !env.CYB_PLATFORM_STRIPE_WEBHOOK_SECRET.startsWith('whsec_'))
    billing.push('webhook signing secret format');
  if (!origin) billing.push('staging HTTPS public URL required');

  const promotion = [];
  if (!configuredLaunch(env)) promotion.push('valid shared launch window required');

  const mail = missing(['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASSWORD']);
  if (present('SMTP_PORT') && (!/^\d+$/.test(env.SMTP_PORT) || +env.SMTP_PORT < 1 || +env.SMTP_PORT > 65535))
    mail.push('invalid SMTP port');
  if (!origin) mail.push('staging HTTPS public URL required');

  const storage = missing(['S3_BUCKET', 'S3_REGION', 'S3_ACCESS_KEY_ID', 'S3_SECRET_ACCESS_KEY']);
  if (present('S3_ENDPOINT')) {
    try { if (new URL(env.S3_ENDPOINT).protocol !== 'https:') storage.push('HTTPS storage endpoint required'); }
    catch { storage.push('invalid storage endpoint'); }
  }
  return [result('billing', billing), result('promotion', promotion), result('mail', mail), result('storage', storage)];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const checks = checkCommercialStaging(process.env);
  console.log(JSON.stringify({ checks, scope: 'configuration only; provider verification remains required' }, null, 2));
  if (checks.some(check => !check.ready)) process.exitCode = 1;
}
