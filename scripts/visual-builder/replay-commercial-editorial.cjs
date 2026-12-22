// Apply the same deterministic subject protection used by the compiler to
// saved edited outputs. Original AI responses and screenshots remain intact.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve('artifacts/visual-builder/commercial-live'),run=fs.readFileSync(path.join(root,'current-run'),'utf8').trim();
if(!/^[a-f0-9]{32}$/.test(run))throw Error('Invalid run.');
const {protectEditorialHeroSubject}=require('../../backend/dist/flexible-website-generator');
const cases=require('../../tests/isolated-backend/commercial-live-cases.cjs');
for(const c of cases){
 if(!['fashion','jewelry','restaurant'].includes(c.key))continue;
 const dir=path.join(root,run,c.key),model=JSON.parse(fs.readFileSync(path.join(dir,'edited.json'),'utf8'));
 const changes=[];
 for(const page of model.pages)for(const hero of page.sections.filter(s=>s.type==='hero')){
  const before=hero.heroLayout;protectEditorialHeroSubject(hero,c.brief);
  if(before!==hero.heroLayout)changes.push([page.slug,before,hero.heroLayout]);
 }
 model.sections=model.pages[0].sections;
 fs.writeFileSync(path.join(dir,'corrected.json'),JSON.stringify(model,null,2));
 console.log(c.key,changes);
}
