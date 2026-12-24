// One controlled review and, only after a correction, one reassessment.
// No automatic retries. Reusing the pilot ID is prohibited by the ledger.
const fs=require('node:fs'),path=require('node:path');
const {runVisualCorrection,VISUAL_CRITERIA}=require('../../backend/dist/visual-correction-pipeline');
const {openLedger,reserve,record}=require('./budget.cjs');
const {stagingBridge}=require('./staging-bridge.cjs');
let sharedBridge;
function getBridge(){return sharedBridge ||= stagingBridge();}
function close(){sharedBridge?.close();db.close();}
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
function buildPayload(frames,model){
 return {model:modelName(),max_output_tokens:2500,text:{format:{type:'json_object'}},
   instructions:'Review the supplied synthetic website screenshots. Return JSON with findings, criteria (name, score, evidence), and corrections. Criteria names: '+VISUAL_CRITERIA.join(', ')+'. Use null for unverified criteria. Corrections use pageId, sectionId, action, reason, anchorId, layout. Allowed actions compact, normal, split, masthead, image-first, responsive-compact, move-before, move-after, product-layout. Product layout choices split, gallery-first, stacked. Preserve facts.',
   input:[{role:'user',content:[{type:'input_text',text:'Return the website review as JSON.\n'+JSON.stringify(model)},...frames.flatMap(f=>[
    {type:'input_text',text:f.pageId+' '+f.device},{type:'input_image',image_url:f.image,detail:'low'}])]}]};
}
async function review(frames,model){
 const stage=pilot+'-review-'+round;
 const body=buildPayload(frames,model);
 if(process.argv.includes('--recover-second')){
  const hash=b=>require('node:crypto').createHash('sha256').update('/v1/responses\n'+JSON.stringify(b)).digest('hex');
  const bridge=getBridge();
  const firstFrames=['page-0','page-1','page-2'].flatMap(page=>['desktop','mobile'].map(device=>({pageId:page,device,image:'data:image/png;base64,'+fs.readFileSync(path.join(dir,'1-'+page+'-'+device+'.png')).toString('base64')})));
  const inspect=async digest=>{
   const response=await bridge.fetch('https://api.openai.com/v1/responses',{method:'CHECKPOINT_USAGE',body:JSON.stringify({digest})});
   return response.json();
  };
  const first=await inspect(hash(buildPayload(firstFrames,site)));
  const second=await inspect(hash(body));
  const row=db.prepare('SELECT id,status,actual,reserved FROM reservations WHERE stage=?').get('visual-restaurant-fixed-review-2');
  const bodyDigest=require('node:crypto').createHash('sha256').update(JSON.stringify(body)).digest('hex');
  const matchingCount=!!db.prepare('SELECT id FROM reservations WHERE stage=?').get('visual-restaurant-count-'+bodyDigest);
  if(second.status===200&&second.data?.model===modelName()&&second.data?.usage&&row&&row.status!=='completed'){
   record(db,row.id,modelName(),second.data.usage,'completed');
   console.log('Second review usage recovered and settled.');
  } else {
   const noDispatch=first.status===200&&!!first.data?.usage&&second.status===404&&
      second.data?.pending===false&&!second.data?.failure&&matchingCount&&row?.status==='network-failure';
   console.log('Checkpoint evidence',JSON.stringify({firstVerified:!!first.data?.usage,
      secondStatus:second.status,secondPending:second.data?.pending??null,matchingCount,noDispatch}));
   if(noDispatch&&process.argv.includes('--settle-undispatched')){
    db.exec('BEGIN IMMEDIATE');
    try {
     db.prepare("UPDATE reservations SET status='completed',actual=0 WHERE id=? AND status='network-failure' AND actual IS NULL").run(row.id);
     fs.writeFileSync(path.join(dir,'second-dispatch-evidence.json'),JSON.stringify({
       digest:hash(body),firstDigest:hash(buildPayload(firstFrames,site)),matchingCount,
       evidence:'Same staging checkpoint store contains first completion and has no second pending or completion marker. Bridge writes pending before provider dispatch.',
       verifiedAt:new Date().toISOString()
     }),{mode:0o600});
     db.exec('COMMIT');console.log('Undispatched reservation settled at zero.');
    }catch(error){db.exec('ROLLBACK');throw error;}
   }
  }
  return;
 }
 if(process.argv.includes('--execute')||process.argv.includes('--resume-second')){
  const digest=require('node:crypto').createHash('sha256').update(JSON.stringify(body)).digest('hex');
  const validatedFile=path.join(dir,'validated-input.json');
  let validated=fs.existsSync(validatedFile)?JSON.parse(fs.readFileSync(validatedFile,'utf8')):null;
  if(validated?.digest!==digest){
   const countStage='visual-restaurant-count-'+digest;
   if(db.prepare('SELECT id FROM reservations WHERE stage=?').get(countStage))throw Error('Count already attempted.');
   const hold=reserve(db,modelName(),countStage,500000),bridge=getBridge();
   try{
    const response=await bridge.fetch('https://api.openai.com/v1/responses',{method:'COUNT_INPUT',body:JSON.stringify(body)});
    const data=await response.json();
    record(db,hold,modelName(),null,'network-failure');
    if(!response.ok||!Number.isSafeInteger(data.input_tokens))throw Error('Input validation failed: '+JSON.stringify(data.error||{}));
    validated={digest,inputTokens:data.input_tokens};
    fs.writeFileSync(validatedFile,JSON.stringify(validated),{mode:0o600});
   }catch(error){
    if(db.prepare('SELECT status FROM reservations WHERE id=?').get(hold).status==='reserved')record(db,hold,modelName(),null,'network-failure');
    throw error;
   }finally{/* Keep the authenticated bridge for the entire bounded run. */}
  }
  if(validated.inputTokens>400000)throw Error('Input exceeds model context.');
  const paidStage=process.argv.includes('--resume-second')?'visual-restaurant-fixed-review-2-after-undispatched':'visual-restaurant-fixed-review-'+round;
  if(process.argv.includes('--resume-second')){
   const evidence=JSON.parse(fs.readFileSync(path.join(dir,'second-dispatch-evidence.json'),'utf8'));
   const expected=require('node:crypto').createHash('sha256').update('/v1/responses\n'+JSON.stringify(body)).digest('hex');
   const prior=db.prepare('SELECT status,actual FROM reservations WHERE stage=?').get('visual-restaurant-fixed-review-2');
   if(evidence.digest!==expected||prior?.status!=='completed'||prior.actual!==0)throw Error('No verified undispatched request.');
  }
  if(db.prepare('SELECT id FROM reservations WHERE stage=?').get(paidStage))throw Error('Review already attempted; no retry.');
  const maximum=Math.ceil(validated.inputTokens*.75+body.max_output_tokens*4.5+10000);
  const id=reserve(db,modelName(),paidStage,maximum),bridge=getBridge();
  try{
   const response=await bridge.fetch('https://api.openai.com/v1/responses',{method:'POST',body:JSON.stringify(body)});
   const data=await response.json();
   if(!response.ok||data.model!==modelName()||data.status!=='completed'||!data.usage)throw Error('Provider response unavailable.');
   record(db,id,modelName(),data.usage,'completed');
   const result=JSON.parse(data.output_text||data.output?.flatMap(x=>x.content||[]).find(x=>x.type==='output_text')?.text);
   fs.writeFileSync(path.join(dir,'fixed-review-'+round+'.json'),JSON.stringify(result,null,2),{mode:0o600});
   return result;
  }catch(error){
   if(db.prepare('SELECT status FROM reservations WHERE id=?').get(id).status==='reserved')record(db,id,modelName(),null,'network-failure');
   throw error;
  }finally{/* Keep the authenticated bridge for the entire bounded run. */}
 }
 if(process.argv.includes('--validate-only')){
  const stage='visual-restaurant-input-count-20261224-fixed';
  if(db.prepare('SELECT id FROM reservations WHERE stage=?').get(stage))throw Error('Count already attempted.');
  const id=reserve(db,modelName(),stage,500000);
  const bridge=getBridge();
  try{
   const response=await bridge.fetch('https://api.openai.com/v1/responses',{method:'COUNT_INPUT',body:JSON.stringify(body)});
   const data=await response.json();
   // The count endpoint does not return billing usage. Retain the full hold.
   record(db,id,modelName(),null,'network-failure');
   if(response.ok&&Number.isSafeInteger(data.input_tokens)){
    const digest=require('node:crypto').createHash('sha256').update(JSON.stringify(body)).digest('hex');
    fs.writeFileSync(path.join(dir,'validated-input.json'),JSON.stringify({digest,inputTokens:data.input_tokens}),{mode:0o600});
   }
   console.log('Input validation',JSON.stringify({http:response.status,inputTokens:data.input_tokens??null,error:data.error??null,holdRetained:true}));
  }catch(error){record(db,id,modelName(),null,'network-failure');throw error;}
  finally{/* Keep the authenticated bridge for the entire bounded run. */}
  return;
 }
 if(process.argv.includes('--checkpoint-only')){
  const digest=require('node:crypto').createHash('sha256').update('/v1/responses\n'+JSON.stringify(body)).digest('hex');
  const bridge=getBridge();
  try {
   const response=await bridge.fetch('https://api.openai.com/v1/responses',{method:'CHECKPOINT_USAGE',body:JSON.stringify({digest})});
   const checkpoint=await response.json();
   const firstFrames=['page-0','page-1','page-2'].flatMap(page=>['desktop','mobile'].map(device=>({pageId:page,device,image:'data:image/png;base64,'+fs.readFileSync(path.join(dir,'1-'+page+'-'+device+'.png')).toString('base64')})));
   const firstDigest=require('node:crypto').createHash('sha256').update('/v1/responses\n'+JSON.stringify(buildPayload(firstFrames,site))).digest('hex');
   const firstResponse=await bridge.fetch('https://api.openai.com/v1/responses',{method:'CHECKPOINT_USAGE',body:JSON.stringify({digest:firstDigest})});
   const firstCheckpoint=await firstResponse.json();
   const firstPresent=!!firstCheckpoint.data?.data?.usage;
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
if(process.argv.includes('--recover-second')){
 const {applyWebsiteVisualReview}=require('../../backend/dist/website-visual-review');
 const first=JSON.parse(fs.readFileSync(path.join(dir,'fixed-review-1.json'),'utf8'));
 const corrected=applyWebsiteVisualReview(site,first.corrections,[]).model;
 const frames=['page-0','page-1','page-2'].flatMap(page=>['desktop','mobile'].map(device=>({pageId:page,device,image:'data:image/png;base64,'+fs.readFileSync(path.join(dir,'2-'+page+'-'+device+'.png')).toString('base64')})));
 round=2;review(frames,corrected).catch(()=>{console.error('Read-only recovery unavailable; hold retained.');process.exitCode=1;}).finally(close);
}else if(process.argv.includes('--resume-second')){
 const {applyWebsiteVisualReview}=require('../../backend/dist/website-visual-review');
 const first=JSON.parse(fs.readFileSync(path.join(dir,'fixed-review-1.json'),'utf8'));
 const {model,changes}=applyWebsiteVisualReview(site,first.corrections,[]);
 const frames=['page-0','page-1','page-2'].flatMap(page=>['desktop','mobile'].map(device=>({pageId:page,device,image:'data:image/png;base64,'+fs.readFileSync(path.join(dir,'2-'+page+'-'+device+'.png')).toString('base64')})));
 round=2;review(frames,model).then(assessment=>{
  fs.writeFileSync(path.join(dir,'fixed-result.json'),JSON.stringify({model,changes,assessment},null,2),{mode:0o600});
  console.log('Recovered workflow completed; applied changes:',changes.length);
 }).catch(error=>{console.error(error.message);process.exitCode=1;}).finally(close);
}else if(process.argv.includes('--execute')){
 const initial=['page-0','page-1','page-2'].flatMap(page=>['desktop','mobile'].map(device=>({pageId:page,device,image:'data:image/png;base64,'+fs.readFileSync(path.join(dir,'1-'+page+'-'+device+'.png')).toString('base64')})));
 round=1;
 const renderWithBaseline=async model=>round===1&&model===site?initial:render(model);
 runVisualCorrection(site,renderWithBaseline,review).then(result=>{
  fs.writeFileSync(path.join(dir,'fixed-result.json'),JSON.stringify(result,null,2),{mode:0o600});
  console.log('Live correction complete:',result.changes.length,'changes.');
 }).catch(error=>{console.error(error.message);process.exitCode=1;}).finally(close);
}else if(process.argv.includes('--checkpoint-only')||process.argv.includes('--validate-only')){
 const frames=['page-0','page-1','page-2'].flatMap(page=>['desktop','mobile'].map(device=>({pageId:page,device,image:'data:image/png;base64,'+fs.readFileSync(path.join(dir,'1-'+page+'-'+device+'.png')).toString('base64')})));
 round=1;review(frames,site).catch(()=>{console.error('Checkpoint unavailable; hold retained.');process.exitCode=1;}).finally(close);
}else {db.close();console.error('Use --checkpoint-only.');process.exitCode=1;}
