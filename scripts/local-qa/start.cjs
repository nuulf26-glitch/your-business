// Persistent, loopback-only QA stack. No production credentials are loaded.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {spawn,execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'../..'), dir=path.join(root,'.local-qa');
fs.mkdirSync(dir,{recursive:true,mode:0o700});
const credentialsFile=path.join(dir,'credentials.json');
if(!fs.existsSync(credentialsFile))fs.writeFileSync(credentialsFile,JSON.stringify({
 email:'local-builder@example.test',password:crypto.randomBytes(24).toString('base64url'),
 secondPassword:crypto.randomBytes(24).toString('base64url'),sessionSecret:crypto.randomBytes(32).toString('hex')
}),{mode:0o600,flag:'wx'});
const credentials=JSON.parse(fs.readFileSync(credentialsFile,'utf8'));
const env={PATH:process.env.PATH,HOME:process.env.HOME,TMPDIR:process.env.TMPDIR||'/tmp',
 LC_ALL:'C',NODE_ENV:'test',PORT:'3002',DATABASE_URL:'postgresql://cyb_e2e@127.0.0.1:55440/cyb_e2e',
 FRONTEND_ORIGIN:'http://127.0.0.1:4174',PUBLIC_APP_URL:'http://127.0.0.1:4174',
 COOKIE_SAME_SITE:'lax',CYB_LOCAL_QA:'true',CYB_TEST_THROTTLE_DB:'1',CYB_ACCESS_MODE:'PAID_ONLY',
 CYB_FLEX_BUILDER_ENABLED:'true',CYB_FLEX_PROVIDER_MODE:'mock',OPENAI_API_KEY:'isolated-ai-fixture',
 OPENAI_MODEL:'gpt-5.4-mini-2026-03-17',CYB_LOCAL_MAIL_INBOX:path.join(dir,'inbox'),
 SESSION_SECRET:credentials.sessionSecret,E2E_TEST_EMAIL:credentials.email,E2E_TEST_PASSWORD:credentials.password,
 E2E_SECOND_TEST_EMAIL:'local-builder-b@example.test',E2E_SECOND_TEST_PASSWORD:credentials.secondPassword,
 E2E_STORE_SLUG:'local-builder'};
const run=(cmd,args,cwd=root)=>execFileSync(cmd,args,{cwd,env,stdio:'pipe'});
const pg=path.join(dir,'pg');
let pgStarted=false;const children=[];
function stop(){
 for(const child of children)child.kill();
 if(pgStarted){try{run('pg_ctl',['-D',pg,'-m','fast','-w','stop']);}catch{}}
 process.exit();
}
process.on('SIGINT',stop);process.on('SIGTERM',stop);
try{
 if(!fs.existsSync(path.join(pg,'PG_VERSION')))run('initdb',['-D',pg,'-U','cyb_e2e','--auth=trust','--no-locale','-E','UTF8']);
 run('pg_ctl',['-D',pg,'-l',path.join(dir,'postgres.log'),'-o','-h 127.0.0.1 -p 55440 -k '+dir,'-w','start']);pgStarted=true;
 const exists=run('psql',['-h','127.0.0.1','-p','55440','-U','cyb_e2e','-d','postgres','-tAc',"SELECT 1 FROM pg_database WHERE datname='cyb_e2e'"]).toString().trim();
 if(exists!=='1')run('createdb',['-h','127.0.0.1','-p','55440','-U','cyb_e2e','cyb_e2e']);
 run(path.join(root,'backend/node_modules/.bin/prisma'),['migrate','deploy'],path.join(root,'backend'));
 const seeded=run('psql',['-h','127.0.0.1','-p','55440','-U','cyb_e2e','-d','cyb_e2e','-tAc',
   "SELECT count(*) FROM \"User\" WHERE email='local-builder@example.test'"]).toString().trim();
 if(seeded==='0')run(process.execPath,['tests/isolated-backend/seed.cjs']);
 const log=fs.openSync(path.join(dir,'services.log'),'a',0o600);
 const api=spawn(process.execPath,['--require','./tests/isolated-backend/ai-provider.cjs','-e',
  "require('./backend/dist/main').createApp().then(app=>app.listen(3002,'127.0.0.1')).catch(()=>process.exit(1))"],{cwd:root,env,stdio:['ignore',log,log]});
 const web=spawn(path.join(root,'node_modules/.bin/vite'),['--config','scripts/local-qa/vite.config.mjs'],{cwd:root,env,stdio:['ignore',log,log]});
 children.push(api,web);
 for(const child of children)child.on('exit',()=>stop());
 console.log('Local QA dashboard starting at http://127.0.0.1:4174/dashboard');
}catch(error){console.error('Local QA startup failed. Check local ports and private QA directory.');if(pgStarted)stop();process.exitCode=1;}
