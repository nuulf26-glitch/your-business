// Run the integrated API on loopback inside the dedicated staging service.
// The public staging application and its environment remain unchanged.
const {spawn}=require('node:child_process');
const path=require('node:path');
const env=process.env;
const service='srv-dbf7a6u7bikc73cevhjg';
let db;try{db=new URL(env.DATABASE_URL)}catch{}
if(env.RENDER_SERVICE_ID!==service||env.NODE_ENV!=='staging'||db?.pathname!=='/getcyb_staging_db'||
 env.PUBLIC_APP_URL!=='https://getcyb-staging-web.onrender.com'||!env.OPENAI_API_KEY)
 throw Error('Dedicated staging service required.');
const childEnv={...env,PORT:'3107',CYB_FLEX_BUILDER_ENABLED:'true',CYB_FLEX_PROVIDER_MODE:'live',
 CYB_FLEX_LIVE_APPROVED:'true',CYB_AI_QA_PROFILE:'flexible-4',CYB_AI_QA_ENVIRONMENT:'staging',
 CYB_AI_QA_STAGING_SERVICE_ID:service,CYB_AI_QA_MAX_MICRO_USD:'660000',
 CYB_AI_QA_MODEL:'gpt-5.4-mini-2026-03-17',OPENAI_MODEL:'gpt-5.4-mini-2026-03-17',
 CYB_AI_QA_EMAIL:'cyb-ai-quality-flex-pr124-20261223@example.test',
 CYB_AI_QA_RUN_ID:'cyb-flex-pr124-20261223-v1',CYB_AI_QA_EXPIRES_AT:new Date(Date.now()+7200000).toISOString(),
 CYB_AI_IMAGES_ENABLED:'false',CYB_PLATFORM_BILLING_ENABLED:'false'};
for(const k of Object.keys(childEnv))if(/^(?:SMTP_|STRIPE_|TAP_|AWS_|S3_|FIREBASE_|NETLIFY_)/.test(k))delete childEnv[k];
if(process.argv.includes('--server')){
 Object.assign(process.env,childEnv);
 const realFetch=global.fetch;
 global.fetch=async(input,options)=>{
  const u=new URL(typeof input==='string'?input:input.url);
  if(!((u.origin==='https://api.openai.com'&&u.pathname.startsWith('/v1/'))||u.origin==='http://127.0.0.1:3107'))
   throw Error('External provider disabled.');
  const response=await realFetch(input,options);
  if(u.origin==='https://api.openai.com'&&u.pathname==='/v1/responses'){
   const body=JSON.parse(options.body),data=await response.clone().json().catch(()=>({}));
   const event={stage:body.text?.format?.name||'edit',http:response.status,model:data.model,status:data.status,
    usage:data.usage,output:data.output_text||data.output?.flatMap(x=>x.content||[]).find(x=>x.type==='output_text')?.text,
    errorCode:data.error?.code||data.error?.type};
   require('node:fs').appendFileSync(path.join(__dirname,'../provider-events.jsonl'),JSON.stringify(event)+'\n',{mode:0o600});
  }
  return response;
 };
 const {Logger}=require('@nestjs/common');Logger.overrideLogger(false);
 require('../dist/main').createApp().then(app=>app.listen(3107,'127.0.0.1')).catch(()=>process.exit(1));
}else{
 const approved=process.argv.includes('--approved-paid-run');
 const resume=process.argv.includes('--continue-remaining')?['--continue-remaining']:[];
 const server=spawn(process.execPath,[__filename,'--server'],{env:childEnv,stdio:'ignore'});
 const run=args=>new Promise((resolve,reject)=>{
  const p=spawn(process.execPath,[path.join(__dirname,'flexible-quality-pilot.cjs'),...args],{env:childEnv,stdio:'inherit'});
  p.on('exit',code=>code===0?resolve():reject(Error('Pilot process failed.')));
  p.on('error',reject);
 });
 (async()=>{
  try{
   let ready=false;
   for(let i=0;i<40;i++){
    try{const r=await fetch('http://127.0.0.1:3107/api/v1/health',{signal:AbortSignal.timeout(1000)});if(r.ok){ready=true;break;}}catch{}
    await new Promise(r=>setTimeout(r,500));
   }
   if(!ready)throw Error('Loopback staging API did not start.');
   await run(['--preflight',...resume]);
   if(approved)await run(['--approved-paid-run',...resume]);
  }finally{server.kill('SIGTERM');}
 })().catch(()=>{console.error('CYB_FLEX_LOOPBACK_STOPPED');process.exitCode=1;});
}
