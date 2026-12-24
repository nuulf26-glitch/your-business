// Compare saved provider decisions with the compiled staging website. No provider calls.
const fs=require('node:fs'),path=require('node:path'),{DatabaseSync}=require('node:sqlite');
const {PrismaClient}=require('../../backend/node_modules/@prisma/client');
const url=new URL(process.env.DATABASE_URL||'postgresql://invalid');
if(process.env.NODE_ENV!=='test'||url.hostname!=='127.0.0.1'||url.pathname!=='/cyb_live_qa')throw Error('Isolated QA required.');
const run=process.env.CYB_QA_RUN||'final-20261224-e';
if(!['final-20261224-e','final-20261224-f','final-20261224-g'].includes(run))throw Error('Invalid QA run.');
const root=path.resolve('.local-qa/live-provider',run),cache=path.dirname(root);
const guard=JSON.parse(fs.readFileSync(path.join(cache,'final-20261224-e/budget-guard.json')));
const ledger=new DatabaseSync('artifacts/visual-builder/budget.sqlite',{readOnly:true}),db=new PrismaClient();
const records=ledger.prepare("SELECT id,stage FROM reservations WHERE id>? AND status='completed' AND actual>0 ORDER BY id").all(guard.startId);
const outputs=records.flatMap(r=>{try{
 const digest=r.stage.slice('authenticated-live-'.length),data=JSON.parse(fs.readFileSync(path.join(cache,digest+'.json')));
 const text=data.output?.flatMap(o=>o.content||[]).filter(c=>c.type==='output_text').map(c=>c.text).join('\n');
 return [{id:r.id,raw:JSON.parse(text)}];
}catch{return [];}});
const flatten=sections=>(sections||[]).flatMap(s=>[s,...flatten(s.children)]);
(async()=>{try{
 for(const industry of process.argv.slice(2)){
  if(!['fashion','jewelry','restaurant','technology'].includes(industry))throw Error('Invalid industry.');
  const dir=path.join(root,industry),state=JSON.parse(fs.readFileSync(path.join(dir,'state.json')));
  const job=await db.websiteGenerationJob.findFirst({where:{requestId:state.requestId}}),model=job?.checkpoints?.generated;
  if(!model)throw Error('Generated checkpoint required.');
  const match=outputs.filter(o=>o.raw.artDirection&&o.raw.pages?.length<=model.pages.length&&
   o.raw.pages.every((p,i)=>p.title.trim()===model.pages[i].title));
  if(match.length!==1)throw Error('Unique draft provenance unavailable for '+industry);
  const draft=match[0],layout=outputs.find(o=>o.id>draft.id&&Array.isArray(o.raw.pages)&&o.raw.pages[0]?.nodes);
  const pages=draft.raw.pages.map((p,i)=>({title:p.title,sections:p.sections.map((s,j)=>{
   const compiled=flatten(model.pages[i].sections).find(x=>x.id==='section-'+i+'-'+j);
   return {type:s.type,requestedStory:s.storyLayout,requestedMobile:s.storyMobile,requestedSide:s.storySide,
    requestedCatalog:s.catalogPresentation,requestedPresentation:s.sectionPresentation,
    compiledStory:compiled?.storySpec||null,compiledCatalog:compiled?.folioLayout||null};
  })}));
  const countGrid=nodes=>(nodes||[]).reduce((n,x)=>n+(x.kind==='grid'?1+countGrid(x.children):0),0);
  const result={source:'Saved live provider draft compared with compiled generated checkpoint',draftReservation:draft.id,
   artDirection:draft.raw.artDirection,layoutReservation:layout?.id||null,
   plannedGrids:layout?.raw.pages.map(p=>({page:p.pageId,grids:countGrid(p.nodes)}))||[],
   compiledGrids:model.pages.map(p=>({page:p.id,grids:flatten(p.sections).filter(s=>s.type==='group').length})),pages,
   layoutDecision:job.result?.quality?.layoutDecision||null,retainedArtDirection:!!model.artDirection,
   limitation:'A compiled choice can be constrained by available assets or compiler repair. Grid counts alone do not prove the plan was accepted.'};
  fs.writeFileSync(path.join(dir,'design-provenance.json'),JSON.stringify(result,null,2),{mode:0o600});
  console.log(industry,'draft and layout provenance recorded');
 }
}finally{ledger.close();await db.$disconnect();}})().catch(e=>{console.error(e.message);process.exitCode=1;});
