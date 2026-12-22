// Export rendered QA evidence for review. All records are synthetic and isolated.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const root=path.resolve('artifacts/visual-builder/commercial-live');
const run=fs.readFileSync(path.join(root,'current-run'),'utf8').trim();
if(!/^[a-f0-9]{32}$/.test(run))throw Error('Invalid run.');
const out=path.resolve('docs/qa/commercial-live-20261223');
fs.mkdirSync(out,{recursive:true});
for(const site of ['fashion','jewelry','restaurant','technology']){
 const src=path.join(root,run,'replay',site),dest=path.join(out,site);
 if(!fs.existsSync(path.join(src,'evidence.json')))continue;
 fs.mkdirSync(dest,{recursive:true});
 const evidence=JSON.parse(fs.readFileSync(path.join(src,'evidence.json'),'utf8'));
 for(const file of fs.readdirSync(src)){
  if(file.endsWith('.png')){
   const jpg=file.replace(/\.png$/,'.jpg');
   execFileSync('sips',['-s','format','jpeg','-s','formatOptions','85',path.join(src,file),'--out',path.join(dest,jpg)],{stdio:'ignore'});
  }else if(/^automated-review(?:-v2)?\.json$/.test(file)||/^review-.*\.jpg$/.test(file))fs.copyFileSync(path.join(src,file),path.join(dest,file));
 }
 for(const file of (site==='technology'?['page-0-desktop.png','page-2-desktop.png','page-4-desktop.png']:site==='restaurant'?['page-0-desktop.png','page-2-desktop.png']:['page-0-desktop.png'])){
  const original=path.join(root,run,site,file);
  if(fs.existsSync(original))execFileSync('sips',['-s','format','jpeg','-s','formatOptions','85',original,'--out',path.join(dest,'before-'+file.replace(/\.png$/,'.jpg'))],{stdio:'ignore'});
 }
 for(const p of evidence.pages)p.file=p.file.replace(/\.png$/,'.jpg');
 fs.writeFileSync(path.join(dest,'evidence.json'),JSON.stringify(evidence,null,2)+'\n');
 for(const file of ['generated.json','edited.json','published.json','corrected.json','edit-audit.json']){
  const srcFile=path.join(root,run,site,file);
  if(fs.existsSync(srcFile))fs.copyFileSync(srcFile,path.join(dest,file));
 }
 const liveEvidence=path.join(root,run,site,'evidence.json');
 if(fs.existsSync(liveEvidence))fs.copyFileSync(liveEvidence,path.join(dest,'live-journey.json'));
 for(const kind of ['detail-only','journey-only']){
  const extra=path.join(root,run,kind,site);
  if(!fs.existsSync(path.join(extra,'evidence.json')))continue;
  const ev=JSON.parse(fs.readFileSync(path.join(extra,'evidence.json'),'utf8'));
  for(const p of ev.pages){
   const jpg=p.file.replace(/\.png$/,'.jpg');
   execFileSync('sips',['-s','format','jpeg','-s','formatOptions','85',path.join(extra,p.file),'--out',path.join(dest,jpg)],{stdio:'ignore'});
   p.file=jpg;
  }
  fs.writeFileSync(path.join(dest,kind+'-evidence.json'),JSON.stringify(ev,null,2)+'\n');
 }
}
console.log(out);
