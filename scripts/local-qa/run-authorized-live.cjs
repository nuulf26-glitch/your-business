// Submit one synthetic Arabic restaurant generation and one edit at most once.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {PrismaClient}=require('../../backend/node_modules/@prisma/client');
const argon2=require('../../backend/node_modules/argon2');
const url=new URL(process.env.DATABASE_URL||'postgresql://invalid');
if(process.env.NODE_ENV!=='test'||url.hostname!=='127.0.0.1'||url.port!=='55440'||url.pathname!=='/cyb_live_qa')
 throw Error('Isolated QA database required.');
const dir=path.resolve('.local-qa/live-provider/authorized-20261226-v2'),stateFile=path.join(dir,'state.json');
const save=s=>{fs.writeFileSync(stateFile+'.tmp',JSON.stringify(s),{mode:0o600});fs.renameSync(stateFile+'.tmp',stateFile);};
(async()=>{
 const db=new PrismaClient();let state=fs.existsSync(stateFile)?JSON.parse(fs.readFileSync(stateFile)):null;
 try{
  if(!state){
   const email='cyb-acceptance-v2-'+crypto.randomBytes(4).toString('hex')+'@example.test';
   const password=crypto.randomBytes(24).toString('base64url');
   const fixture=require('../../tests/fixtures/rich-merchant-catalogs.cjs').restaurant;
   await db.user.create({data:{email,fullName:'Synthetic acceptance reviewer',passwordHash:await argon2.hash(password),
    emailVerifiedAt:new Date(),role:'OWNER',subscriptions:{create:{plan:'BASIC',status:'ACTIVE',billingType:'ONE_TIME',trialEndsAt:new Date()}},
    termsConsents:{create:{termsVersion:'local-qa',privacyVersion:'local-qa'}},
    businesses:{create:{name:'Synthetic Cedar Table',slug:email.split('@')[0],category:'restaurant',
     settings:{syntheticQA:true,businessCatalog:fixture},website:{create:{}}}}}});
   state={email,password,requestId:crypto.randomUUID(),editId:crypto.randomUUID()};save(state);
  }
  const base='http://127.0.0.1:3006/api/v1';
  const login=await fetch(base+'/auth/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:state.email,password:state.password})});
  if(!login.ok)throw Error('Synthetic login failed '+login.status);
  const cookie=login.headers.getSetCookie().map(x=>x.split(';')[0]).join('; ');
  async function call(method,route,data){
   const r=await fetch(base+route,{method,headers:{cookie,'content-type':'application/json',...(route==='/websites/ai/jobs'?{'x-cyb-qa-run':'authorized-20261226-v2'}:{})},...(data?{body:JSON.stringify(data)}:{}),signal:AbortSignal.timeout(200000)});
   if(!r.ok)throw Error(route+' HTTP '+r.status);
   return r.json();
  }
  if(!state.submitted){
   state.submitted=true;save(state);
   await call('POST','/websites/ai/jobs',{mode:'builder',builderEngine:'flexible',businessType:'restaurant',
    websiteLanguage:'ar',businessName:'Synthetic Cedar Table',requestId:state.requestId,
    prompt:'أنشئ موقعاً لمطعم نباتي باللغة العربية مع القائمة وساعات العمل وطريقة التواصل. استخدم معلومات القائمة المقدمة فقط ولا تغير الأسعار.'});
  }
  let job;
  for(let i=0;i<180;i++){
   job=await call('GET','/websites/ai/jobs/'+state.requestId);
   if(['completed','needs-review'].includes(job.status))break;
   await new Promise(r=>setTimeout(r,3000));
  }
  state.status=job.status;save(state);
  if(job.status!=='completed')throw Error('Generation '+job.status+'; no redispatch.');
  const model=job.result.model;
  fs.writeFileSync(path.join(dir,'generation.json'),JSON.stringify(job.result),{mode:0o600});
  if(!state.editSubmitted){
   state.editSubmitted=true;save(state);
   const edited=await call('POST','/websites/ai/design',{mode:'modify',requestId:state.editId,model,
    prompt:'اجعل دعوة التواصل في الصفحة الرئيسية أوضح مع الحفاظ على بيانات القائمة والأسعار.'});
   fs.writeFileSync(path.join(dir,'edited.json'),JSON.stringify(edited),{mode:0o600});state.edited=true;save(state);
  }
  console.log(JSON.stringify({status:state.status,edited:!!state.edited,pages:model.pages?.length,language:model.language,
   visualReview:!!job.result.visualReview}));
 }finally{await db.$disconnect();}
})().catch(e=>{console.error(e.message);process.exitCode=1;});
