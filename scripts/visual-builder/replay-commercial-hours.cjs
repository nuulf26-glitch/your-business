// Reapply the deterministic hours repair to the saved restaurant output.
// This script has no provider access and never requests a generation.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve('artifacts/visual-builder/commercial-live');
const run=fs.readFileSync(path.join(root,'current-run'),'utf8').trim();
if(!/^[a-f0-9]{32}$/.test(run))throw Error('Invalid run.');
const file=path.join(root,run,'restaurant','corrected.json');
const model=JSON.parse(fs.readFileSync(file,'utf8'));
const {completeIndustryJourneys}=require('../../backend/dist/flexible-website-generator');
const brief=require('../../tests/isolated-backend/commercial-live-cases.cjs').find(c=>c.key==='restaurant').brief;
completeIndustryJourneys(model,{brief,language:'en',assets:[],capabilities:{menu:true,booking:true,hours:true}});
if(!model.pages.some(p=>p.sections.some(s=>s.type==='hours')))throw Error('Hours repair missing.');
fs.writeFileSync(file,JSON.stringify(model,null,2));
