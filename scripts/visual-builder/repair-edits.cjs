const fs=require('node:fs/promises');
const path=require('node:path');
const {stagingBridge}=require('./staging-bridge.cjs');
const {openLedger,estimateReservation,reserve,record}=require('./budget.cjs');
const {applyAiWebsiteOperations}=require('../../backend/dist/ai-website');
const {validateWebsite}=require('../../backend/dist/website-policy');
const root=path.resolve('artifacts/visual-builder');
const cases=[
 ['jewelry','Replace the homepage introduction with one sentence asking visitors to describe the shape and finish they have in mind for a silver earring commission.'],
 ['technology','Replace the homepage introduction with two sentences. The first should describe requesting a report; the second should describe reviewing and sharing the findings.']
];
async function main(){
 if(!process.argv.includes('--live'))throw Error('Explicit live mode required.');
 const db=openLedger(path.join(root,'budget.sqlite')),bridge=stagingBridge();
 try{
  for(const [site,request] of cases){
   const stage='live-'+site+'-conversation-repair', cache=path.join(root,'live-cache-'+stage+'.json');
   const model=JSON.parse(await fs.readFile(path.join(root,'live-'+site+'-after.json'),'utf8'));
   const hero=model.pages[0].sections[0], id='gpt-5.4-mini-2026-03-17';
   let result;
   try{result=JSON.parse(await fs.readFile(cache,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
   if(!result){
    if(db.prepare('SELECT id FROM reservations WHERE stage=?').get(stage))throw Error('Prior repair reservation requires reconciliation.');
    const body={model:id,reasoning:{effort:'none'},max_output_tokens:800,
     instructions:'Rewrite the supplied homepage body to fulfill the requested change. Return a genuinely revised body in the same language. Preserve facts and avoid invented claims.',
     input:JSON.stringify({request,body:hero.body}),text:{format:{type:'json_schema',name:'cyb_edit_repair',strict:true,
      schema:{type:'object',properties:{body:{type:'string'}},required:['body'],additionalProperties:false}}}};
    const reservation=reserve(db,id,stage,estimateReservation(id,body));
    let response,data;
    try{response=await bridge.fetch('https://api.openai.com/v1/responses',{method:'POST',body:JSON.stringify(body)});data=await response.json();}
    catch{record(db,reservation,id,null,'network-failure');throw Error('Staging request failed; reservation retained.');}
    record(db,reservation,id,data.usage,response.ok?'completed':'provider-error');
    if(!response.ok||data.model!==id||data.status!=='completed'||!data.usage)throw Error('Provider response failed.');
    result=JSON.parse(data.output_text||data.output?.flatMap(x=>x.content||[]).find(x=>x.type==='output_text')?.text);
    await fs.writeFile(cache,JSON.stringify(result,null,2));
   }
   const applied=typeof result.body==='string'&&result.body.trim()!==String(hero.body||'').trim();
   let edited=model;
   if(applied)edited=applyAiWebsiteOperations(model,{operations:[{type:'update_section',pageId:model.pages[0].id,
    sectionId:hero.id,fields:{body:result.body}}]},request).model;
   validateWebsite(edited,true);
   await fs.writeFile(path.join(root,'live-'+site+'-repair-edit.json'),JSON.stringify(edited,null,2));
   await fs.writeFile(path.join(root,'live-'+site+'-repair-result.json'),JSON.stringify({request,applied},null,2));
   console.log(site,'repair applied:',applied);
  }
 }finally{bridge.close();db.close();}
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
