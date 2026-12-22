const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {CAP,openLedger,estimateReservation,reserve,record}=require('../scripts/visual-builder/budget.cjs');
const {changesToOperations}=require('../scripts/visual-builder/runner.cjs');
const model='gpt-5.4-2026-03-05';
test('budget survives reopening and rejects cumulative overspend',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'cyb-ledger-')),file=path.join(dir,'budget.sqlite');
 try{
  let db=openLedger(file);
  const id=reserve(db,model,'first',CAP-10);
  record(db,id,model,null,'network-failure');
  db.close();db=openLedger(file);
  assert.throws(()=>reserve(db,model,'overflow',11),/cap/);
  reserve(db,model,'last',10);
  assert.throws(()=>reserve(db,model,'overflow',1),/cap/);
  db.close();
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('settled usage releases only validated completed holds',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'cyb-settlement-')),db=openLedger(path.join(dir,'budget.sqlite'));
 try{
  const id=reserve(db,model,'completed',CAP-10);
  assert.throws(()=>reserve(db,model,'in-flight-overflow',11),/cap/);
  record(db,id,model,{input_tokens:1,output_tokens:1},'completed');
  assert.doesNotThrow(()=>reserve(db,model,'next',100));
 }finally{db.close();fs.rmSync(dir,{recursive:true,force:true});}
});
test('reservations include images and reject unknown or unbounded requests',()=>{
 const body={input:'brief',max_output_tokens:1000};
 assert.ok(estimateReservation(model,body,2)>estimateReservation(model,body,0));
 assert.throws(()=>estimateReservation('unknown',body));
 assert.throws(()=>estimateReservation(model,{...body,max_output_tokens:9000}));
});
test('visual corrections target existing editable sections only',()=>{
 const site={pages:[{id:'home',sections:[{id:'hero',type:'hero'},{id:'group',type:'group',children:[{id:'nested',type:'text'}]}]}]};
 assert.deepEqual(changesToOperations({changes:[{pageId:'home',sectionId:'nested',title:'New',body:null,heroLayout:null,style:null}]},site),
  [{type:'update_section',pageId:'home',sectionId:'nested',fields:{title:'New'}}]);
 assert.throws(()=>changesToOperations({changes:[{pageId:'other',sectionId:'hero'}]},site));
 assert.throws(()=>changesToOperations({changes:[{pageId:'home',sectionId:'nested',heroLayout:'split'}]},site));
});
test('scorecard cannot accept missing evidence or unreviewed accessibility',()=>{
 const {criteria,assess}=require('../scripts/visual-builder/scorecard.cjs');
 const root=__dirname;
 const card={reviewer:'Independent reviewer',criticalFailures:0,humanAccessibilityReviewed:true,
  criteria:criteria.map(name=>({name,score:9.5,evidence:'Reviewed evidence',files:['visual-builder.test.cjs']}))};
 assert.equal(assess(card,root).accepted,true);
 assert.equal(assess({...card,humanAccessibilityReviewed:false},root).accepted,false);
 assert.equal(assess({...card,criteria:card.criteria.slice(1)},root).accepted,false);
 assert.equal(assess({...card,criticalFailures:1},root).accepted,false);
});
test('image attempts reserve budget, persist assets and stop at the attempt limit',async()=>{
 const {generateHero}=require('../scripts/visual-builder/images.cjs');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'cyb-images-')),db=openLedger(path.join(dir,'budget.sqlite'));
 const webp=Buffer.from('RIFF1234WEBP');
 let calls=0;
 const fetcher=async()=>{calls++;return {ok:true,json:async()=>({
  usage:{input_tokens:20,output_tokens:100},data:[{b64_json:webp.toString('base64')}]
 })};};
 try{
  for(let i=0;i<8;i++){
   const asset=await generateHero({brief:'A fictional studio',ledger:db,root:dir,apiKey:'mock',fetcher,stage:'hero-image:'+i});
   assert.ok(fs.existsSync(path.join(dir,asset.id+'.webp')));
  }
  await assert.rejects(()=>generateHero({brief:'Ninth attempt',ledger:db,root:dir,apiKey:'mock',fetcher,stage:'hero-image:9'}),/attempts/);
  assert.equal(calls,8);
 }finally{db.close();fs.rmSync(dir,{recursive:true,force:true});}
});
