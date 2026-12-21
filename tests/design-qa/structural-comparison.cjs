// Compare editable page structure, ignoring IDs, colors and imagery. No AI calls.
const fs=require('node:fs');
const rows=JSON.parse(fs.readFileSync('tests/design-qa/synthetic.generated.json','utf8'));
const signature=page=>page.sections.filter(s=>s.type!=='footer').map(s=>({
  type:s.type, layout:s.variant||'standard', items:Array.isArray(s.items)?s.items.length:0,
  destination:s.targetPageId||null, catalog:s.dataSource||null
}));
const sites=rows.map(r=>({name:r.name,industry:r.industry,profile:r.model.designProfile,
  pages:r.model.pages.map(p=>({purpose:p.id,structure:signature(p)}))}));
const pairs=[];
for(let i=0;i<sites.length;i++)for(let j=i+1;j<sites.length;j++){
  if(sites[i].industry!==sites[j].industry)continue;
  const common=sites[i].pages.filter(p=>sites[j].pages.some(q=>q.purpose===p.purpose));
  const different=common.filter(p=>JSON.stringify(p.structure)!==JSON.stringify(sites[j].pages.find(q=>q.purpose===p.purpose).structure)).map(p=>p.purpose);
  pairs.push({sites:[sites[i].name,sites[j].name],differentPages:different,comparedPages:common.length});
}
const result={method:'Synthetic hand-authored plans. Section types, layouts, item counts, destinations and catalog sources only. Differences do not establish visual originality.',sites,pairs};
fs.mkdirSync('artifacts/structural-comparison',{recursive:true});
fs.writeFileSync('artifacts/structural-comparison/structures.json',JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(pairs));
