// Starts an isolated real-provider test API alongside the existing mock dashboard.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {spawn,execFileSync}=require('node:child_process');
const {DatabaseSync}=require('node:sqlite');
const root=path.resolve(__dirname,'../..'),dir=path.join(root,'.local-qa/live-provider');
fs.mkdirSync(dir,{recursive:true,mode:0o700});
const ledger=new DatabaseSync(path.join(root,'artifacts/visual-builder/budget.sqlite'),{readOnly:true});
const baseline=Number(ledger.prepare("SELECT sum(CASE WHEN status='completed' AND actual IS NOT NULL THEN actual ELSE reserved END) n FROM reservations").get().n);
ledger.close();
const token=crypto.randomBytes(32).toString('hex');
const env={PATH:process.env.PATH,HOME:process.env.HOME,TMPDIR:process.env.TMPDIR||'/tmp',LC_ALL:'C',
 NODE_ENV:'test',PORT:'3003',DATABASE_URL:'postgresql://cyb_e2e@127.0.0.1:55440/cyb_live_qa',
 FRONTEND_ORIGIN:'http://127.0.0.1:4175',PUBLIC_APP_URL:'http://127.0.0.1:4175',
 COOKIE_SAME_SITE:'lax',CYB_LOCAL_QA:'true',CYB_LOCAL_LIVE_QA:'true',CYB_ACCESS_MODE:'PAID_ONLY',
 CYB_FLEX_BUILDER_ENABLED:'true',CYB_FLEX_PROVIDER_MODE:'live',CYB_FLEX_LIVE_APPROVED:'true',
 CYB_AI_QA_MODEL:'gpt-5.4-mini-2026-03-17',CYB_AI_QA_PROFILE:'flexible-4',
 SESSION_SECRET:crypto.randomBytes(32).toString('hex'),OPENAI_API_KEY:'staging-bridge-only',
 OPENAI_MODEL:'gpt-5.4-mini-2026-03-17',CYB_VISUAL_CORRECTION_ENABLED:'true',
 CYB_VISUAL_RENDERER_URL:'http://127.0.0.1:4782/render',CYB_VISUAL_RENDERER_TOKEN:token,
 CYB_VISUAL_PRIOR_EXPOSURE_MICROS:String(baseline),CYB_VISUAL_BUDGET_MICROS:'27000000',
 CYB_LOCAL_QA_UNMIRRORED_HOLDS_MICROS:'128464',
 CYB_VISUAL_OWNER_BUDGET_MICROS:'5000000',CYB_AI_DAILY_MICRO_USD:'50000000',CYB_VISUAL_RENDERER_PORT:'4782',
 CYB_CHROMIUM_PATH:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'};
const run=(cmd,args,cwd=root)=>execFileSync(cmd,args,{cwd,env,stdio:'pipe'});
const children=[];let stopping=false;
function stop(){if(stopping)return;stopping=true;for(const child of children)child.kill();process.exit();}
process.on('SIGINT',stop);process.on('SIGTERM',stop);
try{
 const exists=run('psql',['-h','127.0.0.1','-p','55440','-U','cyb_e2e','-d','postgres','-tAc',"SELECT 1 FROM pg_database WHERE datname='cyb_live_qa'"]).toString().trim();
 if(exists!=='1')run('createdb',['-h','127.0.0.1','-p','55440','-U','cyb_e2e','cyb_live_qa']);
 if(!process.argv.includes('--resume')){
  run(path.join(root,'backend/node_modules/.bin/prisma'),['migrate','deploy'],path.join(root,'backend'));
  run(process.execPath,['scripts/local-qa/seed-live.cjs']);
 }else if(exists!=='1'||!fs.existsSync(path.join(dir,'owners.json'))){
  throw Error('Existing isolated QA database and accounts required.');
 }
 const log=fs.openSync(path.join(dir,'services.log'),'a',0o600);
 const launch=(cmd,args)=>{const child=spawn(cmd,args,{cwd:root,env,stdio:['ignore',log,log]});children.push(child);child.on('exit',stop);};
 launch(process.execPath,['scripts/visual-builder/render-service.cjs']);
 launch(process.execPath,['--require','./scripts/local-qa/live-provider.cjs','-e',
  "require('./backend/dist/main').createApp().then(app=>app.listen(3003,'127.0.0.1')).catch(()=>process.exit(1))"]);
 launch(path.join(root,'node_modules/.bin/vite'),['--config','scripts/local-qa/vite.live.config.mjs']);
 console.log('Isolated live QA application starting at http://127.0.0.1:4175');
}catch{console.error('Isolated live QA startup failed.');stop();}
