// Reproducible evidence for reviewers. Measurements never assign aesthetic scores.
const fs=require('node:fs');
const path=require('node:path');
const before=require('./paid-pilot-fixtures.json');
const after=require('./paid-after.generated.json');
const out=process.argv[2] || '/private/tmp/cyb-calibration.json';
const words=s=>String(s||'').toLowerCase().match(/[\p{L}\p{N}]+/gu)||[];
function overlap(a,b){
  const x=new Set(words(a)),y=new Set(words(b));
  return x.size&&y.size?[...x].filter(w=>y.has(w)).length/new Set([...x,...y]).size:0;
}
function measure(model){
  const pages=model.pages||[],hero=pages[0]?.sections.find(s=>s.type==='hero');
  const sections=pages.flatMap(p=>p.sections.filter(s=>s.type!=='footer'));
  const pageTexts=pages.map(p=>p.sections.filter(s=>s.type!=='footer').map(s=>s.title+' '+s.body).join(' '));
  const pairs=[];
  for(let i=0;i<pageTexts.length;i++)for(let j=i+1;j<pageTexts.length;j++)pairs.push({pages:[pages[i].id,pages[j].id],jaccard:+overlap(pageTexts[i],pageTexts[j]).toFixed(3)});
  return {
    promptAdherence:{review:'Compare supplied brief with page content'},
    industryRelevance:{heroAlt:hero?.alt||null,heroImage:hero?.image||null},
    originality:{profile:model.designProfile||null,composition:hero?.composition,variant:hero?.variant},
    layout:{sectionsPerPage:pages.map(p=>[p.id,p.sections.length])},
    typography:{headingFont:model.headingFont,bodyFont:model.bodyFont,heroFont:hero?.style?.fontFamily},
    imagery:{assets:[...new Set(sections.flatMap(s=>[s.image,...(s.media||[]).map(m=>m.url)]).filter(Boolean))]},
    brand:{name:model.brandName,primary:model.primaryColor,background:model.backgroundColor,logo:!!model.logo},
    responsive:{review:'See browser-results.json and screenshots'},
    accessibility:{review:'See axe results and keyboard/AX evidence; human AT review required'},
    navigation:{missingTargets:sections.filter(s=>s.targetPageId&&!pages.some(p=>p.id===s.targetPageId)).map(s=>s.id)},
    content:{pageWordCounts:pages.map((p,i)=>[p.id,words(pageTexts[i]).length]),pageOverlap:pairs},
    editing:{uniqueSectionIds:new Set(sections.map(s=>s.id)).size,sectionCount:sections.length},
    seo:{pages:pages.map(p=>({id:p.id,titleLength:(p.seoTitle||'').length,descriptionLength:(p.description||'').length})),
      uniqueTitles:new Set(pages.map(p=>p.seoTitle).filter(Boolean)).size}
  };
}
const reviews=before.map((site,i)=>({site:site.index,name:site.name,brief:site.brief,before:measure(site.model),after:measure(after[i].model)}));
const fingerprints=reviews.map(r=>JSON.stringify(r.after.originality));
fs.writeFileSync(out,JSON.stringify({method:'Descriptive measurements only. No automatic aesthetic ratings.',distinctProfileCompositionPairs:new Set(fingerprints).size,reviews},null,2)+'\n');
