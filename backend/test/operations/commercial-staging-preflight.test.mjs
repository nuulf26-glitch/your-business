import test from 'node:test';
import assert from 'node:assert/strict';
import { checkCommercialStaging } from '../../scripts/commercial-staging-preflight.mjs';

const valid = {
  PUBLIC_APP_URL: 'https://staging.example.test',
  CYB_PLATFORM_BILLING_ENABLED: 'true', CYB_PLATFORM_BILLING_MODE: 'test',
  CYB_PLATFORM_STRIPE_SECRET_KEY: 'sk_test_example', CYB_PLATFORM_STRIPE_WEBHOOK_SECRET: 'whsec_example',
  CYB_ACCESS_MODE: 'LAUNCH', CYB_LAUNCH_START: '2027-01-01T00:00:00+04:00',
  CYB_LAUNCH_END: '2027-02-01T00:00:00+04:00',
  SMTP_HOST: 'smtp.example.test', SMTP_PORT: '587', SMTP_USER: 'test', SMTP_PASSWORD: 'example',
  S3_BUCKET: 'staging-example', S3_REGION: 'region', S3_ACCESS_KEY_ID: 'example', S3_SECRET_ACCESS_KEY: 'example',
};
test('reports configured staging without exposing values', () => {
  const checks = checkCommercialStaging(valid);
  assert.ok(checks.every(c => c.ready));
  assert.ok(!JSON.stringify(checks).includes('sk_test_example'));
});
test('rejects live billing, production origin, invalid promotion and incomplete services', () => {
  const checks = checkCommercialStaging({ ...valid, PUBLIC_APP_URL: 'https://getcyb.fit',
    CYB_PLATFORM_BILLING_MODE: 'live', CYB_PLATFORM_STRIPE_SECRET_KEY: 'sk_live_example',
    CYB_LAUNCH_END: '2027-03-01T00:00:00+04:00', SMTP_PORT: 'invalid', S3_BUCKET: '' });
  assert.ok(checks.every(c => !c.ready));
});
