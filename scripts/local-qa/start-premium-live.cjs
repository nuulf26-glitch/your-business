// Isolated, bounded comparison service. Never connects to production.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {spawn}=require('node:child_process'),{DatabaseSync}=require('node:sqlite');
const {PrismaClient}=require('../../backend/node_modules/@prisma/client');
const root=path.resolve(__dirname,'../..'),dir=path.join(root,'.local-qa/live-provider/final-20261224-e');
const guardFile=path.join(dir,'budget-guard.json');
fs.mkdirSync(dir,{recursive:true,mode:0o700});
const children=[];
function stop(){for(const child of children)child.kill();process.exit();}
process.on('SIGINT',stop);process.on('SIGTERM',stop);
(async()=>{
  if(!fs.existsSync(path.join(dir,'accounts.json')))throw Error('Seed isolated accounts first.');
  const ledger=new DatabaseSync(path.join(root,'artifacts/visual-builder/budget.sqlite'),{readOnly:true});
  const rows=ledger.prepare("SELECT coalesce(max(id),0) id,coalesce(sum(CASE WHEN status='completed' AND actual IS NOT NULL THEN max(actual,0) ELSE reserved END),0) total FROM reservations").get();
  ledger.close();
  const db=new PrismaClient();
  const jobs=await db.websiteJobSpend.findMany({select:{settledMicros:true,reservedMicros:true}});
  await db.$disconnect();
  const jobTotal=jobs.reduce((s,j)=>s+(j.settledMicros??j.reservedMicros),0);
  if(!fs.existsSync(guardFile)){
    const guard={startId:Number(rows.id),providerBaseline:Number(rows.total),jobBaseline:jobTotal,maxMicros:8000000};
    // Full historical job and provider totals are retained, including overlap.
    if(guard.providerBaseline+guard.jobBaseline+128464+guard.maxMicros>27000000)throw Error('Insufficient conservative headroom.');
    fs.writeFileSync(guardFile,JSON.stringify(guard,null,2),{mode:0o600,flag:'wx'});
  }
  const guard=JSON.parse(fs.readFileSync(guardFile));
  if(guard.maxMicros!==8000000||!Number.isSafeInteger(guard.startId))throw Error('Invalid guard.');
  const token=crypto.randomBytes(32).toString('hex');
  const env={PATH:process.env.PATH,HOME:process.env.HOME,TMPDIR:process.env.TMPDIR||'/tmp',LC_ALL:'C',
    NODE_ENV:'test',PORT:'3005',DATABASE_URL:'postgresql://cyb_e2e@127.0.0.1:55440/cyb_live_qa',
    FRONTEND_ORIGIN:'http://127.0.0.1:4177,http://127.0.0.1:3005',PUBLIC_APP_URL:'http://127.0.0.1:4177',
    COOKIE_SAME_SITE:'lax',CYB_LOCAL_QA:'true',CYB_LOCAL_LIVE_QA:'true',CYB_ACCESS_MODE:'PAID_ONLY',
    CYB_FLEX_BUILDER_ENABLED:'true',CYB_FLEX_PROVIDER_MODE:'live',CYB_FLEX_LIVE_APPROVED:'true',
    CYB_AI_QA_MODEL:'gpt-5.4-mini-2026-03-17',CYB_LOCAL_QA_DESIGN_MODEL:'gpt-5.4-2026-03-05',CYB_LOCAL_QA_TABLET:'true',CYB_AI_QA_PROFILE:'flexible-4',
    SESSION_SECRET:crypto.randomBytes(32).toString('hex'),OPENAI_API_KEY:'staging-bridge-only',
    OPENAI_MODEL:'gpt-5.4-mini-2026-03-17',CYB_VISUAL_CORRECTION_ENABLED:'true',
    CYB_VISUAL_RENDERER_URL:'http://127.0.0.1:4789/render',CYB_VISUAL_RENDERER_TOKEN:token,
    CYB_VISUAL_PRIOR_EXPOSURE_MICROS:String(guard.providerBaseline+128464),
    CYB_VISUAL_BUDGET_MICROS:'27000000',CYB_LOCAL_QA_UNMIRRORED_HOLDS_MICROS:String(guard.jobBaseline+128464),
    CYB_LOCAL_QA_RUN_GUARD:guardFile,CYB_LOCAL_QA_DRY_RUN:(process.argv.includes('--dry-run')||
      fs.existsSync(path.join(root,'.local-qa/paid-generation-paused')))?'true':'false',
    // The shared QA capacity bucket includes historical conservative reservations.
    // The separate $8.00 ledger guard and $27 cumulative cap remain authoritative.
    CYB_VISUAL_OWNER_BUDGET_MICROS:'5000000',CYB_AI_DAILY_MICRO_USD:'200000000',
    // Read-only, loopback-only synthetic object store. These credentials have no external authority.
    S3_BUCKET:'cyb-qa-local',S3_REGION:'us-east-1',S3_ENDPOINT:'http://127.0.0.1:4792',
    S3_FORCE_PATH_STYLE:'true',S3_ACCESS_KEY_ID:'local-qa',S3_SECRET_ACCESS_KEY:'local-qa-only',
    CYB_VISUAL_RENDERER_PORT:'4789',CYB_CHROMIUM_PATH:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'};
  const log=fs.openSync(path.join(dir,'services.log'),'a',0o600);
  for(const args of [['scripts/local-qa/serve-premium-media.cjs'],['scripts/visual-builder/render-service.cjs'],
    ['--require','./scripts/local-qa/live-provider.cjs','-e',
      "require('./backend/dist/main').createApp().then(app=>app.listen(3005,'127.0.0.1')).catch(()=>process.exit(1))"]]){
    const child=spawn(process.execPath,args,{cwd:root,env,stdio:['ignore',log,log]});
    children.push(child);child.on('exit',stop);
  }
  console.log('Isolated folio comparison API starting on 127.0.0.1:3005, capped at $8.00.');
})().catch(e=>{console.error('Startup stopped:',e.message);process.exitCode=1;});
