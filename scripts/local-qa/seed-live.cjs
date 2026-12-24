const {PrismaClient}=require('../../backend/node_modules/@prisma/client');
const argon2=require('../../backend/node_modules/argon2'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const dbUrl=new URL(process.env.DATABASE_URL||'postgresql://invalid');
if(process.env.NODE_ENV!=='test'||dbUrl.hostname!=='127.0.0.1'||dbUrl.pathname!=='/cyb_live_qa')throw Error('Isolated database required.');
const fixtures=require('../../tests/fixtures/rich-merchant-catalogs.cjs');
const dir=path.resolve('.local-qa/live-provider'),file=path.join(dir,'owners.json');
fs.mkdirSync(dir,{recursive:true,mode:0o700});
(async()=>{
 const db=new PrismaClient();
 try{
  if(fs.existsSync(file))return;
  const owners={};
  for(const industry of ['fashion','jewelry','restaurant','technology']){
   const email='live-qa-'+industry+'@example.test',password=crypto.randomBytes(24).toString('base64url');
   const fixture=fixtures[industry],products=Array.isArray(fixture)?fixture.slice(0,4):[];
   const businessCatalog=Array.isArray(fixture)?{}:fixture;
   await db.user.create({data:{email,fullName:'Synthetic '+industry+' owner',passwordHash:await argon2.hash(password),
    emailVerifiedAt:new Date(),role:'OWNER',
    subscriptions:{create:{plan:'BASIC',status:'ACTIVE',billingType:'ONE_TIME',trialEndsAt:new Date()}},
    termsConsents:{create:{termsVersion:'local-qa',privacyVersion:'local-qa'}},
    businesses:{create:{name:'QA '+industry,slug:'live-qa-'+industry,category:industry,
      settings:{businessCatalog},website:{create:{}},products:{create:products.map(p=>({name:p.name,data:p}))}}}}});
   owners[industry]={email,password};
  }
  fs.writeFileSync(file,JSON.stringify(owners),{mode:0o600,flag:'wx'});
 }finally{await db.$disconnect();}
})().catch(()=>{console.error('Isolated live QA seed failed.');process.exitCode=1;});
