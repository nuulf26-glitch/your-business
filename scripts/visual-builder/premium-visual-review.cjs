// Review final replay screenshots in separate multimodal requests. No retries.
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('@playwright/test');
const {criteria}=require('./scorecard.cjs');
const {openLedger,estimateReservation,reserve,record}=require('./budget.cjs');
const {stagingBridge}=require('./staging-bridge.cjs');
const cases=require('../../tests/isolated-backend/premium-cases.cjs');
const root=path.resolve('artifacts/visual-builder/rich-live');
const run=fs.readFileSync(path.resolve('artifacts/visual-builder/premium-live/current-run'),'utf8').trim();
if(!/^[a-f0-9]{32}$/.test(run))throw Error('Invalid run.');
const live=process.argv.includes('--live');
const final=process.env.CYB_REVIEW_FINAL==='1';
const schema={type:'object',additionalProperties:false,required:['criteria','criticalFailures','limitations','corrections'],properties:{
 criteria:{type:'array',minItems:criteria.length,maxItems:criteria.length,items:{type:'object',additionalProperties:false,
 required:['name','score','evidence'],properties:{name:{type:'string',enum:criteria},score:{type:['number','null']},evidence:{type:'string'}}}},
 corrections:{type:'array',items:{type:'object',additionalProperties:false,required:['pageId','sectionId','action','reason'],
  properties:{pageId:{type:'string'},sectionId:{type:'string'},action:{type:'string',enum:['compact','normal','split','masthead','image-first']},reason:{type:'string'}}}},
 criticalFailures:{type:'array',items:{type:'string'}},limitations:{type:'string'}}};
async function main(){
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const tab=await browser.newPage(),db=openLedger(path.resolve('artifacts/visual-builder/budget.sqlite'));
 try{
  for(const c of cases){
   if(process.argv[3]&&process.argv[3]!==c.key)continue;
   if(final){
    const changes=JSON.parse(fs.readFileSync(path.join(root,run,'replay',c.key,'applied-corrections.json'),'utf8'));
    if(!changes.length)continue;
   }
   const dir=path.join(root,run,'replay',c.key),archive=path.join(root,run,c.key),ev=JSON.parse(fs.readFileSync(path.join(dir,'evidence.json'),'utf8'));
   if(!ev.pages?.length||ev.checks.some(x=>!x.pass))throw Error('Incomplete replay: '+c.key);
   const sheets=[];
   for(const device of ['desktop','mobile']){
    const files=ev.pages.filter(p=>p.device===device).map(p=>p.file);
    for(const file of ['product-first-'+device+'.png','product-last-'+device+'.png'])
     if(fs.existsSync(path.join(dir,file)))files.push(file);
    await tab.evaluate(count=>{
     const canvas=document.createElement('canvas');canvas.width=1440;canvas.height=Math.ceil(count/2)*850;
     const ctx=canvas.getContext('2d');ctx.fillStyle='#ddd';ctx.fillRect(0,0,canvas.width,canvas.height);
     window.reviewCanvas=canvas;
    },files.length);
    for(const [i,file] of files.entries()){
     const src='data:image/png;base64,'+fs.readFileSync(path.join(dir,file)).toString('base64');
     await tab.evaluate(async({src,i,file})=>{
      const im=new Image();im.src=src;await im.decode();
      const ctx=window.reviewCanvas.getContext('2d'),x=i%2*720,y=Math.floor(i/2)*850;
      ctx.fillStyle='#111';ctx.font='18px sans-serif';ctx.fillText(file,x+8,y+22);
      const scale=Math.min(708/im.width,812/im.height);ctx.drawImage(im,x+6,y+30,im.width*scale,im.height*scale);
     },{src,i,file});
    }
    const jpeg=await tab.evaluate(()=>window.reviewCanvas.toDataURL('image/jpeg',.87));
    fs.writeFileSync(path.join(archive,(final?'final-':'')+'review-'+device+'.jpg'),Buffer.from(jpeg.split(',')[1],'base64'));sheets.push(jpeg);
   }
   const output=path.join(archive,final?'final-visual-review.json':'visual-review.json');
   if(!live||fs.existsSync(output))continue;
   const stage='premium-'+run+(final?'-final':'')+'-review-'+c.key;
   if(db.prepare('SELECT id FROM reservations WHERE stage=?').get(stage))throw Error('Unresolved review reservation.');
   const model='gpt-5.4-2026-03-05';
   const body={model,reasoning:{effort:'low'},max_output_tokens:4000,
    instructions:'Review the complete website shown in labeled desktop and mobile contact sheets. Score each of the 13 criteria once. Use 6 for materially weak, 8 for polished with material gaps, 9 for excellent with minor gaps, 10 for exceptional. Cite concrete evidence. Use null when evidence cannot establish a criterion. Distinguish synthetic catalog content and illustrative imagery from merchant-authenticated facts. Do not infer accessibility or editing beyond supplied checks. Identify critical failures. Propose only meaningful safe visual corrections using existing page and section IDs. compact/normal set vertical spacing; split/masthead/image-first change a hero layout. Return no corrections when evidence is insufficient. Never propose factual content changes.',
    input:JSON.stringify({brief:c.brief,checks:ev.checks,
      structure:JSON.parse(fs.readFileSync(path.join(dir,'generated.json'),'utf8')).pages.map(p=>({id:p.id,title:p.title,sections:p.sections.map(s=>({id:s.id,type:s.type,title:s.title}))})),
      pages:ev.pages.filter(p=>p.device==='desktop').map(p=>({route:p.route,title:p.title,description:p.description,headings:p.headings,accessibility:p.accessibility}))}),
    text:{format:{type:'json_schema',name:'rich_review',strict:true,schema}}};
   const id=reserve(db,model,stage,estimateReservation(model,body,2));
   body.input=[{role:'user',content:[{type:'input_text',text:body.input},...sheets.map(image_url=>({type:'input_image',image_url,detail:'high'}))]}];
   const bridge=stagingBridge();
   try{
    const response=await bridge.fetch('https://api.openai.com/v1/responses',{method:'POST',body:JSON.stringify(body)});
    const data=await response.json();
    if(!response.ok||data.model!==model||data.status!=='completed'||!data.usage){record(db,id,model,data.usage,'provider-error');throw Error('Invalid review.');}
    record(db,id,model,data.usage,'completed');
    const result=JSON.parse(data.output_text||data.output?.flatMap(x=>x.content||[]).find(x=>x.type==='output_text')?.text);
    if(result.criteria.length!==13||new Set(result.criteria.map(x=>x.name)).size!==13||
     result.criteria.some(x=>!criteria.includes(x.name)||!x.evidence||(x.score!==null&&(!Number.isFinite(x.score)||x.score<0||x.score>10))))throw Error('Invalid scorecard.');
    fs.writeFileSync(output,JSON.stringify({reviewer:'Separate automated multimodal reviewer',model,...result},null,2));
    console.log(c.key+' review saved');
   }catch{
    if(db.prepare('SELECT status FROM reservations WHERE id=?').get(id).status==='reserved')record(db,id,model,null,'network-failure');
    throw Error('Review failed; no automatic retry.');
   }finally{bridge.close();}
  }
 }finally{db.close();await browser.close();}
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
