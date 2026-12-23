const {PrismaClient}=require('../../backend/node_modules/@prisma/client');
const argon2=require('../../backend/node_modules/argon2');
const cases=require(process.env.CYB_RICH_PREMIUM==='true'?'./premium-cases.cjs':'./rich-cases.cjs');
const url=new URL(process.env.DATABASE_URL||'postgresql://invalid');
if(process.env.NODE_ENV!=='test'||url.hostname!=='127.0.0.1'||url.port!=='55439'||url.pathname!=='/cyb_e2e'||
 !process.env.E2E_TEST_PASSWORD)throw Error('Disposable database required.');
(async()=>{
 const db=new PrismaClient();
 try{
  const passwordHash=await argon2.hash(process.env.E2E_TEST_PASSWORD);
  for(const c of cases)await db.user.create({data:{
   email:'commercial-'+c.key+'@example.test',fullName:'Synthetic QA '+c.key,passwordHash,role:'OWNER',emailVerifiedAt:new Date(),
   termsConsents:{create:{termsVersion:'isolated-qa',privacyVersion:'isolated-qa'}},
   subscriptions:{create:{plan:'BASIC',status:'ACTIVE',billingType:'ONE_TIME',trialEndsAt:new Date()}},
   businesses:{create:{name:c.name,slug:'qa-'+c.key,category:c.category,website:{create:{draft:{}}}}}
  }});
 }finally{await db.$disconnect();}
})().catch(e=>{console.error(e.message);process.exitCode=1});
