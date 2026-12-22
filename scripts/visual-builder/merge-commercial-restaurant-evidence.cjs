// Preserve the first assessment and promote only the verified restaurant replay.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve('artifacts/visual-builder/commercial-live'),run=fs.readFileSync(path.join(root,'current-run'),'utf8').trim();
if(!/^[a-f0-9]{32}$/.test(run))throw Error('Invalid run.');
const src=path.join(root,run,'restaurant-only','restaurant'),dest=path.join(root,run,'replay','restaurant'),backup=path.join(root,run,'before-restaurant-review');
const ev=JSON.parse(fs.readFileSync(path.join(src,'evidence.json')));
if(ev.errors.length||ev.checks.some(c=>!c.pass)||!ev.checks.some(c=>c.name==='published booking form and confirmation'&&c.pass)||!ev.pages.length)
 throw Error('Corrected restaurant journey is incomplete.');
if(fs.existsSync(backup))throw Error('Already promoted.');
fs.cpSync(dest,backup,{recursive:true});
for(const device of ['desktop','mobile'])fs.copyFileSync(path.join(dest,'review-'+device+'.jpg'),path.join(dest,'review-v1-'+device+'.jpg'));
for(const f of fs.readdirSync(src))fs.copyFileSync(path.join(src,f),path.join(dest,f));
ev.source='Fresh AI output and recorded edit with corrected editorial visit-page composition; booking verified in browser and API.';
fs.writeFileSync(path.join(dest,'evidence.json'),JSON.stringify(ev,null,2));
console.log('Restaurant corrected evidence promoted.');
