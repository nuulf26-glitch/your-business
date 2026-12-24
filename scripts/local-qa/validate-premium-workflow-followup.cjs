// One targeted staging generation for the workflow-preview compiler fix.
// A submitted request is never redispatched, including after transport failure.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {request}=require('@playwright/test');
const root=path.resolve('.local-qa/live-provider/final-20261224-g');
const account=JSON.parse(fs.readFileSync(path.join(root,'accounts.json'))).technology;
const dir=path.join(root,'technology','followup');fs.mkdirSync(dir,{recursive:true,mode:0o700});
const file=path.join(dir,'state.json');
function save(name,value){const f=path.join(dir,name);fs.writeFileSync(f+'.tmp',JSON.stringify(value,null,2),{mode:0o600});fs.renameSync(f+'.tmp',f);}
(async()=>{
 const state=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):{requestId:crypto.randomUUID()};
 save('state.json',state);
 const api=await request.newContext({baseURL:'http://127.0.0.1:3005/api/v1/',timeout:65000});
 try{
  const login=await api.post('auth/login',{data:{email:account.email,password:account.password}});
  if(!login.ok())throw Error('Isolated login failed.');
  const headers={'x-cyb-qa-run':'final-20261224-g'};
  if(!state.submitted){
   state.submitted=true;save('state.json',state);
   try{
    const r=await api.post('websites/ai/jobs',{headers,data:{mode:'builder',builderEngine:'flexible',
     requestId:state.requestId,businessName:account.name,
     prompt:'Create a complete website for Relay Console, an operations reporting workspace. Explain the supplied reporting and approval workflows through product demonstrations. Include useful use cases, a plan comparison, integrations and a sales inquiry. Use the supplied business facts.'}});
    state.submitStatus=r.status();
   }catch{state.submitStatus='uncertain';}
   save('state.json',state);
  }
  let job;
  for(let i=0;i<900;i++){
   let r;try{r=await api.get('websites/ai/jobs/'+state.requestId,{headers});}
   catch{await new Promise(resolve=>setTimeout(resolve,3000));continue;}
   if(!r.ok())throw Error('Job lookup HTTP '+r.status()+'; no redispatch.');
   job=await r.json();state.status=job.status;save('state.json',state);
   if(['completed','needs-review'].includes(job.status))break;
   await new Promise(resolve=>setTimeout(resolve,3000));
  }
  if(job?.status!=='completed')throw Error('Job incomplete; no redispatch.');
  save('result.json',job.result);
  state.previews=job.result.model.pages.map(p=>({title:p.title,preview:!!p.sections.find(s=>s.type==='hero')?.interfacePreview}));
  save('state.json',state);
  console.log('Workflow follow-up completed',JSON.stringify(state.previews));
 }finally{await api.dispose();}
})().catch(e=>{console.error('Workflow follow-up stopped:',e.message);process.exitCode=1;});
