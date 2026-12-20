'use strict';

// The staging service runs the same production image for isolated acceptance.
function assertReleaseEnvironment(env) {
  const origin = 'https://getcyb.fit';
  if (env.RENDER_SERVICE_ID === 'srv-dbf7a6u7bikc73cevhjg' &&
      env.PUBLIC_APP_URL === 'https://getcyb-staging-web.onrender.com') return;
  const invalid = Object.keys(env).filter(key =>
    env[key]?.trim() && /^(?:STRIPE_.*(?:SECRET|KEY)|SITE_NAME|OPENAI_API_KEY|CYB_(?:AI_QA_|STAGING_TEST_|PLATFORM_|AI_IMAGES_ENABLED))/.test(key));
  for (const key of ['PUBLIC_APP_URL', 'FRONTEND_ORIGIN']) {
    if (env[key] !== origin) invalid.push(key);
  }
  if (env.NODE_ENV !== 'production') invalid.push('NODE_ENV');
  if (invalid.length) throw new Error('Unsafe release configuration in ' + invalid.join(', '));
}

module.exports = { assertReleaseEnvironment };
