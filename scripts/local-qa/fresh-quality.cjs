// Isolated QA only. Each new job is submitted once and its ID is persisted first.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {request}=require('@playwright/test');
const root=path.resolve('.local-qa/live-provider'),out=path.join(root,'fresh-quality');
const owners=JSON.parse(fs.readFileSync(path.join(root,'owners.json'),'utf8'));
const briefs={
 fashion:'Design a contemporary womenswear storefront for a city wardrobe. Lead with the collection, show garment details and size guidance, and give shoppers a clear path to the catalog. Use restrained editorial typography and an understated palette.',
 jewelry:'Create a refined jewelry studio storefront centered on the pieces in the catalog. Give materials and care their own clear destination, foreground product detail photography where available, and make commission inquiries easy to find.',
 restaurant:'Create a neighborhood dining website built around the supplied menu and visiting information. Organize dishes by category with readable prices and dietary details. Make table reservations easy to locate and keep the layout compact.',
 technology:'Create a software product website for operations teams. Explain the supplied workflows with concrete interface demonstrations, compare the actual plans, and connect integrations and use cases to an inquiry. Use a clear, compact interface aesthetic.'
};
fs.mkdirSync(out,{recursive:true,mode:0o700});
function save(file,v){const tmp=file+'.tmp';fs.writeFileSync(tmp,JSON.stringify(v,null,2),{mode:0o600});fs.renameSync(tmp,file);}
(async()=>{
 for(const [industry,prompt] of Object.entries(briefs)){
  const file=path.join(out,industry+'.json');
  const state=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{requestId:crypto.randomUUID(),submitted:false};
  save(file,state);
  const api=await request.newContext({baseURL:'http://127.0.0.1:4175/api/v1/',timeout:60000});
  try{
   const login=await api.post('auth/login',{data:owners[industry]});if(!login.ok())throw Error('Login failed');
   if(!state.submitted){
    state.submitted=true;save(file,state);
    const response=await api.post('websites/ai/jobs',{data:{mode:'builder',requestId:state.requestId,prompt,businessName:'QA '+industry}});
    state.submitStatus=response.status();save(file,state);
    if(!response.ok())throw Error('Submission returned '+response.status());
   }
   for(let i=0;i<360;i++){
    const response=await api.get('websites/ai/jobs/'+state.requestId);
    if(!response.ok())throw Error('Status unavailable '+response.status());
    const job=await response.json();state.status=job.status;
    if(job.status==='completed'){state.result=job.result;save(file,state);break;}
    save(file,state);
    if(job.status==='needs-review')break;
    await new Promise(r=>setTimeout(r,3000));
   }
   console.log(industry,state.status||'unknown');
  }catch(e){console.log(industry,'stopped',e.message.slice(0,100));}
  finally{await api.dispose();}
 }
})().catch(()=>{process.exitCode=1;});
