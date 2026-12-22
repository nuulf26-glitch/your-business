const fs=require('node:fs'),path=require('node:path');
const base=path.resolve('artifacts/visual-builder/commercial-live');
const run=fs.readFileSync(path.join(base,'current-run'),'utf8').trim();
if(!/^[a-f0-9]{32}$/.test(run))throw Error('Invalid run.');
const canonical=x=>JSON.stringify(x,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)
 ?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a.localeCompare(b))):v);
function sections(model){
 const result=new Map();
 const walk=(ss,page)=>{for(const s of ss||[]){const {children,...fields}=s;result.set(page+'/'+s.id,fields);if(children)walk(children,page);}};
 for(const p of model.pages||[])walk(p.sections,p.id);
 return result;
}
const results=[];
for(const site of ['fashion','jewelry','restaurant','technology']){
 const folder=path.join(base,run,site);
 if(!fs.existsSync(path.join(folder,'edited.json')))continue;
 const a=JSON.parse(fs.readFileSync(path.join(folder,'generated.json'))),b=JSON.parse(fs.readFileSync(path.join(folder,'edited.json')));
 const before=sections(a),after=sections(b),changes=[];
 for(const key of new Set([...before.keys(),...after.keys()])){
  const x=before.get(key),y=after.get(key);
  const fields=[...new Set([...Object.keys(x||{}),...Object.keys(y||{})])].filter(k=>canonical(x?.[k])!==canonical(y?.[k]));
  if(fields.length)changes.push({section:key,fields});
 }
 const target=a.pages.find(p=>p.slug&&p.sections.some(s=>s.type==='text'))||a.pages[0];
 const section=target.sections.find(s=>s.type==='text')||target.sections.find(s=>s.type==='hero')||target.sections[0];
 const metadata=model=>{
  const {pages,sections,...site}=model;
  return {site,pages:pages.map(({sections,...page})=>page)};
 };
 const metadataUnchanged=canonical(metadata(a))===canonical(metadata(b));
 const exact=metadataUnchanged&&changes.length===1&&changes[0].section===target.id+'/'+section.id&&changes[0].fields.length===1&&changes[0].fields[0]==='title';
 results.push({site,target:target.id+'/'+section.id,exactRequestedSectionOnly:exact,metadataUnchanged,changes});
 fs.writeFileSync(path.join(folder,'edit-audit.json'),JSON.stringify(results.at(-1),null,2));
}
console.log(JSON.stringify(results,null,2));
