// Separate, blinded automated review of saved published screenshots. No generation or retries.
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('@playwright/test');
const {openLedger,estimateReservation,reserve,record}=require('./budget.cjs');
const {stagingBridge}=require('./staging-bridge.cjs');
const {criteria}=require('./scorecard.cjs');
const cases=require('../../tests/isolated-backend/commercial-live-cases.cjs');
const root=path.resolve('artifacts/visual-builder/commercial-live');
const run=fs.readFileSync(path.join(root,'current-run'),'utf8').trim();
if(!/^[a-f0-9]{32}$/.test(run))throw Error('Invalid run.');
const object=properties=>({type:'object',properties,required:Object.keys(properties),additionalProperties:false});
const schema=object({criteria:{type:'array',minItems:criteria.length,maxItems:criteria.length,
 items:object({name:{type:'string',enum:criteria},score:{type:['number','null']},evidence:{type:'string'}})},
 criticalFailures:{type:'array',items:{type:'string'}},limitations:{type:'string'}});
async function main(){
 const live=process.argv.includes('--live');
 const siteFilter=process.argv.find(a=>a.startsWith('--site='))?.slice(7);
 const revision=process.argv.includes('--revision=2')?'v2':'';
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const tab=await browser.newPage();
 const db=openLedger(path.resolve('artifacts/visual-builder/budget.sqlite'));
 const bridge=live?stagingBridge():null;
 try{
  for(const c of cases){
   if(siteFilter&&c.key!==siteFilter)continue;
   const dir=path.join(root,run,'replay',c.key),evFile=path.join(dir,'evidence.json');
   if(!fs.existsSync(evFile)){console.log(c.key,'no evidence');continue;}
   const ev=JSON.parse(fs.readFileSync(evFile,'utf8'));
   if(!ev.pages?.length){console.log(c.key,'no rendered evidence');continue;}
   const sheets=[];
   for(const device of ['desktop','mobile']){
    const files=ev.pages.filter(p=>p.device===device).map(p=>p.file);
    if(fs.existsSync(path.join(dir,'product-'+device+'.png')))files.push('product-'+device+'.png');
    const entries=files.map(f=>({label:f,src:'data:image/png;base64,'+fs.readFileSync(path.join(dir,f)).toString('base64')}));
    const jpeg=await tab.evaluate(async entries=>{
     const images=await Promise.all(entries.map(e=>new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=e.src;})));
     const canvas=document.createElement('canvas'),w=780,h=980;
     canvas.width=w*2;canvas.height=Math.ceil(images.length/2)*h;
     const ctx=canvas.getContext('2d');ctx.fillStyle='#e6e6e6';ctx.fillRect(0,0,canvas.width,canvas.height);
     images.forEach((im,i)=>{const x=(i%2)*w,y=Math.floor(i/2)*h;
      ctx.fillStyle='#111';ctx.font='20px sans-serif';ctx.fillText(entries[i].label,x+8,y+24);
      const scale=Math.min((w-12)/im.width,(h-40)/im.height);
      ctx.drawImage(im,x+6,y+34,im.width*scale,im.height*scale);
     });return canvas.toDataURL('image/jpeg',0.87);
    },entries);
    fs.writeFileSync(path.join(dir,'review-'+device+'.jpg'),Buffer.from(jpeg.split(',')[1],'base64'));
    sheets.push(jpeg);
   }
   if(!live){console.log(c.key,'sheets prepared');continue;}
   const stage='commercial-'+run+'-review-'+c.key+(revision?'-'+revision:''),model='gpt-5.4-2026-03-05';
   const output=path.join(dir,'automated-review'+(revision?'-'+revision:'')+'.json');
   if(fs.existsSync(output)){console.log(c.key,'review already saved');continue;}
   if(db.prepare('SELECT id FROM reservations WHERE stage=?').get(stage))throw Error('Unresolved review reservation.');
   const body={model,reasoning:{effort:'low'},max_output_tokens:4000,
    instructions:'Independently critique the complete published website shown in two labeled contact sheets, desktop and mobile. Include product detail when present. Score all 13 named criteria once. Use 6 for generic or materially weak, 8 for polished with material gaps, 9 for excellent with minor gaps, 10 only exceptional. Cite specific visible evidence and defects. Use null when evidence cannot establish a criterion. The sheets are scaled, so typography and accessibility may be uncertain. Editing and SEO require actual journey evidence; never infer them from appearance. Identify critical failures. Do not assume sample data is authentic.',
    input:JSON.stringify({brief:c.brief,checks:ev.checks,
     liveChecks:JSON.parse(fs.readFileSync(path.join(root,run,c.key,'evidence.json'),'utf8')).checks,
     followupChecks:['journey-only','detail-only','tech-only'].flatMap(kind=>{
      const f=path.join(root,run,kind,c.key,'evidence.json');return fs.existsSync(f)?JSON.parse(fs.readFileSync(f,'utf8')).checks:[];
     }),
     note:c.key==='restaurant'?'The original table availability failure used the wrong request kind. The corrected browser booking and reservation API checks are recorded in followupChecks. All catalog records are synthetic QA data.':ev.source||'Synthetic QA merchant records.',
     editAudit:JSON.parse(fs.readFileSync(path.join(root,run,c.key,'edit-audit.json'),'utf8')),
     pages:ev.pages.filter(p=>p.device==='desktop').map(p=>({route:p.route,title:p.title,description:p.description,overflow:p.overflow,accessibility:p.accessibility.map(a=>a.id),images:p.images.map(i=>i.loaded)})),errors:ev.errors}),
    text:{format:{type:'json_schema',name:'commercial_review',strict:true,schema}}};
   const id=reserve(db,model,stage,estimateReservation(model,body,2));
   body.input=[{role:'user',content:[{type:'input_text',text:body.input},...sheets.map(image_url=>({type:'input_image',image_url,detail:'high'}))]}];
   let r,d;
   try{r=await bridge.fetch('https://api.openai.com/v1/responses',{method:'POST',body:JSON.stringify(body)});d=await r.json();}
   catch{record(db,id,model,null,'network-failure');throw Error('Review failed; reservation retained.');}
   record(db,id,model,d.usage,r.ok&&d.model===model&&d.status==='completed'?'completed':'provider-error');
   if(!r.ok||d.model!==model||d.status!=='completed'||!d.usage)throw Error('Invalid review response.');
   const result=JSON.parse(d.output_text||d.output?.flatMap(x=>x.content||[]).find(x=>x.type==='output_text')?.text);
   if(result.criteria.length!==criteria.length||new Set(result.criteria.map(x=>x.name)).size!==criteria.length||
    result.criteria.some(x=>!criteria.includes(x.name)||!x.evidence||(x.score!==null&&(!Number.isFinite(x.score)||x.score<0||x.score>10))))throw Error('Invalid scorecard.');
   fs.writeFileSync(output,JSON.stringify({reviewer:'Separate automated multimodal reviewer',model,limitations:'No human acceptance. Scaled screenshots and automated checks only. '+result.limitations,...result},null,2));
   console.log(c.key,'review saved');
  }
 }finally{bridge?.close();db.close();await browser.close();}
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
