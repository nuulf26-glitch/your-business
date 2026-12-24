// Review changed, published synthetic QA sites. No production access or automatic retries.
// Prepare first. --run requires the isolated live-provider preload and its durable ledger.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {execFileSync}=require('node:child_process'),{DatabaseSync}=require('node:sqlite');
const url=new URL(process.env.DATABASE_URL||'postgresql://invalid');
if(process.env.NODE_ENV!=='test'||url.hostname!=='127.0.0.1'||url.pathname!=='/cyb_live_qa')
 throw Error('Isolated QA required.');
const live=process.argv.includes('--run'),refresh=process.argv.includes('--refresh-affected');
if(live&&(process.env.CYB_LOCAL_LIVE_QA!=='true'||process.env.OPENAI_API_KEY!=='staging-bridge-only'||
 globalThis.__CYB_CAPPED_LOCAL_PROVIDER__!==true))
 throw Error('The capped local provider bridge is required.');
const {PrismaClient}=require('../../backend/node_modules/@prisma/client'),db=new PrismaClient();
const {buildVisualReviewPayload}=require('../../backend/dist/visual-review-request');
const root=path.resolve('.local-qa/live-provider');
const ledger=new DatabaseSync('artifacts/visual-builder/budget.sqlite',{readOnly:true});
const cap=refresh?300_000:4_000_000,modelName='gpt-5.4-mini-2026-03-17';
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
function save(f,v){fs.writeFileSync(f+'.tmp',JSON.stringify(v,null,2),{mode:0o600});fs.renameSync(f+'.tmp',f);}
function maximum(body){
 const content=body.input.flatMap(m=>m.content||[]),images=content.filter(c=>c.type==='input_image').length;
 const bytes=Buffer.byteLength(JSON.stringify({...body,input:JSON.stringify(body.input).replace(/data:image\/[^"\s]+/g,'[image]')}),'utf8');
 return Math.ceil((bytes+4096+30000*images)*.75+body.max_output_tokens*4.5+10000);
}
(async()=>{
 try{
  const tasks=[];
  for(const [run,industry] of [['final-20261224-b','technology'],['final-20261224-b','fashion'],
    ['final-20261224-b','jewelry'],['final-20261224-c','restaurant']]){
   const accounts=read(path.join(root,run,'accounts.json'));
   const dir=path.join(root,run,industry),state=read(path.join(dir,'state.json'));
   if(!state.complete||state.slug!==run+'-'+industry)throw Error('Completed QA site required.');
   if(run==='final-20261224-b'&&read(path.join(dir,'replay/publish-checkpoint.json')).status!=='published')
    throw Error('Published replay required.');
   const business=await db.business.findFirst({where:{ownerId:accounts[industry].userId,slug:state.slug},
    include:{website:true,products:true}});
   if(business?.settings?.syntheticQA!==true||!business.website?.published)throw Error('Synthetic publication required.');
   const model=business.website.published,products=business.products.filter(p=>!['hidden','archived'].includes(p.data?.status))
    .map(p=>({...p.data,id:p.id,name:p.name}));
   const manifest=read(path.join(dir,'browser-current/manifest.json')).entries;
   const out=path.join(dir,'current-review');fs.mkdirSync(out,{recursive:true,mode:0o700});
   const productIds=[...new Set(manifest.filter(e=>e.key.startsWith('product-')&&e.width===1440)
    .map(e=>e.key.slice(8,-5)))].slice(0,2);
   const ids=[...model.pages.map(p=>p.id),...productIds.map(id=>'product:'+id)];
   for(let n=0;n<ids.length;n+=2){
    if(refresh&&(!['fashion','restaurant'].includes(industry)||n!==0))continue;
    const group=ids.slice(n,n+2),frames=[];
    for(const id of group)for(const [device,width] of [['desktop',1440],['mobile',390]]){
     const key=(id.startsWith('product:')?'product-'+id.slice(8):id)+'-'+width;
     const entry=manifest.find(e=>e.key===key);
     if(!entry||entry.violations.length||entry.brokenImages.length||entry.overflow)
       throw Error('Clean current screenshot required for '+industry+' '+key);
     const jpeg=path.join(out,key+'.jpg');
     const png=path.join(dir,'browser-current',entry.screenshot);
     if(fs.existsSync(jpeg)&&fs.statSync(png).mtimeMs>fs.statSync(jpeg).mtimeMs)fs.unlinkSync(jpeg);
     if(!fs.existsSync(jpeg))execFileSync('sips',['-s','format','jpeg','-s','formatOptions','82',png,'--out',jpeg],{stdio:'ignore'});
     frames.push({pageId:id,device,image:'data:image/jpeg;base64,'+fs.readFileSync(jpeg).toString('base64')});
    }
    const body=buildVisualReviewPayload(modelName,model,frames,products);
    const serialized=JSON.stringify(body);
    if(Buffer.byteLength(serialized)>12_000_000||body.max_output_tokens>8000)throw Error('Request bound exceeded.');
    tasks.push({industry,out,index:n/2,views:group,serialized,maximum:maximum(body)});
   }
  }
  const total=tasks.reduce((s,t)=>s+t.maximum,0);
  console.log(JSON.stringify({mode:live?'live':'prepare',batches:tasks.length,conservativeMaximumMicros:total,reviewCapMicros:cap}));
  if(total>cap)throw Error('Review exceeds its $4 sub-budget; no requests sent.');
  if(!live)return;
  for(const t of tasks){
    const file=path.join(t.out,'batch-'+t.index+(refresh?'-v2':'')+'.json'),digest=hash(t.serialized);
   const stage='authenticated-live-'+digest;
   if(fs.existsSync(file)){
    const prior=read(file);
    if(prior.digest!==digest)throw Error('Evidence changed; reconcile before spending.');
    if(prior.status==='completed')continue;
    const receipt=ledger.prepare('SELECT status,actual FROM reservations WHERE stage=? ORDER BY id DESC LIMIT 1').get(stage);
    const cached=path.join(root,digest+'.json');
    if(receipt?.status!=='completed'||!receipt.actual||!fs.existsSync(cached))
     throw Error('Prior review outcome uncertain; no redispatch.');
    const data=read(cached);
    if(data.model!==modelName||!data.usage)throw Error('Invalid cached receipt.');
    const result=JSON.parse(data.output_text||data.output?.flatMap(x=>x.content||[]).find(x=>x.type==='output_text')?.text);
    save(file,{status:'completed',digest,views:t.views,usage:data.usage,result,recovered:true});continue;
   }
   save(file,{status:'started',digest,views:t.views,maximum:t.maximum});
   // The bridge reserves atomically against the cumulative $27 cap before dispatch.
   const response=await fetch('https://api.openai.com/v1/responses',{method:'POST',body:t.serialized});
   if(!response.ok)throw Error('Review failed; no retry.');
   const data=await response.json();
   if(data.model!==modelName||!data.usage)throw Error('Unverified review; no retry.');
   const result=JSON.parse(data.output_text||data.output?.flatMap(x=>x.content||[]).find(x=>x.type==='output_text')?.text);
   save(file,{status:'completed',digest,views:t.views,maximum:t.maximum,usage:data.usage,result});
  }
  console.log('Current published QA reviews completed.');
 }finally{ledger.close();await db.$disconnect();if(live)globalThis.__CYB_CLOSE_LOCAL_PROVIDER__?.();}
})().catch(e=>{console.error('Published review stopped:',e.message);process.exitCode=1;});
