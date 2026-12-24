// Runs over authenticated SSH in the existing staging process environment.
// The credential never leaves Render.
const readline=require('node:readline');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const {createHash}=require('node:crypto');
const allowed=new Set(['gpt-5.4-2026-03-05','gpt-5.4-mini-2026-03-17','gpt-image-2.6-sunburst']);
const safeField=value=>typeof value==='string'&&/^[A-Za-z0-9_.-]{1,100}$/.test(value)?value:null;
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
   // Inspect only the named checkpoint's file metadata. This path never
   // contacts the provider and never returns request or response content.
   if(req.method==='CHECKPOINT_DIAGNOSTICS'&&url.pathname==='/v1/responses'&&
      typeof body?.digest==='string'&&/^[a-f0-9]{64}$/.test(body.digest)){
    const files=['.pending','.json','.json.tmp','.json.failure.json'].flatMap(suffix=>{
      const name=body.digest+suffix, full=path.join(cache,name);
      if(!fs.existsSync(full))return [];
      const stat=fs.statSync(full);
      let failure=null;
      if(suffix==='.json.failure.json'){
       const raw=JSON.parse(fs.readFileSync(full,'utf8'));
       const safe=v=>typeof v==='string'&&/^[a-zA-Z0-9_.-]{1,100}$/.test(v)?v:null;
       failure={kind:safe(raw.kind),name:safe(raw.name),status:Number.isInteger(raw.status)?raw.status:null,
         code:safe(raw.code),param:safe(raw.param),requestId:safe(raw.requestId)};
      }
      return [{suffix,bytes:stat.size,modifiedAt:stat.mtime.toISOString(),failure}];
    });
    process.stdout.write(JSON.stringify({id:req.id,status:200,data:{files}})+'\n');continue;
   }
   // Read-only metadata inspection. Never return prompts, images or credentials.
   if(req.method==='AUDIT'&&url.pathname==='/v1/responses'){
    const entries=fs.readdirSync(cache).filter(name=>/^[a-f0-9]{64}\.(json|pending|json\.failure\.json)$/.test(name))
      .map(name=>({name,mtime:fs.statSync(path.join(cache,name)).mtimeMs}))
      .sort((a,b)=>b.mtime-a.mtime).slice(0,60).map(entry=>{
       let saved;try{if(entry.name.endsWith('.json')&&!entry.name.endsWith('.failure.json'))
         saved=JSON.parse(fs.readFileSync(path.join(cache,entry.name),'utf8'));}catch{}
       return {digest:entry.name.slice(0,64),kind:entry.name.slice(65),mtime:entry.mtime,
        status:saved?.data?.status||null,model:saved?.data?.model||null,
        responseId:typeof saved?.data?.id==='string'&&/^resp_[a-zA-Z0-9]+$/.test(saved.data.id)?saved.data.id:null,
        usage:saved?.data?.usage?{input_tokens:saved.data.usage.input_tokens,output_tokens:saved.data.usage.output_tokens}:null};
      });
    process.stdout.write(JSON.stringify({id:req.id,status:200,data:{entries}})+'\n');continue;
   }
   // Read-only recovery. Never falls through to a provider request.
   if(['CHECKPOINT','CHECKPOINT_USAGE'].includes(req.method)&&['/v1/responses','/v1/images/generations'].includes(url.pathname)&&
      typeof body?.digest==='string'&&/^[a-f0-9]{64}$/.test(body.digest)){
    const saved=path.join(cache,body.digest+'.json');
    const result=fs.existsSync(saved)?JSON.parse(fs.readFileSync(saved,'utf8')):null;
    const failureFile=saved+'.failure.json';
    const raw=fs.existsSync(failureFile)?JSON.parse(fs.readFileSync(failureFile,'utf8')):null;
    const failure=raw?{kind:safeField(raw.kind),status:Number.isInteger(raw.status)?raw.status:null,
      code:safeField(raw.code),requestId:safeField(raw.requestId)}:null;
    const missing={pending:fs.existsSync(path.join(cache,body.digest+'.pending')),failure};
    if(req.method==='CHECKPOINT_USAGE'){
      // Preserve the successful envelope used by existing recovery scripts.
      const data=result?{status:result.status,data:{usage:result.data?.usage,model:result.data?.model}}:
        {status:404,data:missing,...missing};
      process.stdout.write(JSON.stringify({id:req.id,status:200,data})+'\n');continue;
    }
    process.stdout.write(JSON.stringify({id:req.id,status:result?200:404,
      data:result||{error:'Checkpoint unavailable.',...missing}})+'\n');continue;
   }
   // Validate input without generating a completion. Restrict this path to the
   // pinned staging model and return only bounded, redacted diagnostics.
   if(req.method==='COUNT_INPUT'&&url.pathname==='/v1/responses'&&
      body?.model==='gpt-5.4-mini-2026-03-17'&&Array.isArray(body.input)&&
      Buffer.byteLength(req.body)<12_000_000){
    const digest=createHash('sha256').update('count-input\n'+req.body).digest('hex');
    const marker=path.join(cache,digest+'.count-pending');
    try{fs.writeFileSync(marker,'pending',{flag:'wx',mode:0o600});}
    catch{process.stdout.write(JSON.stringify({id:req.id,status:409,data:{error:'Count already attempted.'}})+'\n');continue;}
    const response=await fetch('https://api.openai.com/v1/responses/input_tokens',{
      method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
      body:JSON.stringify({model:body.model,input:body.input,instructions:body.instructions,text:body.text}),
      signal:AbortSignal.timeout(180000)});
    const data=await response.json();
    const safe=value=>typeof value==='string'?value.replace(/(?:sk-|Bearer )[A-Za-z0-9_-]+/gi,'[redacted]')
      .replace(/data:image\/[^\s'"]+/gi,'[image]').replace(/[A-Za-z0-9+/_=-]{80,}/g,'[redacted]').slice(0,500):null;
    process.stdout.write(JSON.stringify({id:req.id,status:response.status,data:response.ok?
      {input_tokens:data.input_tokens}:{error:{message:safe(data.error?.message),type:safe(data.error?.type),
       code:safe(data.error?.code),param:safe(data.error?.param),requestId:safe(response.headers.get('x-request-id'))}}})+'\n');
    continue;
   }
   const get=req.method==='GET'&&url.pathname.startsWith('/v1/models/')&&allowed.has(url.pathname.slice(11));
   const post=req.method==='POST'&&['/v1/responses','/v1/images/generations'].includes(url.pathname)&&allowed.has(body?.model);
   if(!get&&!post)throw Error();
   if(post&&url.pathname==='/v1/responses'&&
      (!Number.isSafeInteger(body.max_output_tokens)||body.max_output_tokens>
       (body.model==='gpt-5.4-2026-03-05'?16000:8000)||body.tools)){
    process.stdout.write(JSON.stringify({id:req.id,status:400,data:{error:'Request rejected before dispatch.',
      providerFailure:{kind:'bridge-preflight'}}})+'\n');continue;
   }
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
   let data;
   try{data=await response.json();}
   catch{
    if(file)fs.writeFileSync(file+'.failure.json',JSON.stringify({kind:'unreadable-response',status:response.status}),{mode:0o600});
    process.stdout.write(JSON.stringify({id:req.id,status:503,data:{error:'Provider response could not be read.'}})+'\n');
    continue;
   }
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
   process.stdout.write(JSON.stringify({id:req.id,status:response.status,data:response.ok?data:{error:'Provider request failed.',providerFailure:{kind:'provider',status:response.status,code:safeField(data.error?.code),requestId:safeField(response.headers.get('x-request-id'))}}})+'\n');
  }catch{process.stdout.write(JSON.stringify({id:req?.id,status:503,data:{error:'Staging bridge request failed.'}})+'\n');}
 }
})().catch(()=>process.exit(1));
