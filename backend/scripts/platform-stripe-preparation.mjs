// Read-only inspection. Never contacts Stripe or enables billing.
import { pathToFileURL } from 'node:url';
export function inspectPlatformStripe(env) {
  const problems = [];
  if (env.CYB_PLATFORM_BILLING_ENABLED !== 'false') problems.push('Billing must remain disabled');
  if (env.CYB_PLATFORM_BILLING_MODE !== 'test') problems.push('Test mode required');
  if (!env.CYB_PLATFORM_STRIPE_SECRET_KEY?.startsWith('sk_test_')) problems.push('Platform test secret key required');
  if (!env.CYB_PLATFORM_STRIPE_WEBHOOK_SECRET?.startsWith('whsec_')) problems.push('Platform webhook signing secret required');
  if (env.PUBLIC_APP_URL !== 'https://getcyb-staging-web.onrender.com') problems.push('Staging public URL required');
  return { configurationReady: problems.length === 0, problems, providerVerified: false };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = inspectPlatformStripe(process.env);
  console.log(JSON.stringify(result, null, 2));
  if (!result.configurationReady) process.exitCode = 1;
}
