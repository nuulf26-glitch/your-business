// Recompile the completed technology draft and layout with the corrected
// catalog journey logic. No provider access is available in this script.
const fs=require('node:fs'),path=require('node:path');
const {DatabaseSync}=require('node:sqlite');
const root=path.resolve('artifacts/visual-builder/commercial-live');
const run=fs.readFileSync(path.join(root,'current-run'),'utf8').trim();
if(!/^[a-f0-9]{32}$/.test(run))throw Error('Invalid run.');
const dir=path.join(root,run),db=new DatabaseSync(path.resolve('artifacts/visual-builder/budget.sqlite'),{readOnly:true});
const rows=db.prepare('SELECT id,stage,status FROM reservations WHERE stage LIKE ? ORDER BY id').all('commercial-'+run+'-%');
db.close();
function checkpoint(stage){
 const row=rows.filter(r=>r.stage.split('-')[2]===stage).at(-1);
 if(!row||row.status!=='completed')throw Error('Completed checkpoint required.');
 const identity=fs.readdirSync(dir).filter(f=>f.endsWith('.identity')).find(f=>JSON.parse(fs.readFileSync(path.join(dir,f))).id===row.id);
 if(!identity)throw Error('Missing request identity.');
 const data=JSON.parse(fs.readFileSync(path.join(dir,identity.replace('.identity','.json')))).response;
 return JSON.parse(data.output_text||data.output?.flatMap(x=>x.content||[]).find(x=>x.type==='output_text')?.text);
}
async function main(){
 const c=require('../../tests/isolated-backend/commercial-live-cases.cjs').find(x=>x.key==='technology');
 const ed=require('../../backend/dist/builder-editorial'),compiler=require('../../backend/dist/flexible-website-generator');
 const brief=c.brief+' ',industry=ed.editorialIndustry(c.category,brief),assets=[];
 for(const alt of [false,true]){
  const im=ed.selectEditorialImage(industry,brief,alt,false);
  if(im&&!assets.some(a=>a.url===im.image))assets.push({id:'editorial-'+assets.length,url:im.image,alt:im.alt||''});
 }
 const draft=checkpoint('draft'),layout=checkpoint('layout');
 const result=await compiler.runFlexibleWebsiteExperiment({name:c.name,brief,industry:c.category,language:'en',assets,
  capabilities:{commerce:false,menu:false,plans:true,integrations:true,booking:false}},async stage=>stage==='draft'?draft:layout);
 const old=JSON.parse(fs.readFileSync(path.join(dir,'technology/generated.json')));
 const edited=JSON.parse(fs.readFileSync(path.join(dir,'technology/edited.json')));
 const target=old.pages.find(p=>p.slug&&p.sections.some(s=>s.type==='text'))||old.pages[0];
 const section=target.sections.find(s=>s.type==='text')||target.sections.find(s=>s.type==='hero')||target.sections[0];
 const title=edited.pages.find(p=>p.id===target.id)?.sections.find(s=>s.id===section.id)?.title;
 const next=result.model.pages.find(p=>p.id===target.id)?.sections.find(s=>s.id===section.id);
 if(!next||!title)throw Error('Cannot safely replay the recorded edit.');
 next.title=title;
 const out=path.join(dir,'technology','corrected.json');
 fs.writeFileSync(out,JSON.stringify(result.model,null,2));
 console.log('Technology pages before:',old.pages.length,'after:',result.model.pages.length);
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
