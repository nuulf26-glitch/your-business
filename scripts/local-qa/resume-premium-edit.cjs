// Recover only an exact settled comparison edit. Never contacts a provider.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{DatabaseSync}=require('node:sqlite');
const url=new URL(process.env.DATABASE_URL||'postgresql://invalid');
if(process.env.NODE_ENV!=='test'||url.hostname!=='127.0.0.1'||url.pathname!=='/cyb_live_qa')throw Error('Isolated QA required.');
const industry=process.argv[2],prompts={
 fashion:'On the home page, make the collection introduction more concise. Preserve all products, prices and links.',
 jewelry:'On the home page, clarify the commission inquiry action. Preserve all product facts and links.',
 restaurant:'On the menu page, make the category introduction easier to scan. Preserve all menu items and prices.',
 technology:'On the pricing page, make the inquiry action more direct. Preserve all plan prices and features.'
};
if(!Object.hasOwn(prompts,industry||''))throw Error('Unknown site.');
const root=path.resolve('.local-qa/live-provider'),dir=path.join(root,'final-20261224-e',industry);
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const state=read(path.join(dir,'state.json')),model=read(path.join(dir,'generation.json')).model;
if(!state.editSubmitted||state.edited||!model?.folioSystem)throw Error('Unexpected edit state.');
const source=fs.readFileSync('backend/src/routes.ts','utf8');
const literal=source.match(/: isModify\s*\? ('(?:\\.|[^'\\])*')/);
const extra=source.match(/instructions \+ (' Additional operations are [^'\\]*(?:\\.[^'\\]*)*') : instructions/);
if(!literal||!extra)throw Error('Edit instructions unavailable.');
const instructions=Function('return '+literal[1]+' + '+extra[1])();
const body={model:'gpt-5.4-mini-2026-03-17',max_output_tokens:2400,instructions,
  input:`Existing editable website JSON:\n${JSON.stringify(model)}\n\nUser request:\n${prompts[industry]}\n\nRecent conversation (context only): (none)\n\nReturn JSON operations only. Do not repeat the existing website.`,
  text:{format:{type:'json_object'}},reasoning:{effort:'none'}};
const digest=crypto.createHash('sha256').update(JSON.stringify(body)).digest('hex');
const ledger=new DatabaseSync('artifacts/visual-builder/budget.sqlite',{readOnly:true});
try{
  const receipt=ledger.prepare('SELECT * FROM reservations WHERE stage=? ORDER BY id DESC LIMIT 1').get('authenticated-live-'+digest);
  if(receipt)throw Error('An edit reservation exists; do not redispatch.');
  if(state.jobStatus!=='completed'||state.published)throw Error('Unexpected state.');
  state.editSubmitted=false;state.editId=crypto.randomUUID();delete state.blocker;
  const file=path.join(dir,'state.json');fs.writeFileSync(file+'.tmp',JSON.stringify(state,null,2),{mode:0o600});fs.renameSync(file+'.tmp',file);
  console.log('Verified no edit dispatch; local QA edit can resume.');
}finally{ledger.close();}
