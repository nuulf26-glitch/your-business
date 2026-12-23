// One controlled review and, only after a correction, one reassessment.
// No automatic retries. Reusing the pilot ID is prohibited by the ledger.
const fs=require('node:fs'),path=require('node:path');
const {runVisualCorrection,VISUAL_CRITERIA}=require('../../backend/dist/visual-correction-pipeline');
const {openLedger,reserve,record}=require('./budget.cjs');
const {stagingBridge}=require('./staging-bridge.cjs');
const db=openLedger(path.resolve('artifacts/visual-builder/budget.sqlite'));
const model='gpt-5.4-mini-2026-03-17',pilot='visual-product-pilot-20261224';
const dir=path.resolve('artifacts/visual-builder/visual-product-pilot');fs.mkdirSync(dir,{recursive:true});
const site={brandName:'Northline Studio',language:'en',designSystem:'editorial-v1',designProfile:'objects',
 primaryColor:'#342a26',backgroundColor:'#f6f0e9',textColor:'#211b17',
 pages:[{id:'home',slug:'',title:'Home',sections:[{id:'hero',type:'hero',title:'Objects in silver',body:'Explore the studio collection.'}]},
 {id:'collection',slug:'collection',title:'Collection',sections:[{id:'intro',type:'about',title:'The collection',body:'A study of form and material.'}]}]};
site.sections=site.pages[0].sections;
const products=[{id:'ring',name:'Silver band',category:'Rings',sellingPrice:90,stock:5,
 description:'A simple silver band.',imageUrl:'/images/editorial/ring-detail.jpg',productDetails:{material:'Silver',dimensions:'4 mm'}}];
let round=0;
async function render(model){
 const response=await fetch('http://127.0.0.1:4781/render',{method:'POST',headers:{
  authorization:'Bearer '+process.env.CYB_VISUAL_RENDERER_TOKEN,'content-type':'application/json'},body:JSON.stringify({model,products})});
 if(!response.ok)throw Error('Local renderer failed');
 const {frames}=await response.json();round++;
 for(const f of frames)fs.writeFileSync(path.join(dir,round+'-'+f.pageId.replace(':','-')+'-'+f.device+'.png'),Buffer.from(f.image.split(',')[1],'base64'));
 return frames;
}
async function review(frames,model){
 const stage=pilot+'-review-'+round;
 const body={model:modelName(),max_output_tokens:2500,text:{format:{type:'json_object'}},
   instructions:'Review the supplied synthetic website screenshots. Return JSON with findings, criteria (name, score, evidence), and corrections. Criteria names: '+VISUAL_CRITERIA.join(', ')+'. Use null for unverified criteria. Corrections use pageId, sectionId, action, reason, anchorId, layout. Allowed actions compact, normal, split, masthead, image-first, responsive-compact, move-before, move-after, product-layout. Product layout choices split, gallery-first, stacked. Preserve facts.',
   input:[{role:'user',content:[{type:'input_text',text:JSON.stringify(model)},...frames.flatMap(f=>[
    {type:'input_text',text:f.pageId+' '+f.device},{type:'input_image',image_url:f.image,detail:'low'}])]}]};
 if(process.argv.includes('--checkpoint-only')){
  const digest=require('node:crypto').createHash('sha256').update('/v1/responses\n'+JSON.stringify(body)).digest('hex');
  const bridge=stagingBridge();
  try{
   const response=await bridge.fetch('https://api.openai.com/v1/responses',{method:'CHECKPOINT_USAGE',body:JSON.stringify({digest})});
   const data=await response.json();
   const row=db.prepare('SELECT id,status FROM reservations WHERE stage=?').get(stage);
   if(response.ok&&data.data?.usage&&row&&row.status==='network-failure'){
    record(db,row.id,modelName(),data.data.usage,'completed');console.log('Verified usage settled.');
   }else console.log('No verified usage; staging pending:',Boolean(data.data?.pending),'; hold retained.');
  }finally{bridge.close();}
  return;
 }
 if(db.prepare('SELECT id FROM reservations WHERE stage=?').get(stage))throw Error('Pilot already reserved; reconcile before retry.');
 const id=reserve(db,modelName(),stage,1_000_000);
 const bridge=stagingBridge();
 try{
  const response=await bridge.fetch('https://api.openai.com/v1/responses',{method:'POST',body:JSON.stringify(body)});
  const data=await response.json();
  if(!response.ok||data.model!==modelName()||data.status!=='completed'||!data.usage)throw Error('Unverified provider response');
  record(db,id,modelName(),data.usage,'completed');
  const result=JSON.parse(data.output_text||data.output?.flatMap(x=>x.content||[]).find(x=>x.type==='output_text')?.text);
  fs.writeFileSync(path.join(dir,'review-'+round+'.json'),JSON.stringify(result,null,2));
  return result;
 }catch(e){
  if(db.prepare('SELECT status FROM reservations WHERE id=?').get(id).status==='reserved')record(db,id,modelName(),null,'network-failure');
  throw Error('Review failed; reservation retained. No retry.');
 }finally{bridge.close();}
}
function modelName(){return model;}
if(process.argv.includes('--checkpoint-only')){
 const frames=['home','collection','product-ring'].flatMap(page=>['desktop','mobile'].map(device=>({
  pageId:page==='product-ring'?'product:ring':page,device,
  image:'data:image/png;base64,'+fs.readFileSync(path.join(dir,'1-'+page+'-'+device+'.png')).toString('base64')})));
 round=1;review(frames,site).catch(()=>{console.error('Checkpoint unavailable; hold retained.');process.exitCode=1;}).finally(()=>db.close());
}else runVisualCorrection(site,render,review,async()=>undefined,['ring']).then(result=>{
 fs.writeFileSync(path.join(dir,'result.json'),JSON.stringify(result,null,2));console.log('Pilot complete',result.changes.length,'corrections');
}).catch(e=>{console.error(e.message);process.exitCode=1;}).finally(()=>db.close());
