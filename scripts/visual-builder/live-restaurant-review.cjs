// One controlled review and, only after a correction, one reassessment.
// No automatic retries. Reusing the pilot ID is prohibited by the ledger.
const fs=require('node:fs'),path=require('node:path');
const {runVisualCorrection,VISUAL_CRITERIA}=require('../../backend/dist/visual-correction-pipeline');
const {openLedger,reserve,record}=require('./budget.cjs');
const {stagingBridge}=require('./staging-bridge.cjs');
const db=openLedger(path.resolve('artifacts/visual-builder/budget.sqlite'));
const model='gpt-5.4-mini-2026-03-17',pilot='visual-restaurant-review-20261224';
const dir=path.resolve('artifacts/visual-builder/visual-restaurant-review');fs.mkdirSync(dir,{recursive:true});
const site=require('../../docs/qa/premium-art-direction-20261223/restaurant/generated.json');
const products=[];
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
  try {
   const response=await bridge.fetch('https://api.openai.com/v1/responses',{method:'CHECKPOINT_USAGE',body:JSON.stringify({digest})});
   const checkpoint=await response.json();
   const row=db.prepare('SELECT id,status FROM reservations WHERE stage=?').get(stage);
   if(response.ok&&checkpoint.data?.usage&&row&&['network-failure','reserved'].includes(row.status)){
    record(db,row.id,modelName(),checkpoint.data.usage,'completed');console.log('Verified usage settled.');
   } else console.log('Read-only checkpoint',JSON.stringify({pending:!!checkpoint.data?.pending,failure:checkpoint.data?.failure||null,usagePresent:!!checkpoint.data?.usage,holdRetained:!!row}));
  } finally {bridge.close();}
  return;
 }
 throw Error('This utility only supports read-only checkpoint reconciliation.');
}
function modelName(){return model;}
if(process.argv.includes('--checkpoint-only')){
 const frames=['page-0','page-1','page-2'].flatMap(page=>['desktop','mobile'].map(device=>({pageId:page,device,image:'data:image/png;base64,'+fs.readFileSync(path.join(dir,'1-'+page+'-'+device+'.png')).toString('base64')})));
 round=1;review(frames,site).catch(()=>{console.error('Checkpoint unavailable; hold retained.');process.exitCode=1;}).finally(()=>db.close());
}else {db.close();console.error('Use --checkpoint-only.');process.exitCode=1;}
