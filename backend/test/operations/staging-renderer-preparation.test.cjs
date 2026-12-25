const {test}=require('node:test');
const assert=require('node:assert/strict');
const {assertStaging}=require('../../scripts/start-staging-renderer.cjs');
const valid={RENDER_SERVICE_ID:'srv-dbf7a6u7bikc73cevhjg',
 PUBLIC_APP_URL:'https://getcyb-staging-web.onrender.com',
 DATABASE_URL:'postgresql://user:pass@dpg-dbf77fgm7kps7381440g-a/getcyb_staging_db'};
test('renderer accepts only the pinned staging service and database',()=>{
 assert.doesNotThrow(()=>assertStaging(valid));
 for(const patch of [{RENDER_SERVICE_ID:'other'},{PUBLIC_APP_URL:'https://getcyb.fit'},
  {DATABASE_URL:'postgresql://user:pass@other/getcyb_staging_db'},
  {DATABASE_URL:'postgresql://user:pass@dpg-dbf77fgm7kps7381440g-a/production'}])
  assert.throws(()=>assertStaging({...valid,...patch}));
});
test('Stripe preparation rejects activation and live keys without contacting providers',async()=>{
 const {inspectPlatformStripe}=await import('../../scripts/platform-stripe-preparation.mjs');
 const env={...valid,CYB_PLATFORM_BILLING_ENABLED:'false',CYB_PLATFORM_BILLING_MODE:'test',
  CYB_PLATFORM_STRIPE_SECRET_KEY:'sk_test_example',CYB_PLATFORM_STRIPE_WEBHOOK_SECRET:'whsec_example'};
 assert.equal(inspectPlatformStripe(env).configurationReady,true);
 assert.equal(inspectPlatformStripe({...env,CYB_PLATFORM_BILLING_ENABLED:'true'}).configurationReady,false);
 assert.equal(inspectPlatformStripe({...env,CYB_PLATFORM_STRIPE_SECRET_KEY:'sk_live_example'}).configurationReady,false);
});
