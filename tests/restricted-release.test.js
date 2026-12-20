import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import guard from '../backend/scripts/release-environment.cjs';

const read = path => readFileSync(new URL('../'+path, import.meta.url), 'utf8');
const safe = {NODE_ENV:'production', PUBLIC_APP_URL:'https://getcyb.fit', FRONTEND_ORIGIN:'https://getcyb.fit'};
test('strict release configuration rejects capability and origin drift without logging values', () => {
  guard.assertReleaseEnvironment(safe);
  for (const key of ['STRIPE_SECRET_KEY','STRIPE_WEBHOOK_SECRET','OPENAI_API_KEY','CYB_AI_QA_RUN_ID',
    'CYB_STAGING_TEST_PUBLISHING_ENABLED','NODE_ENV','PUBLIC_APP_URL','FRONTEND_ORIGIN','SITE_NAME']) {
    assert.throws(() => guard.assertReleaseEnvironment({...safe,[key]:'sentinel'}),
      error => error.message.includes(key) && !error.message.includes('sentinel'));
  }
  assert.match(read('backend/src/stripe-availability.ts'), /STRIPE_ENABLED: boolean = false/);
});
test('API proxy precedes private shell fallback', () => {
  const yaml=read('render.yaml');
  assert.match(yaml,/source: \/api\/\*[\s\S]+destination: https:\/\/cyb-production-api-uzsq.onrender.com\/api\/\*\s+- type: rewrite\s+source: \/\*\s+destination: \/app-shell.html/);
});
test('preview, signup and pricing do not offer paid activation', () => {
  for (const page of ['pages/TryWebsite','pages/Signup','pages/PlatformPayment','landing/Pricing','landing/FAQ','landing/Hero','landing/HowItWorks']) {
    assert.doesNotMatch(read('src/'+page+'.jsx'), /246|Activate CYB|activate=1|Pay once/i);
  }
});
