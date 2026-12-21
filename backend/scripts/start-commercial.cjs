// Separate, deliberately inactive release entry point. The restricted Docker
// entry point remains start-prod.cjs. Selecting this entry point requires a
// separately approved deployment and configuration.
'use strict';
const { spawnSync } = require('node:child_process');
const { directMigrationDatabaseUrl } = require('./migration-url.cjs');
function assertCommercialEnvironment(env) {
  const bad=[];
  if(env.NODE_ENV!=='production') bad.push('NODE_ENV');
  if(env.CYB_COMMERCIAL_RELEASE_APPROVED!=='true') bad.push('CYB_COMMERCIAL_RELEASE_APPROVED');
  for(const key of ['PUBLIC_APP_URL','FRONTEND_ORIGIN']) if(env[key]!=='https://getcyb.fit') bad.push(key);
  if(!env.DATABASE_URL) bad.push('DATABASE_URL');
  if(env.OPENAI_API_KEY && env.OPENAI_MODEL && env.OPENAI_MODEL!=='gpt-5.4-mini-2026-03-17') bad.push('OPENAI_MODEL');
  if(env.CYB_PLATFORM_BILLING_ENABLED==='true' &&
    (env.CYB_PLATFORM_BILLING_MODE!=='live'||!/^sk_live_/.test(env.CYB_PLATFORM_STRIPE_SECRET_KEY||'')||!env.CYB_PLATFORM_STRIPE_WEBHOOK_SECRET))
    bad.push('platform billing configuration');
  for(const key of Object.keys(env)) if(env[key]&&/^(?:CYB_AI_QA_|CYB_STAGING_TEST_|STRIPE_.*(?:SECRET|KEY)|SITE_NAME)/.test(key)) bad.push(key);
  if(bad.length) throw new Error('Unsafe commercial configuration: '+bad.join(', '));
}
module.exports={assertCommercialEnvironment};
if(require.main===module) {
  try {
    assertCommercialEnvironment(process.env);
    const url=directMigrationDatabaseUrl(process.env.DATABASE_URL);
    const status=spawnSync('npx',['prisma','migrate','status'],{env:{...process.env,DATABASE_URL:url},encoding:'utf8',maxBuffer:4*1024*1024});
    if(status.error||status.status!==0) throw new Error('Database migration status is not clean. Apply migrations only through the approved release process.');
    const api=spawnSync(process.execPath,['dist/main.js'],{env:process.env,stdio:'inherit'});
    process.exit(api.status??1);
  } catch(error) { console.error(error.message);process.exit(1); }
}
