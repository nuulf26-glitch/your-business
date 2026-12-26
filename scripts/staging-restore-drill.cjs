// Restore a local encrypted staging archive into a newly created loopback database.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'.local-qa/staging-recovery/daily');
const archive=path.resolve(process.argv[2]||'.');
if(path.dirname(archive)!==dir||!/^cyb-staging-[0-9TZ-]+-[a-f0-9]{6}\.cybpg$/.test(path.basename(archive))||!fs.statSync(archive).isFile())
 throw Error('Select a staging daily archive.');
const run=(cmd,args,env)=>execFileSync(cmd,args,{encoding:'utf8',env,stdio:['ignore','pipe','pipe']});
const baseEnv={PATH:'/opt/homebrew/opt/postgresql@16/bin:/usr/local/bin:/usr/bin:/bin',HOME:process.env.HOME,TMPDIR:process.env.TMPDIR||'/tmp'};
const key=run('/usr/bin/security',['find-generic-password','-a','cyb-staging-backup','-s','CYB staging daily backup v1','-w'],baseEnv).trim();
const db='cyb_staging_restore_'+crypto.randomBytes(6).toString('hex');
const env={...baseEnv,BACKUP_ENCRYPTION_KEY:key,DATABASE_URL:'postgresql://cyb_e2e@127.0.0.1:55440/'+db,CYB_RESTORE_CONFIRM_DATABASE:db,CYB_RESTORE_OMIT_PG_ATTVER:'true'};
let created=false;
try{
 run('createdb',['-h','127.0.0.1','-p','55440','-U','cyb_e2e',db],baseEnv);created=true;
 run(process.execPath,[path.join(root,'backend/scripts/postgres-recovery.mjs'),'restore',archive],env);
 const checks=run('psql',['-h','127.0.0.1','-p','55440','-U','cyb_e2e','-d',db,'-tAc',
  `SELECT (SELECT count(*) FROM "_prisma_migrations" WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL),
  to_regclass('public."User"') IS NOT NULL, to_regclass('public."Business"') IS NOT NULL,
  to_regclass('public."Website"') IS NOT NULL, to_regclass('public."Product"') IS NOT NULL`],baseEnv).trim();
 if(!/^\d+\|t\|t\|t\|t$/.test(checks))throw Error('Restore checks failed.');
 run('dropdb',['-h','127.0.0.1','-p','55440','-U','cyb_e2e',db],baseEnv);created=false;
 console.log(JSON.stringify({restored:true,migrations:Number(checks.split('|')[0]),coreTablesVerified:true,temporaryDatabaseRemoved:true}));
}catch(error){
 const message=String(error.stderr||'');
 const categories=['extension','permission','does not exist','already exists','unrecognized configuration','syntax error','version','connection','constraint','could not open','out of memory'].filter(x=>message.toLowerCase().includes(x));
 console.error(created?'Restore failed. Isolated target '+db+'.':'Restore setup failed.',JSON.stringify({categories,parameter:message.match(/unrecognized (?:configuration )?parameter ["']([a-z_]+)["']/i)?.[1],status:error.status,code:error.code,diagnostic:message.split('\n').filter(x=>/failed|error|fatal/i.test(x)&&!/detail|context|statement/i.test(x)).slice(0,2).map(x=>x.replace(/([\x27\x22]).*?\1/g,'[redacted]').slice(0,200))}));process.exitCode=1;
}
