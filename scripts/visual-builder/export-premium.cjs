const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const root=path.resolve('artifacts/visual-builder/rich-live'),run=fs.readFileSync(path.resolve('artifacts/visual-builder/premium-live/current-run'),'utf8').trim();
if(!/^[a-f0-9]{32}$/.test(run))throw Error('Invalid run.');
const out=path.resolve('docs/qa/premium-art-direction-20261223');fs.mkdirSync(out,{recursive:true});
function exportImage(src,dest){
 const header=Buffer.alloc(24),fd=fs.openSync(src,'r');fs.readSync(fd,header,0,24,0);fs.closeSync(fd);
 const height=header.readUInt32BE(20),width=header.readUInt32BE(16);
 if(height<=12000){execFileSync('sips',['-s','format','jpeg','-s','formatOptions','85',src,'--out',dest],{stdio:'ignore'});return [path.basename(dest)];}
 const stem=dest.replace(/\.jpg$/,'');
 execFileSync('magick',[src,'-crop',`${width}x12000`,'+repage','-quality','85',`${stem}-part-%d.jpg`],{stdio:'ignore'});
 return Array.from({length:Math.ceil(height/12000)},(_,i)=>path.basename(`${stem}-part-${i}.jpg`));
}
for(const site of ['fashion','jewelry','restaurant','technology']){
 const src=path.join(root,run,'replay',site),dest=path.join(out,site);
 const evidence=JSON.parse(fs.readFileSync(path.join(src,'evidence.json'),'utf8'));
 if(evidence.checks.some(c=>!c.pass)||!evidence.pages.length)throw Error('Incomplete replay: '+site);
 fs.mkdirSync(dest,{recursive:true});
 const exports={};
 for(const file of fs.readdirSync(src)){
  if(file.endsWith('.png'))exports[file]=exportImage(path.join(src,file),path.join(dest,file.replace(/\.png$/,'.jpg')));
  else if(/^(?:applied-corrections\.json|generated\.json)$/.test(file))fs.copyFileSync(path.join(src,file),path.join(dest,file));
 }
 const archive=path.join(root,run,site);
 for(const file of fs.readdirSync(archive))if(/^(?:visual-review\.json|final-visual-review\.json|(?:final-)?review-.*\.jpg)$/.test(file))fs.copyFileSync(path.join(archive,file),path.join(dest,file));
 const before=path.join(root,run,site,'page-0-desktop.png');
 if(fs.existsSync(before))exportImage(before,path.join(dest,'before-home-desktop.jpg'));
 for(const p of evidence.pages){p.files=exports[p.file];p.file=p.files[0];}
 fs.writeFileSync(path.join(dest,'evidence.json'),JSON.stringify(evidence,null,2)+'\n');
}
console.log(out);
