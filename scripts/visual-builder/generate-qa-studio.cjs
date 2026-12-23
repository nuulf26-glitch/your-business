// Explicitly invoked synthetic QA asset generation. Never used for merchant assets.
// Each sheet contains four independently specified fictional products.
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto'),{execFileSync}=require('node:child_process');
const fixtures=require('../../tests/fixtures/rich-merchant-catalogs.cjs');
const {openLedger,reserve,recordImage}=require('./budget.cjs');
const {stagingBridge}=require('./staging-bridge.cjs');
const model='gpt-image-2.6-sunburst';
const root=path.resolve('artifacts/visual-builder/qa-studio'),out=path.resolve('public/images/qa-studio');
fs.mkdirSync(root,{recursive:true,mode:0o700});fs.mkdirSync(out,{recursive:true});
const db=openLedger(path.resolve('artifacts/visual-builder/budget.sqlite'));
const selected=process.argv[2]||'all';
const sheets=['fashion','jewelry'].flatMap(site=>Array.from({length:Math.ceil(fixtures[site].length/4)},(_,i)=>({
 site,index:i,items:fixtures[site].slice(i*4,i*4+4)
}))).filter(s=>selected==='all'||selected===s.site+'-'+s.index);
if(!sheets.length)throw Error('Unknown sheet.');
async function main(){
 const bridge=stagingBridge();
 try{
  for(const {site,index,items} of sheets){
   const label=site+'-'+index;
   const prompt='Create a square 2 by 2 contact sheet of FOUR distinct premium '+site+
    ' ecommerce product photographs for fictional QA products. Exactly four equally sized square panels, edge-to-edge, no gutters, no text, no labels, no borders, no logos. '+
    'Each quadrant is a separate clean studio photograph, centered product fully visible with generous cropping safety. '+
    'Use coherent soft directional studio lighting and restrained warm neutral backgrounds. '+
    (site==='fashion'?'Photograph each garment on a neutral mannequin or as a carefully styled flat lay, show the specified silhouette and fabric. ':
     'Macro jewelry product photography, precise metalwork and stones, each piece entirely visible. ')+
    'Quadrants in reading order top left, top right, bottom left, bottom right: '+
    items.map((p,i)=>`${i+1}. ${p.name}. ${p.description} Material: ${p.productDetails.material}. ${p.productDetails.dimensions||p.productDetails.colors||''}`).join(' ');
   const body={model,n:1,size:'1024x1024',quality:'high',output_format:'webp',prompt};
   const serialized=JSON.stringify(body),digest=createHash('sha256').update('/v1/images/generations\n'+serialized).digest('hex');
   const file=path.join(root,label+'.webp'),identity='qa-studio-'+digest;
   if(!fs.existsSync(file)){
    const old=db.prepare('SELECT id FROM reservations WHERE stage=?').get(identity);
    if(old){console.log(label+' skipped, unresolved checkpoint');continue;}
    const id=reserve(db,model,identity,5_000_000);
    fs.writeFileSync(path.join(root,label+(fs.existsSync(path.join(root,label+'.identity'))?'-replacement':'')+'.identity'),JSON.stringify({id:Number(id),digest}),{mode:0o600,flag:'wx'});
    try{
     const response=await bridge.fetch('https://api.openai.com/v1/images/generations',{method:'POST',body:serialized});
     const data=await response.json();
     recordImage(db,id,data.usage,response.ok?'completed':'provider-error');
     const bytes=Buffer.from(data.data?.[0]?.b64_json||'','base64');
     if(!response.ok||bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,12)!=='WEBP')throw Error('Invalid image response.');
     fs.writeFileSync(file+'.tmp',bytes,{mode:0o600});fs.renameSync(file+'.tmp',file);
    }catch{
     if(db.prepare('SELECT status FROM reservations WHERE id=?').get(id).status==='reserved')recordImage(db,id,null,'network-failure');
     throw Error(label+' failed. Reservation retained; no automatic retry.');
    }
   }
   for(let i=0;i<items.length;i++){
    const x=i%2*512,y=Math.floor(i/2)*512;
    execFileSync('magick',[file,'-crop',`512x512+${x}+${y}`,'+repage','-quality','90',
     path.join(out,`${site}-${index*4+i}.jpg`)],{stdio:'ignore'});
    execFileSync('magick',[path.join(out,`${site}-${index*4+i}.jpg`),'-gravity','center',
     '-crop','360x360+0+0','+repage','-resize','512x512','-quality','90',
     path.join(out,`${site}-${index*4+i}-detail.jpg`)],{stdio:'ignore'});
   }
   console.log(label+' saved');
  }
 }finally{bridge.close();db.close();}
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
