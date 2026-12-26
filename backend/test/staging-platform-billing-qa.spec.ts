import {platformQaScope,assertPlatformQaUser} from '../src/staging-platform-billing-qa';

describe('staging platform billing isolation',()=>{
 const now=Date.now(), origin='https://getcyb-staging-web.onrender.com';
 const email='cyb-platform-qa-012345abcdef@example.test';
 const env={RENDER_SERVICE_ID:'srv-dbf7a6u7bikc73cevhjg',CYB_PLATFORM_QA_EMAIL:email,
  CYB_PLATFORM_QA_EXPIRES_AT:new Date(now+3600000).toISOString()};
 it('requires the exact staging service and unexpired synthetic identity',()=>{
  expect(platformQaScope(origin,'test',env,now)).toBe(email);
  for(const bad of [{...env,RENDER_SERVICE_ID:'other'},{...env,CYB_PLATFORM_QA_EMAIL:'customer@example.test'},
   {...env,CYB_PLATFORM_QA_EXPIRES_AT:new Date(now-1).toISOString()},
   {...env,CYB_PLATFORM_QA_EXPIRES_AT:new Date(now+7200001).toISOString()}])
   expect(()=>platformQaScope(origin,'test',bad,now)).toThrow();
  expect(()=>platformQaScope('https://getcyb.fit','test',env,now)).toThrow();
 });
 it('rejects all other accounts and leaves live and local unit tests unchanged',()=>{
  expect(()=>assertPlatformQaUser(email,email)).not.toThrow();
  expect(()=>assertPlatformQaUser('other@example.test',email)).toThrow();
  expect(platformQaScope('https://getcyb.fit','live',env,now)).toBeNull();
  expect(platformQaScope('http://127.0.0.1:4173','test',env,now)).toBeNull();
 });
});
