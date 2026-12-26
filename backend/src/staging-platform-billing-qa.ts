import { ForbiddenException, ServiceUnavailableException } from '@nestjs/common';

const stagingOrigin='https://getcyb-staging-web.onrender.com';
const stagingService='srv-dbf7a6u7bikc73cevhjg';
type Environment=Record<string,string|undefined>;

// Test billing on a public staging service is restricted to one expiring synthetic account.
export function platformQaScope(origin:string, mode:string|undefined, env:Environment=process.env, now=Date.now()):string|null {
  if(mode!=='test'||origin.startsWith('http://127.0.0.1:')||origin.startsWith('http://localhost:'))return null;
  const email=env.CYB_PLATFORM_QA_EMAIL?.trim().toLowerCase()||'';
  const expiry=Date.parse(env.CYB_PLATFORM_QA_EXPIRES_AT||'');
  if(origin!==stagingOrigin||env.RENDER_SERVICE_ID!==stagingService||
     !/^cyb-platform-qa-[a-f0-9]{12}@example\.test$/.test(email)||
     !Number.isFinite(expiry)||expiry<=now||expiry>now+7200000)
    throw new ServiceUnavailableException('Staging platform verification is unavailable.');
  return email;
}

export function assertPlatformQaUser(email:string|null|undefined, scope:string|null) {
  if(scope&&email?.trim().toLowerCase()!==scope)throw new ForbiddenException('Staging verification is restricted.');
}
