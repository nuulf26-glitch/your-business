// Isolated staging only. Never accepts live providers or an arbitrary database.
const {randomBytes,timingSafeEqual}=require('node:crypto');
const {spawnSync}=require('node:child_process');
const path=require('node:path');
const url=new URL(process.env.DATABASE_URL||'postgresql://invalid');
const local=['127.0.0.1','localhost'].includes(url.hostname);
if(process.env.CYB_COMMERCIAL_QA!=='true' || url.pathname!=='/cyb_commercial_qa' ||
   !(process.env.RENDER_SERVICE_NAME?.startsWith('cyb-commercial-qa-') || (local&&process.env.CYB_LOCAL_QA==='true')) ||
   !process.env.CYB_QA_ACCESS || process.env.CYB_QA_ACCESS.length<32)
  throw new Error('Isolated commercial QA configuration required.');
const origin=process.env.RENDER_EXTERNAL_URL || 'http://127.0.0.1:'+String(process.env.PORT||3001);
Object.assign(process.env,{
  NODE_ENV:'test',CYB_FLEX_BUILDER_ENABLED:'true',CYB_FLEX_PROVIDER_MODE:'mock',PUBLIC_APP_URL:origin,FRONTEND_ORIGIN:origin,COOKIE_SAME_SITE:'lax',
  OPENAI_API_KEY:'isolated-ai-fixture',OPENAI_MODEL:'gpt-5.4-mini-2026-03-17',
  CYB_PLATFORM_BILLING_ENABLED:'true',CYB_PLATFORM_BILLING_MODE:'test',
  CYB_PLATFORM_STRIPE_SECRET_KEY:'sk_test_fixture',CYB_PLATFORM_STRIPE_WEBHOOK_SECRET:'whsec_fixture',
  SMTP_HOST:'',STRIPE_SECRET_KEY:'',GOOGLE_CLIENT_ID:''
});
for(const key of Object.keys(process.env)) if(/^(?:AWS_|FIREBASE_|NETLIFY_|S3_|TAP_|SMTP_)/.test(key)) delete process.env[key];
const migration=spawnSync(process.execPath,[require.resolve('prisma/build/index.js'),'migrate','deploy'],{
  cwd:path.join(__dirname,'..'),env:process.env,encoding:'utf8',maxBuffer:4*1024*1024
});
if(migration.status!==0) throw new Error('Isolated QA migration failed.');
const originalFetch=global.fetch;
const sessions=new Map();
const {createHash}=require('node:crypto');
const json=value=>new Response(JSON.stringify(value),{headers:{'content-type':'application/json'}});
global.fetch=async (input,options={})=>{
  const target=String(input);
  if(target==='https://api.openai.com/v1/responses') {
    const request=JSON.parse(options.body);
    if(request.model!=='gpt-5.4-mini-2026-03-17') throw Error('Unexpected model');
    if(['cyb_flexible_draft','cyb_flexible_layout'].includes(request.text?.format?.name)){
      const stage=request.text.format.name==='cyb_flexible_draft'?'draft':'layout';
      const input=JSON.parse(request.input);
      const output=require('../dist/flexible-staging.js').flexibleMockProvider(stage,input);
      return json({status:'completed',model:request.model,output_text:JSON.stringify(output)});
    }
    const modify=String(request.input).includes('Existing editable website JSON');
    let layoutEdit;
    if(modify && String(request.input).includes('Change the selected layout gap')) {
      const model=JSON.parse(String(request.input).split('Existing editable website JSON:\n')[1].split('\n\nUser request:')[0]);
      const group=model.pages[0].sections.find(s=>s.layoutSpec);
      if(!group)throw Error('Missing fixture layout');
      layoutEdit={operations:[{type:'update_section',pageId:model.pages[0].id,sectionId:group.id,fields:{layoutSpec:{...group.layoutSpec,gap:'tight'}}}]};
    }
    const output=layoutEdit|| (modify?{operations:[{type:'site_style',fields:{primaryColor:'#243b53'}}]}:{
      industry:'jewelry',features:{commerce:true,booking:true,menu:false,portfolio:false},
      palette:{primaryColor:'#76552d',backgroundColor:'#faf4e7',textColor:'#222222',headingFont:'Georgia',bodyFont:'Arial'},
      design:{composition:'gallery',heroVariant:'framed',sectionVariant:'standard',density:'comfortable',artDirection:'illustration'},
      journey:{heading:'Prepare a commission inquiry',intro:'Describe your design before contacting the studio.',steps:[
        {name:'Describe the piece',description:'Share the details of your design idea.'},
        {name:'Ask about a discussion',description:'Contact the studio with your questions.'}]},
      extraPages:[],
      pages:{home:{heading:'Bespoke gold jewelry',intro:'Explore custom gold jewelry commissions.',blocks:['about','offering','contact'],
        previews:{about:{heading:'Meet the studio',intro:'Read about the design approach.'},
          offering:{heading:'Commission a piece',intro:'Explore the commission inquiry.'},
          contact:{heading:'Discuss a design',intro:'Send your design questions.'}}},
      about:{heading:'Our approach',intro:'Discuss the details of your commission.'},
      offering:{heading:'Jewelry collection',intro:'Browse the collection when available.',highlights:[]},
      contact:{heading:'Contact the studio',intro:'Send your questions about commissions.'},
      booking:{heading:'Booking',intro:'Ask about availability.'},menu:{heading:'Menu',intro:''},
      portfolio:{heading:'Work',intro:''},faq:{heading:'Questions',items:[]}}
    });
    return json({status:'completed',model:request.model,output_text:JSON.stringify(output)});
  }
  if(target.startsWith('https://api.stripe.com/v1/')) {
    const route=target.slice('https://api.stripe.com/v1'.length);
    if(route==='/checkout/sessions'&&options.method==='POST') {
      const f=new URLSearchParams(options.body), user=f.get('metadata[userId]'),plan=f.get('metadata[plan]');
      const id='cs_test_'+createHash('sha256').update(user+plan).digest('hex').slice(0,20);
      const customer='cus_'+id, subscription=plan==='MONTHLY'?'sub_'+id:null;
      sessions.set('/checkout/sessions/'+id,{id,url:origin+'/qa-checkout/'+id,livemode:false,payment_status:'paid',
        currency:'usd',amount_total:plan==='MONTHLY'?2000:24600,client_reference_id:user,customer,subscription,
        mode:plan==='MONTHLY'?'subscription':'payment',status:'open',metadata:{userId:user,plan,intent:'CYB_PLATFORM_V2'}});
      if(subscription) sessions.set('/subscriptions/'+subscription,{id:subscription,status:'active',customer,
        current_period_end:Math.floor(Date.now()/1000)+86400,metadata:{userId:user,intent:'CYB_PLATFORM_V2'}});
      return json(sessions.get('/checkout/sessions/'+id));
    }
    if(route.startsWith('/checkout/sessions/')||route.startsWith('/subscriptions/')) {
      const result=sessions.get(route);
      if(result) return json(result);
    }
    throw Error('Unexpected fixture billing request');
  }
  if(new URL(target).origin===origin && ['127.0.0.1','localhost'].includes(new URL(target).hostname)) return originalFetch(input,options);
  throw Error('External provider access is disabled in commercial QA.');
};
const equal=(a,b)=>{const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y);};
async function seedBrowserOwner(){
  const {PrismaClient}=require('@prisma/client');
  const argon2=require('argon2');
  const {createHmac}=require('node:crypto');
  const password=createHmac('sha256',process.env.CYB_QA_ACCESS).update('cyb-commercial-qa-browser').digest('hex');
  const db=new PrismaClient();
  try{
    const hash=await argon2.hash(password);
    const user=await db.user.upsert({where:{email:'browser-owner@example.test'},
      update:{passwordHash:hash},create:{email:'browser-owner@example.test',fullName:'Synthetic Browser Owner',
        passwordHash:hash,role:'OWNER',emailVerifiedAt:new Date()}});
    await db.subscription.upsert({where:{userId:user.id},update:{},create:{userId:user.id,plan:'BASIC',
      status:'ACTIVE',billingType:'ONE_TIME',trialEndsAt:new Date()}});
    const business=await db.business.upsert({where:{slug:'cyb-qa-browser-jewelry'},update:{},
      create:{ownerId:user.id,name:'Synthetic Browser Jewelry',slug:'cyb-qa-browser-jewelry',category:'jewelry',
        website:{create:{draft:{}}}}});
    if(business.ownerId!==user.id)throw Error('Unexpected QA business owner');
  }finally{await db.$disconnect();}
}
let hostedAcceptance='not-run';
async function main(){
  await seedBrowserOwner();
  const {createApp}=require('../dist/main.js');
  const app=await createApp(), server=app.getHttpAdapter().getInstance();
  server.set('trust proxy',1);
  const express=require('express');
  const dist=path.resolve(__dirname,'../../dist');
  // This read-only route contains only synthetic, build-time examples. It has no
  // access to accounts, the database, or the protected application routes.
  server.use('/qa-design',express.static(path.join(dist,'qa-design'),{index:'index.html',fallthrough:false,
    setHeaders:res=>res.setHeader('X-Robots-Tag','noindex, nofollow')}));
  server.use((req,res,next)=>{
    if(req.path==='/qa-health')return res.status(200).json({ok:hostedAcceptance!=='failed',environment:'commercial-qa',acceptance:hostedAcceptance});
    const expected='Basic '+Buffer.from('qa:'+process.env.CYB_QA_ACCESS).toString('base64');
    if(!equal(req.headers.authorization||'',expected)) {
      res.set('WWW-Authenticate','Basic realm="CYB isolated QA"');
      return res.status(401).send('Authentication required');
    }
    next();
  });
  server.use(express.static(dist,{index:false}));
  server.use((req,res,next)=>req.method==='GET'&&!req.path.startsWith('/api/')?res.sendFile(path.join(dist,'index.html')):next());
  await app.init();
  app.enableShutdownHooks();
  await app.listen(Number(process.env.PORT||3001),'0.0.0.0');
  if(process.env.CYB_QA_RUN_TESTS==='true' || process.env.RENDER_SERVICE_ID==='srv-dck26tegekts739ntljg') {
    hostedAcceptance='running';
    try {
      const result=await require('../../tests/isolated-backend/commercial-lifecycle.cjs').run({origin,access:process.env.CYB_QA_ACCESS,fetch:originalFetch});
      hostedAcceptance=result.passed?'passed':'failed';
      console.info('Commercial QA acceptance:',JSON.stringify(result));
    } catch {
      hostedAcceptance='failed';
      console.error('Isolated hosted acceptance failed. Check the local QA lifecycle tests.');
      if(process.env.CYB_QA_RUN_TESTS==='true') throw Error('Isolated QA acceptance failed.');
    }
  }
}
main().catch(error=>{const message=String(error?.message||''); console.error('Commercial QA startup or acceptance failed.', /^[A-Za-z0-9 /:_-]+ (?:failed with [0-9]+)$/.test(message)?message:'Check isolated QA diagnostics.');process.exit(1);});
