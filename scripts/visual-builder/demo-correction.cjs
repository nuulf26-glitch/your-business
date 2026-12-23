// Non-billable demonstration of the actual renderer and bounded correction.
const fs=require('node:fs'),path=require('node:path');
const {runVisualCorrection}=require('../../backend/dist/visual-correction-pipeline');
const model={brandName:'Northline Studio',language:'en',designSystem:'editorial-v1',designProfile:'objects',
 primaryColor:'#342a26',backgroundColor:'#f6f0e9',textColor:'#211b17',
 pages:[{id:'home',slug:'',title:'Home',sections:[{id:'hero',type:'hero',title:'Objects in silver',body:'Explore the studio collection.'}]},
 {id:'collection',slug:'collection',title:'Collection',sections:[{id:'intro',type:'about',title:'The collection',body:'A study of form and material.'}]}]};
model.sections=model.pages[0].sections;
const dir=path.resolve('artifacts/visual-builder/correction-demo');fs.mkdirSync(dir,{recursive:true});
let round=0;
async function render(m){
 const r=await fetch('http://127.0.0.1:4781/render',{method:'POST',headers:{authorization:'Bearer '+process.env.CYB_VISUAL_RENDERER_TOKEN,'content-type':'application/json'},body:JSON.stringify({model:m})});
 if(!r.ok)throw Error('Renderer failed');
 const {frames}=await r.json();round++;
 for(const f of frames)fs.writeFileSync(path.join(dir,round+'-'+f.pageId+'-'+f.device+'.png'),Buffer.from(f.image.split(',')[1],'base64'));
 return frames;
}
runVisualCorrection(model,render,async()=>({findings:['Mobile introduction spacing'],corrections:round===1?[{pageId:'collection',sectionId:'intro',action:'responsive-compact',reason:'Reduce mobile spacing'}]:[]}))
 .then(r=>console.log('Rendered',round,'rounds;',r.changes.length,'mock correction. Evidence:',dir))
 .catch(e=>{console.error(e.message);process.exitCode=1;});
