// Offline fixtures and a deterministic layout provider for reviewing the experiment.
// No network calls or model outputs are involved.
const fs=require('node:fs');
const {runCompositionExperiment}=require('../../backend/dist/website-composition');
const {buildAiWebsite}=require('../../backend/dist/ai-website-builder');
const fixtures=[
  {name:'Form Studio',description:'An independent jewelry designer offering sculptural silver commissions. Visitors can discuss a design idea.',
   industry:'jewelry',home:'Sculptural silver commissions',about:'The design approach',offering:'Commission inquiries',
   intro:'Discuss the shape and material you have in mind.',highlights:[{name:'Design discussion',description:'Share the shape and material you want to explore.'}],features:{}},
  {name:'Review Lane',description:'Software for small teams to review document approvals. Explain the request, review and decision workflow.',
   industry:'technology',home:'Review document approvals',about:'How teams review',offering:'The approval workflow',
   intro:'Follow a request through review and a decision.',highlights:[{name:'Request',description:'Submit a document for review.'},{name:'Decision',description:'Record the outcome of the review.'}],features:{}}
];
(async()=>{
 const out='artifacts/composition-demo';fs.mkdirSync(out,{recursive:true});
 const evidence=[];
 for(const [index,f] of fixtures.entries()){
  const website={industry:f.industry,features:f.features,
   palette:{primaryColor:'#365b68',backgroundColor:'#f1f4f5',textColor:'#20252a',headingFont:'Georgia',bodyFont:'Arial'},
   design:{composition:index?'product':'gallery'},
   pages:{home:{heading:f.home,intro:f.intro},about:{heading:f.about,intro:'Learn about the approach described here.'},
    offering:{heading:f.offering,intro:f.intro,highlights:f.highlights},contact:{heading:'Get in touch',intro:'Send your questions.'}}};
  const baseline=buildAiWebsite(website,f.name,f.description).model;
  const candidate=await runCompositionExperiment({name:f.name,description:f.description},async(stage,input)=>{
   if(stage==='direction')return {understanding:{audience:'Visitors',goal:f.offering,suppliedFacts:[f.description],missingFacts:[]},
    direction:{concept:f.home,typography:'Serif display',composition:'Editorial juxtaposition',imagery:'Subject matched editorial'},website};
   return {pages:input.inventory.map(page=>{
    const sections=page.sections, group=sections.filter(s=>s.groupable).slice(0,2);
    if(group.length!==2||group.some(s=>s.id===sections[0].id||s.id===sections.at(-1).id))
      return {pageId:page.pageId,blocks:[{layout:'stack',sectionIds:sections.map(s=>s.id)}]};
    const groupIds=group.map(s=>s.id), first=sections[0].id,last=sections.at(-1).id;
    return {pageId:page.pageId,blocks:[{layout:'stack',sectionIds:[first]},
      {layout:index?'pair':'lead',sectionIds:groupIds},
      {layout:'stack',sectionIds:sections.filter(s=>s.id!==first&&s.id!==last&&!groupIds.includes(s.id)).map(s=>s.id)},
      {layout:'stack',sectionIds:[last]}].filter(b=>b.sectionIds.length)};
   })};
  });
  for(const [arm,model] of [['baseline',baseline],['composition',candidate.model]])
   fs.writeFileSync(out+'/'+index+'-'+arm+'.json',JSON.stringify(model));
  evidence.push({name:f.name,baseline:baseline.pages[0].sections.map(s=>s.type),
    composition:candidate.model.pages[0].sections.map(s=>s.type),source:'Hand-authored mock plans'});
 }
 fs.writeFileSync(out+'/summary.json',JSON.stringify(evidence,null,2));
 console.log('Prepared two mock comparisons.');
})().catch(e=>{console.error(e.message);process.exitCode=1});
