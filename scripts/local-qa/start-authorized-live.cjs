// One isolated QA service for the owner's bounded 2026-12-26 validation.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {spawn}=require('node:child_process'),{DatabaseSync}=require('node:sqlite');
const root=path.resolve(__dirname,'../..'),dir=path.join(root,'.local-qa/live-provider/authorized-20261226-v2');
const children=[];let stopping=false;
function stop(code=0){if(stopping)return;stopping=true;for(const p of children)p.kill();process.exitCode=code;}
process.on('SIGTERM',()=>stop());process.on('SIGINT',()=>stop());
try{
 fs.mkdirSync(dir,{recursive:true,mode:0o700});
 const guardFile=path.join(dir,'authorization.json');
 // This launcher never creates or renews an owner authorization.
 if(!fs.existsSync(guardFile))throw Error('Existing owner authorization required.');
 const guard=JSON.parse(fs.readFileSync(guardFile));
 if(guard.startId!==623||guard.baseline!==24231914||guard.maxMicros!==2768086||Date.now()>=guard.expiresAt)
  throw Error('Authorization expired or invalid.');
 const db=new DatabaseSync(path.join(root,'artifacts/visual-builder/budget.sqlite'),{readOnly:true});
 const row=db.prepare("SELECT max(id) id,sum(CASE WHEN status='completed' AND actual IS NOT NULL THEN max(actual,0) ELSE reserved END) n FROM reservations").get();db.close();
 if(row.id!==623||row.n!==21565950)throw Error('Ledger changed. Reconcile before starting.');
 const token=crypto.randomBytes(32).toString('hex');
 const env={PATH:process.env.PATH,HOME:process.env.HOME,TMPDIR:process.env.TMPDIR||'/tmp',
  NODE_ENV:'test',PORT:'3006',DATABASE_URL:'postgresql://cyb_e2e@127.0.0.1:55440/cyb_live_qa',
  FRONTEND_ORIGIN:'http://127.0.0.1:3006',PUBLIC_APP_URL:'http://127.0.0.1:3006',COOKIE_SAME_SITE:'lax',
  CYB_LOCAL_QA:'true',CYB_LOCAL_LIVE_QA:'true',CYB_ACCESS_MODE:'PAID_ONLY',
  CYB_FLEX_BUILDER_ENABLED:'true',CYB_FLEX_PROVIDER_MODE:'live',CYB_FLEX_LIVE_APPROVED:'true',
  CYB_AI_QA_MODEL:'gpt-5.4-mini-2026-03-17',CYB_AI_QA_PROFILE:'flexible-4',
  SESSION_SECRET:crypto.randomBytes(32).toString('hex'),OPENAI_API_KEY:'staging-bridge-only',
  OPENAI_MODEL:'gpt-5.4-mini-2026-03-17',CYB_VISUAL_CORRECTION_ENABLED:'true',
  CYB_VISUAL_RENDERER_URL:'http://127.0.0.1:4793/render',CYB_VISUAL_RENDERER_TOKEN:token,
  CYB_VISUAL_PRIOR_EXPOSURE_MICROS:'15748897',CYB_VISUAL_BUDGET_MICROS:'27000000',
  CYB_VISUAL_OWNER_BUDGET_MICROS:'2768086',CYB_LOCAL_QA_UNMIRRORED_HOLDS_MICROS:'2665964',
  CYB_LOCAL_QA_AUTHORIZED_RUN:guardFile,CYB_AI_DAILY_MICRO_USD:'60000000',
  CYB_VISUAL_RENDERER_PORT:'4793',CYB_CHROMIUM_PATH:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'};
 const log=fs.openSync(path.join(dir,'services.log'),'a',0o600);
 for(const args of [['scripts/visual-builder/render-service.cjs'],['--require','./scripts/local-qa/live-provider.cjs','-e',
  "require('./backend/dist/main').createApp().then(app=>app.listen(3006,'127.0.0.1')).catch(()=>process.exit(1))"]]){
  const child=spawn(process.execPath,args,{cwd:root,env,stdio:['ignore',log,log]});
  children.push(child);child.on('exit',code=>stop(code||1));
 }
 console.log('Authorized isolated QA API listening on 127.0.0.1:3006 when ready.');
}catch(e){console.error(e.message);stop(1);}
