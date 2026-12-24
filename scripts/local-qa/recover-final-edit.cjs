// Recover an exact, already-paid local QA edit. Never contacts the provider.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{DatabaseSync}=require('node:sqlite');
const url=new URL(process.env.DATABASE_URL||'postgresql://invalid');
if(process.env.NODE_ENV!=='test'||url.hostname!=='127.0.0.1'||url.pathname!=='/cyb_live_qa')throw Error('Isolated QA required.');
const root=path.resolve('.local-qa/live-provider'),dir=path.join(root,'final-20261224-b','jewelry');
const state=JSON.parse(fs.readFileSync(path.join(dir,'state.json')));
const model=require('../../backend/dist/website-policy').validateWebsite(JSON.parse(fs.readFileSync(path.join(dir,'generation.json'))).model,false);
const {applyAiWebsiteOperations}=require('../../backend/dist/ai-website');
const ledger=new DatabaseSync('artifacts/visual-builder/budget.sqlite',{readOnly:true});
try{
 if(state.requestId!=='512f82e6-c41e-46c8-898e-5a3495b7305a'||!state.editSubmitted||state.edited)throw Error('Unexpected job state.');
 const source=fs.readFileSync('backend/src/routes.ts','utf8');
 const literal=source.match(/: isModify\s*\? ('(?:\\.|[^'\\])*')/);
 if(!literal)throw Error('Edit instructions unavailable.');
 const additional=source.match(/instructions \+ (' Additional operations are [^'\\]*(?:\\.[^'\\]*)*') : instructions/);
 if(!additional)throw Error('Edit instructions unavailable.');
 const instructions=Function('return '+literal[1]+' + '+additional[1])();
 const prompt='On the home page, clarify the commission inquiry action. Preserve product details and links.';
 const body={model:'gpt-5.4-mini-2026-03-17',max_output_tokens:2400,instructions,
  input:`Existing editable website JSON:\n${JSON.stringify(model)}\n\nUser request:\n${prompt}\n\nRecent conversation (context only): (none)\n\nReturn JSON operations only. Do not repeat the existing website.`,
  text:{format:{type:'json_object'}},reasoning:{effort:'none'}};
 const digest=crypto.createHash('sha256').update(JSON.stringify(body)).digest('hex');
 const receipt=ledger.prepare('SELECT * FROM reservations WHERE stage=? ORDER BY id DESC LIMIT 1').get('authenticated-live-'+digest);
 if(receipt?.status!=='completed'||!(receipt.actual>0))throw Error('Exact settled edit receipt unavailable.');
 const response=JSON.parse(fs.readFileSync(path.join(root,digest+'.json')));
 const output=JSON.parse(response.output_text||response.output?.flatMap(x=>x.content||[]).find(x=>x.type==='output_text')?.text);
 if(response.model!==body.model||!response.usage)throw Error('Invalid receipt.');
 const edited=applyAiWebsiteOperations(model,output,prompt);
 const write=(name,value)=>{const f=path.join(dir,name);fs.writeFileSync(f+'.tmp',JSON.stringify(value,null,2),{mode:0o600});fs.renameSync(f+'.tmp',f);};
 write('edited.json',edited);state.edited=true;delete state.blocker;write('state.json',state);
 console.log('Recovered and applied the exact settled jewelry edit without a provider call.');
}finally{ledger.close();}
