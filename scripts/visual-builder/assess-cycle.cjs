const fs=require('node:fs/promises');
const path=require('node:path');
const {openLedger,estimateReservation,reserve,record}=require('./budget.cjs');
const {stagingBridge}=require('./staging-bridge.cjs');
const {criteria}=require('./scorecard.cjs');
const root=path.resolve('artifacts/visual-builder');
const model='gpt-5.4-2026-03-05';
const object=properties=>({type:'object',properties,required:Object.keys(properties),additionalProperties:false});
const entry=object({name:{type:'string',enum:criteria},score:{type:['number','null']},evidence:{type:'string'}});
const side=object({criteria:{type:'array',minItems:criteria.length,maxItems:criteria.length,items:entry},
 criticalFailures:{type:'array',items:{type:'string'}}});
const schema=object({previous:side,redesign:side});
const read=async file=>{try{return JSON.parse(await fs.readFile(path.join(root,file+'.json'),'utf8'));}catch(e){if(e.code==='ENOENT')return null;throw e;}};
async function main(){
 if(!process.argv.includes('--live'))throw Error('Explicit live mode required.');
 const db=openLedger(path.join(root,'budget.sqlite')),bridge=stagingBridge();
 try{
  const cycle=await read('cycle2-report');if(!cycle||cycle.length!==4)throw Error('Complete the cycle first.');
  const results=[];
  for(const item of cycle){
   const site=item.site,stage='cycle2-'+site+'-score';
   let result=await read(stage);
   if(!result){
    if(db.prepare('SELECT id FROM reservations WHERE stage=?').get(stage))throw Error('Unreconciled score reservation.');
    const body={model,reasoning:{effort:'low'},max_output_tokens:4000,
     instructions:'Evaluate only evidence provided. Screenshot one is the previous homepage, two the redesigned homepage. Score each named criterion exactly once. Use integer scores 0–10. Anchor 6 as generic or substantially weak, 8 as polished with material gaps, 9 as excellent with minor gaps, 10 as exceptional with no observed flaws. Use null when evidence cannot establish a criterion, especially editing, SEO and accessibility. Cite concrete visible evidence, distinguish screenshot limitations, and identify critical failures. Do not reward change by itself.',
     input:'Business brief and local automated checks: '+JSON.stringify({site,checks:item.checks,comparison:item.comparison.findings}),
     text:{format:{type:'json_schema',name:'cyb_evidence_score',strict:true,schema}}};
    const images=await Promise.all(['cycle2-baseline','iteration-corrected'].map(async version=>
      'data:image/png;base64,'+(await fs.readFile(path.join(root,site+'-'+version+'-desktop-page0.png'))).toString('base64')));
    const id=reserve(db,model,stage,estimateReservation(model,body,images.length));
    body.input=[{role:'user',content:[{type:'input_text',text:body.input},...images.map(image_url=>({type:'input_image',image_url,detail:'high'}))]}];
    let r,d;try{r=await bridge.fetch('https://api.openai.com/v1/responses',{method:'POST',body:JSON.stringify(body)});d=await r.json();}
    catch{record(db,id,model,null,'network-failure');throw Error('Scoring request failed.');}
    record(db,id,model,d.usage,r.ok&&d.model===model&&d.status==='completed'?'completed':'provider-error');
    if(!r.ok||d.model!==model||d.status!=='completed'||!d.usage)throw Error('Scoring response invalid.');
    result=JSON.parse(d.output_text||d.output?.flatMap(x=>x.content||[]).find(x=>x.type==='output_text')?.text);
    for(const side of [result.previous,result.redesign]){
     if(side.criteria.length!==criteria.length||new Set(side.criteria.map(c=>c.name)).size!==criteria.length||
        side.criteria.some(c=>!criteria.includes(c.name)||!c.evidence||(c.score!==null&&(!Number.isFinite(c.score)||c.score<0||c.score>10))))
      throw Error('Invalid scorecard.');
    }
    await fs.writeFile(path.join(root,stage+'.json'),JSON.stringify(result,null,2));
   }
   results.push({site,...result});
  }
  await fs.writeFile(path.join(root,'cycle2-scores.json'),JSON.stringify({limitation:'Model assessment of homepage screenshots and automated checks. Human review and full-site evidence are required for acceptance.',results},null,2));
 }finally{bridge.close();db.close();}
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
