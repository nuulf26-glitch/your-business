// One deliberate retry after the page-scoped edit was rejected by the safety validator.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const dir=path.resolve('.local-qa/live-provider/authorized-20261226-v2');
const state=JSON.parse(fs.readFileSync(path.join(dir,'state.json')));
const file=path.join(dir,'edit-retry-state.json');
const retry=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):{id:crypto.randomUUID(),submitted:false};
const save=()=>fs.writeFileSync(file,JSON.stringify(retry),{mode:0o600});
(async()=>{
 if(retry.submitted)throw Error('Retry already submitted. No redispatch.');
 const base='http://127.0.0.1:3006/api/v1';
 const login=await fetch(base+'/auth/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:state.email,password:state.password})});
 if(!login.ok)throw Error('Login failed.');
 const cookie=login.headers.getSetCookie().map(x=>x.split(';')[0]).join('; ');
 const model=JSON.parse(fs.readFileSync(path.join(dir,'generation.json'))).model;
 retry.submitted=true;save();
 const r=await fetch(base+'/websites/ai/design',{method:'POST',headers:{cookie,'content-type':'application/json'},
  body:JSON.stringify({mode:'modify',requestId:retry.id,model,
   prompt:'Change only the title of the contact section on the home page to "تواصل معنا". Do not change any other section or site style.'}),signal:AbortSignal.timeout(200000)});
 if(!r.ok){retry.status=r.status;save();throw Error('Edit rejected HTTP '+r.status+'; no redispatch.');}
 const result=await r.json();fs.writeFileSync(path.join(dir,'edited-retry.json'),JSON.stringify(result),{mode:0o600});
 retry.status=r.status;retry.completed=true;save();console.log('Narrow live edit completed.');
})().catch(e=>{console.error(e.message);process.exitCode=1;});
