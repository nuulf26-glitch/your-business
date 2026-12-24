// Create new synthetic accounts in the isolated QA database. Never reuse a store.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const url=new URL(process.env.DATABASE_URL||'postgresql://invalid');
if(process.env.NODE_ENV!=='test'||url.hostname!=='127.0.0.1'||url.pathname!=='/cyb_live_qa')throw Error('Isolated QA required.');
const run=process.argv[2];
if(!/^final-[a-z0-9-]{8,60}$/.test(run||''))throw Error('A unique final run ID is required.');
const dir=path.resolve('.local-qa/live-provider',run),file=path.join(dir,'accounts.json');
fs.mkdirSync(dir,{recursive:true,mode:0o700});
const {PrismaClient}=require('../../backend/node_modules/@prisma/client');
const argon2=require('../../backend/node_modules/argon2'),fixtures=require('../../tests/fixtures/rich-merchant-catalogs.cjs');
const db=new PrismaClient();
const accounts=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{};
const names=run==='final-20261224-g'
 ?{restaurant:'Cedar Courtyard',technology:'Relay Console',fashion:'Forme Studio',jewelry:'Vesper Objects'}
 :run==='final-20261224-f'
 ?{restaurant:'Orchard Room',technology:'Signal Desk',fashion:'Cairn Atelier',jewelry:'Sable Form'}
 :run==='final-20261224-e'
 ?{fashion:'Vela Form',jewelry:'Nacre Atelier',restaurant:'Juniper Courtyard',technology:'Relay Atlas'}
 :run==='final-20261224-d'
 ?{technology:'Harbor Relay',fashion:'Cairn Form'}
 :{technology:'Northline Workflow',fashion:'Atelier Meridian',jewelry:'Serein Jewelry',restaurant:'Juniper Table'};
function save(){fs.writeFileSync(file+'.tmp',JSON.stringify(accounts),{mode:0o600});fs.renameSync(file+'.tmp',file);}
(async()=>{
 try{
  const selected=process.argv.slice(3);
  if(selected.some(i=>!Object.hasOwn(names,i)))throw Error('Unknown industry.');
  for(const [industry,name] of Object.entries(names)){
   if(selected.length&&!selected.includes(industry))continue;
   if(accounts[industry])continue;
   const email=run+'-'+industry+'@example.test',password=crypto.randomBytes(24).toString('base64url');
   const fixture=fixtures[industry],products=Array.isArray(fixture)?(['final-20261224-e','final-20261224-f','final-20261224-g'].includes(run)?fixture.slice(0,6):fixture):[];
   const catalog=Array.isArray(fixture)?{}:fixture;
   // A prior interrupted seed must be inspected rather than duplicated.
   if(await db.user.findUnique({where:{email}}))throw Error('Existing account requires reconciliation.');
   const user=await db.user.create({data:{email,fullName:'Synthetic '+name,emailVerifiedAt:new Date(),
    passwordHash:await argon2.hash(password),role:'OWNER',
    subscriptions:{create:{plan:'BASIC',status:'ACTIVE',billingType:'ONE_TIME',trialEndsAt:new Date()}},
    termsConsents:{create:{termsVersion:'local-qa',privacyVersion:'local-qa'}},
    businesses:{create:{name:name+' (sample)',slug:run+'-'+industry,category:industry,
     settings:{businessCatalog:catalog,syntheticQA:true},website:{create:{}},
     products:{create:products.map(p=>({name:p.name,data:p}))}}}}});
   accounts[industry]={email,password,name:name+' (sample)',userId:user.id,
    requestId:crypto.randomUUID(),editId:crypto.randomUUID()};
   save();console.log('Created isolated synthetic account:',industry,products.length,'products');
  }
 }finally{await db.$disconnect();}
})().catch(e=>{console.error('Seed stopped:',e.message);process.exitCode=1;});
