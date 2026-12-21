// Runs over authenticated SSH in the existing staging process environment.
// The credential never leaves Render.
const readline=require('node:readline');
const allowed=new Set(['gpt-5.4-2026-03-05','gpt-5.4-mini-2026-03-17','gpt-image-2.6-sunburst']);
const key=process.env.OPENAI_API_KEY;
if(process.env.RENDER_SERVICE_ID!=='srv-dbf7a6u7bikc73cevhjg'||!key){
 process.stdout.write(JSON.stringify({fatal:'Authorized staging environment unavailable.'})+'\n');process.exit(1);
}
const lines=readline.createInterface({input:process.stdin,crlfDelay:Infinity});
(async()=>{
 for await(const line of lines){
  let req;
  try{
   if(line.length>16_000_000)throw Error();
   req=JSON.parse(line);
   const url=new URL(req.url);
   if(url.origin!=='https://api.openai.com'||url.search||url.hash)throw Error();
   const body=req.body?JSON.parse(req.body):null;
   const get=req.method==='GET'&&url.pathname.startsWith('/v1/models/')&&allowed.has(url.pathname.slice(11));
   const post=req.method==='POST'&&['/v1/responses','/v1/images/generations'].includes(url.pathname)&&allowed.has(body?.model);
   if(!get&&!post)throw Error();
   if(post&&url.pathname==='/v1/responses'&&
      (!Number.isSafeInteger(body.max_output_tokens)||body.max_output_tokens>8000||body.tools))throw Error();
   if(post&&url.pathname==='/v1/images/generations'&&
      (body.model!=='gpt-image-2.6-sunburst'||body.n!==1||body.size!=='1024x1024'||body.quality!=='high'))throw Error();
   const response=await fetch(url,{method:req.method,headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
    ...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(180000)});
   const data=await response.json();
   // Never forward provider error bodies, which can include credential details.
   process.stdout.write(JSON.stringify({id:req.id,status:response.status,data:response.ok?data:{error:'Provider request failed.'}})+'\n');
  }catch{process.stdout.write(JSON.stringify({id:req?.id,status:503,data:{error:'Staging bridge request failed.'}})+'\n');}
 }
})().catch(()=>process.exit(1));
