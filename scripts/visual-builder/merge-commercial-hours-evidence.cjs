// Promote only the verified, non-billable restaurant hours replay.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve('artifacts/visual-builder/commercial-live');
const run=fs.readFileSync(path.join(root,'current-run'),'utf8').trim();
if(!/^[a-f0-9]{32}$/.test(run))throw Error('Invalid run.');
const src=path.join(root,run,'restaurant-only','restaurant'),dest=path.join(root,run,'replay','restaurant');
const ev=JSON.parse(fs.readFileSync(path.join(src,'evidence.json')));
if(ev.errors.length||ev.checks.some(c=>!c.pass)||!ev.checks.some(c=>c.name==='published merchant opening hours')||!ev.pages.length)
 throw Error('Corrected hours verification incomplete.');
if(fs.existsSync(path.join(dest,'before-hours-evidence.json')))throw Error('Already promoted.');
fs.copyFileSync(path.join(dest,'evidence.json'),path.join(dest,'before-hours-evidence.json'));
for(const p of ev.pages)fs.copyFileSync(path.join(dest,p.file),path.join(dest,'before-hours-'+p.file));
for(const p of ev.pages)fs.copyFileSync(path.join(src,p.file),path.join(dest,p.file));
ev.source='Fresh AI output with recorded edit and deterministic merchant-hours repair. Hours and booking verified in browser.';
fs.writeFileSync(path.join(dest,'evidence.json'),JSON.stringify(ev,null,2));
