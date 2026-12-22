// Combine only verified corrected homepage captures with unchanged page evidence.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve('artifacts/visual-builder/commercial-live'),run=fs.readFileSync(path.join(root,'current-run'),'utf8').trim();
if(!/^[a-f0-9]{32}$/.test(run))throw Error('Invalid run.');
for(const site of ['fashion','jewelry']){
 const dest=path.join(root,run,'replay',site),src=path.join(root,run,'hero-only',site);
 const before=JSON.parse(fs.readFileSync(path.join(dest,'evidence.json'))),after=JSON.parse(fs.readFileSync(path.join(src,'evidence.json')));
 if(after.errors.length||after.checks.some(c=>!c.pass)||after.pages.length!==3||after.pages.some(p=>p.overflow||p.accessibility.some(v=>['serious','critical'].includes(v.impact))))
  throw Error('Corrected homepage checks incomplete.');
 if(fs.existsSync(path.join(dest,'before-hero-evidence.json')))throw Error('Already merged.');
 fs.writeFileSync(path.join(dest,'before-hero-evidence.json'),JSON.stringify(before,null,2));
 for(const p of after.pages){
  const old=before.pages.find(x=>x.route===p.route&&x.device===p.device);
  if(!old)throw Error('Original page missing.');
  fs.copyFileSync(path.join(dest,old.file),path.join(dest,'before-hero-'+old.file));
  fs.copyFileSync(path.join(src,p.file),path.join(dest,old.file));
  Object.assign(old,{...p,file:old.file});
 }
 before.source='Fresh AI output with recorded edit. Homepage hero corrected deterministically and re-rendered; other pages unchanged.';
 fs.writeFileSync(path.join(dest,'evidence.json'),JSON.stringify(before,null,2));
 console.log(site,'corrected homepage merged');
}
