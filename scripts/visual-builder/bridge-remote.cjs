// Runs over authenticated SSH in the existing staging process environment.
// The credential never leaves Render.
const readline=require('node:readline');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const {createHash}=require('node:crypto');
const allowed=new Set(['gpt-5.4-2026-03-05','gpt-5.4-mini-2026-03-17','gpt-image-2.6-sunburst']);
const key=process.env.OPENAI_API_KEY;
if(process.env.RENDER_SERVICE_ID!=='srv-dbf7a6u7bikc73cevhjg'||!key){
 process.stdout.write(JSON.stringify({fatal:'Authorized staging environment unavailable.'})+'\n');process.exit(1);
}
const cache=path.join(os.tmpdir(),'cyb-visual-checkpoints-'+process.env.RENDER_SERVICE_ID);
fs.mkdirSync(cache,{recursive:true,mode:0o700});
const lines=readline.createInterface({input:process.stdin,crlfDelay:Infinity});
process.stdout.write(JSON.stringify({ready:true})+'\n');
(async()=>{
 for await(const line of lines){
  let req;
  try{
   if(line.length>16_000_000)throw Error();
   req=JSON.parse(line);
   const url=new URL(req.url);
   if(url.origin!=='https://api.openai.com'||url.search||url.hash)throw Error();
   const body=req.body?JSON.parse(req.body):null;
   // Read-only recovery. Never falls through to a provider request.
   if(['CHECKPOINT','CHECKPOINT_USAGE'].includes(req.method)&&['/v1/responses','/v1/images/generations'].includes(url.pathname)&&
      typeof body?.digest==='string'&&/^[a-f0-9]{64}$/.test(body.digest)){
    const saved=path.join(cache,body.digest+'.json');
    let result=fs.existsSync(saved)?JSON.parse(fs.readFileSync(saved,'utf8')):null;
    if(req.method==='CHECKPOINT_USAGE')result=result?{status:result.status,data:{usage:result.data?.usage,model:result.data?.model}}:
      {status:404,data:{pending:fs.existsSync(path.join(cache,body.digest+'.pending')),
        failure:fs.existsSync(path.join(cache,body.digest+'.failure.json'))?
          JSON.parse(fs.readFileSync(path.join(cache,body.digest+'.failure.json'),'utf8')):null}};
    process.stdout.write(JSON.stringify({id:req.id,status:result?200:404,
      data:result||{error:'Checkpoint unavailable.'}})+'\n');continue;
   }
   const get=req.method==='GET'&&url.pathname.startsWith('/v1/models/')&&allowed.has(url.pathname.slice(11));
   const post=req.method==='POST'&&['/v1/responses','/v1/images/generations'].includes(url.pathname)&&allowed.has(body?.model);
   if(!get&&!post)throw Error();
   if(post&&url.pathname==='/v1/responses'&&
      (!Number.isSafeInteger(body.max_output_tokens)||body.max_output_tokens>8000||body.tools))throw Error();
   if(post&&url.pathname==='/v1/images/generations'&&
      (body.model!=='gpt-image-2.6-sunburst'||body.n!==1||body.size!=='1024x1024'||body.quality!=='high'))throw Error();
   const digest=post?createHash('sha256').update(url.pathname+'\n'+req.body).digest('hex'):null;
   const file=digest?path.join(cache,digest+'.json'):null;
   const pending=digest?path.join(cache,digest+'.pending'):null;
   if(file&&fs.existsSync(file)){
    const saved=JSON.parse(fs.readFileSync(file,'utf8'));
    process.stdout.write(JSON.stringify({id:req.id,...saved})+'\n');continue;
   }
   if(pending){
    try{fs.writeFileSync(pending,'pending',{flag:'wx',mode:0o600});}
    catch{process.stdout.write(JSON.stringify({id:req.id,status:409,data:{error:'Prior request unresolved.'}})+'\n');continue;}
   }
   let response;
   try{response=await fetch(url,{method:req.method,headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
    ...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(180000)});}
   catch(error){
    if(file)fs.writeFileSync(file+'.failure.json',JSON.stringify({kind:'transport',name:error?.name||'Error'}),{mode:0o600});
    throw error;
   }
   const data=await response.json();
   if(file&&!response.ok){
    const safe=value=>typeof value==='string'&&/^[a-zA-Z0-9_.-]{1,100}$/.test(value)?value:null;
    fs.writeFileSync(file+'.failure.json',JSON.stringify({kind:'provider',status:response.status,
      code:safe(data.error?.code),param:safe(data.error?.param),type:safe(data.error?.type),
      requestId:safe(response.headers.get('x-request-id'))}),{mode:0o600});
   }
   if(file&&response.ok){
    const temporary=file+'.tmp';
    fs.writeFileSync(temporary,JSON.stringify({status:response.status,data}),{mode:0o600});
    fs.renameSync(temporary,file);
    fs.unlinkSync(pending);
   }
   // Never forward provider error bodies, which can include credential details.
   process.stdout.write(JSON.stringify({id:req.id,status:response.status,data:response.ok?data:{error:'Provider request failed.'}})+'\n');
  }catch{process.stdout.write(JSON.stringify({id:req?.id,status:503,data:{error:'Staging bridge request failed.'}})+'\n');}
 }
})().catch(()=>process.exit(1));
