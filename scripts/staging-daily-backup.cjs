// Private operator-host route. Never run on a schedule until custody and costs are approved.
const fs=require('node:fs'),path=require('node:path'),net=require('node:net'),crypto=require('node:crypto');
const {spawn,spawnSync,execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),known=path.join(root,'ops/render-staging-known-hosts');
const service='srv-dbf7a6u7bikc73cevhjg',host='dpg-dbf77fgm7kps7381440g-a';
const ssh=['-o','BatchMode=yes','-o','UserKnownHostsFile='+known,'-o','GlobalKnownHostsFile=/dev/null',
 '-o','StrictHostKeyChecking=yes','-o','UpdateHostKeys=no'];
const target=service+'@ssh.frankfurt.render.com',port=55442;
const local=path.join(root,'.local-qa/staging-recovery/daily');
const daily=process.argv.includes('--daily'),restore=process.argv.includes('--verify-restore');
if(!daily&&!restore)throw Error('Select --verify-restore or --daily explicitly.');
if(daily&&process.env.CYB_STAGING_BACKUP_APPROVED!=='true')throw Error('Daily execution is not approved.');
const run=(cmd,args,options={})=>execFileSync(cmd,args,{encoding:'utf8',stdio:['ignore','pipe','pipe'],...options});
function copyDestination(){
 const dest=process.env.CYB_STAGING_BACKUP_COPY_DIR;
 if(!dest||!path.isAbsolute(dest)||!fs.existsSync(dest)||!fs.statSync(dest).isDirectory())
  throw Error('An approved mounted private copy directory is required.');
 if(!fs.lstatSync(dest).isDirectory() || (fs.statSync(dest).mode & 0o077)!==0)
  throw Error('The copy directory must be private and must not be a symlink.');
 if(fs.statSync(dest).dev===fs.statSync(local).dev)throw Error('Independent storage must be on a different filesystem.');
 return fs.realpathSync(dest);
}
function waitPort(){
 return new Promise((resolve,reject)=>{
  let attempts=0;const check=()=>{const socket=net.connect(port,'127.0.0.1');
   socket.once('connect',()=>{socket.destroy();resolve();});
   socket.once('error',()=>{if(++attempts>30)reject(Error('Private tunnel unavailable.'));else setTimeout(check,500);});};check();
 });
}
(async()=>{
 fs.mkdirSync(local,{recursive:true,mode:0o700});
 const lock=path.join(local,'.backup-lock');
 const lockFd=fs.openSync(lock,'wx',0o600);
 try {
 const dest=daily?copyDestination():null;
 const key=run('/usr/bin/security',['find-generic-password','-a','cyb-staging-backup','-s','CYB staging daily backup v1','-w']).trim();
 if(Buffer.from(key,'base64').length!==32)throw Error('Keychain key is invalid.');
 const remoteCode=`const u=new URL(process.env.DATABASE_URL||'');if(process.env.RENDER_SERVICE_ID!=='${service}'||process.env.PUBLIC_APP_URL!=='https://getcyb-staging-web.onrender.com'||u.hostname!=='${host}'||u.pathname!=='/getcyb_staging_db')process.exit(1);process.stdout.write(u.toString());`;
 const raw=run('ssh',[...ssh,target,'node -e '+JSON.stringify(remoteCode)]);
 const url=new URL(raw);if(url.hostname!==host||url.pathname!=='/getcyb_staging_db')throw Error('Staging target rejected.');
 url.searchParams.set('sslmode','require');
 const {validateStagingBackup}=await import('../backend/scripts/staging-backup-guard.mjs');
 validateStagingBackup({DATABASE_URL:url.toString(),BACKUP_ENCRYPTION_KEY:key});
 const tunnel=spawn('ssh',[...ssh,'-N','-o','ExitOnForwardFailure=yes','-L',
  '127.0.0.1:'+port+':'+host+':5432',target],{stdio:'ignore'});
 let exited=false;tunnel.on('exit',()=>{exited=true;});
 try{
  await waitPort();if(exited)throw Error('Tunnel failed.');
  url.hostname='127.0.0.1';url.port=String(port);
  const env={PATH:'/opt/homebrew/opt/postgresql@16/bin:/usr/local/bin:/usr/bin:/bin',HOME:process.env.HOME,
   TMPDIR:process.env.TMPDIR||'/tmp',DATABASE_URL:url.toString(),BACKUP_ENCRYPTION_KEY:key};
  const name='cyb-staging-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+crypto.randomBytes(3).toString('hex')+'.cybpg';
  const archive=path.join(local,name),tool=path.join(root,'backend/scripts/postgres-recovery.mjs');
  const execute=(args,e=env)=>run(process.execPath,[tool,...args],{env:e});
  execute(['backup',archive]);execute(['verify',archive]);
  const sha=crypto.createHash('sha256').update(fs.readFileSync(archive)).digest('hex');
  if(dest){
   const copy=path.join(dest,name);fs.copyFileSync(archive,copy,fs.constants.COPYFILE_EXCL);fs.chmodSync(copy,0o600);
   if(crypto.createHash('sha256').update(fs.readFileSync(copy)).digest('hex')!==sha)throw Error('Copy checksum mismatch.');
   const manifest={archive:name,sha256:sha,createdAt:new Date().toISOString(),keyVersion:'v1'};
   for(const folder of [local,dest])
    fs.writeFileSync(path.join(folder,name+'.json'),JSON.stringify(manifest),{mode:0o600,flag:'wx'});
   // Only prune our verified, paired archives after a new independent copy succeeds.
   for(const entry of fs.readdirSync(local)){
    if(!/^cyb-staging-[0-9TZ-]+-[a-f0-9]{6}\.cybpg\.json$/.test(entry))continue;
    const manifestPath=path.join(local,entry),otherManifest=path.join(dest,entry);
    if(!fs.existsSync(otherManifest))continue;
    const m=JSON.parse(fs.readFileSync(manifestPath,'utf8'));
    if(m.archive+'.json'!==entry||m.keyVersion!=='v1'||!Number.isFinite(Date.parse(m.createdAt))||
       Date.now()-Date.parse(m.createdAt)<7*86400000||
       fs.readFileSync(manifestPath,'utf8')!==fs.readFileSync(otherManifest,'utf8'))continue;
    const files=[path.join(local,m.archive),path.join(dest,m.archive)];
    if(files.some(f=>!fs.lstatSync(f).isFile()||crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')!==m.sha256))continue;
    for(const f of files)fs.unlinkSync(f);
    fs.unlinkSync(manifestPath);fs.unlinkSync(otherManifest);
   }
  }
  console.log(JSON.stringify({archive:name,sha256:sha,independentCopy:!!dest,verified:true}));
 }finally{tunnel.kill('SIGTERM');}
 }finally{fs.closeSync(lockFd);fs.unlinkSync(lock);}
})().catch(()=>{console.error('Staging backup stopped. Inspect the private operator configuration.');process.exitCode=1;});
