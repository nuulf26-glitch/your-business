import { applyWebsiteVisualReview } from './website-visual-review';

export type VisualFrame = {pageId:string; device:'desktop'|'tablet'|'mobile'; image:string};
export const VISUAL_CRITERIA=['prompt adherence','industry relevance','originality','layout','typography','imagery',
 'brand consistency','responsive design','accessibility','navigation and functionality','content','editing','SEO'] as const;
export type VisualAssessment = {findings:string[]; corrections:unknown[];
  criteria?:Array<{name:string;score:number|null;evidence:string}>};
export type VisualRenderer = (model:Record<string,any>)=>Promise<VisualFrame[]>;
export type VisualReviewer = (frames:VisualFrame[], model:Record<string,any>)=>Promise<VisualAssessment>;

// Ignore only the design fields the correction adapter is allowed to change.
// All other data, including section contents, links, navigation and business
// references, must survive. Sibling order may change, but identities may not.
function protectedWebsite(model:Record<string,any>) {
  const copy=structuredClone(model);
  delete copy.productPageLayout;
  delete copy.sections; // legacy alias of the first page
  const scrub=(sections:any[]):any[]=>sections.map(s=>{
    const section={...s};
    delete section.heroLayout;
    delete section.folioLayout;
    delete section.storySpec;
    if(section.style){section.style={...section.style};delete section.style.paddingY;
      if(!Object.keys(section.style).length)delete section.style;}
    if(section.responsive){
      section.responsive=structuredClone(section.responsive);
      if(section.responsive.phone){delete section.responsive.phone.paddingY;
        if(!Object.keys(section.responsive.phone).length)delete section.responsive.phone;}
      if(!Object.keys(section.responsive).length)delete section.responsive;
    }
    if(Array.isArray(section.children))section.children=scrub(section.children);
    return section;
  }).sort((a,b)=>String(a.id).localeCompare(String(b.id)));
  if(Array.isArray(copy.pages))copy.pages=copy.pages.map((page:any)=>({...page,
    sections:scrub(page.sections||[])}));
  return JSON.stringify(copy);
}

export function compareVisualCandidates(initial:Record<string,any>,candidate:Record<string,any>,
  before:VisualAssessment,after:VisualAssessment) {
  const regressions:Array<{criterion:string;before:number;after:number}>=[];
  const improvements:Array<{criterion:string;before:number;after:number}>=[];
  const missing:string[]=[];
  for(const name of VISUAL_CRITERIA){
    const a=before.criteria?.find(c=>c.name.toLowerCase()===name.toLowerCase());
    const b=after.criteria?.find(c=>c.name.toLowerCase()===name.toLowerCase());
    const valid=(score:unknown):score is number=>typeof score==='number'&&Number.isFinite(score)&&score>=0&&score<=10;
    if(!valid(a?.score)||!valid(b?.score)){missing.push(name);continue;}
    const entry={criterion:name,before:a.score,after:b.score};
    if(b.score<a.score)regressions.push(entry);
    if(b.score>a.score)improvements.push(entry);
  }
  const contentPreserved=protectedWebsite(initial)===protectedWebsite(candidate);
  // Missing evidence on a previously scored criterion is itself a regression.
  const lostEvidence=missing.filter(name=>typeof before.criteria?.find(c=>
    c.name.toLowerCase()===name.toLowerCase())?.score==='number');
  const accepted=contentPreserved&&!regressions.length&&!lostEvidence.length&&improvements.length>0;
  return {accepted,contentPreserved,regressions,improvements,unscored:missing,lostEvidence,
    bestVersion:accepted?1:0};
}

// Keep both versions and the decision in the durable job. One correction and
// reassessment at most; uncertainty returns the original rather than degrading it.
export async function runVisualCorrection(initial:Record<string,any>,render:VisualRenderer,review:VisualReviewer,
  checkpoint:(stage:string,value:unknown)=>Promise<void>=async()=>undefined,productIds:string[]=[],
  devices:Array<VisualFrame['device']>=['desktop','mobile']) {
  const verify=async(model:Record<string,any>)=>{
    const frames=await render(model);
    const pages=[...(model.pages||[]).map((p:any)=>p.id),...productIds.map(id=>'product:'+id)];
    if(!model.pages?.length||frames.length!==pages.length*devices.length||pages.some((id:string)=>
      devices.some(device=>frames.filter(f=>f.pageId===id&&f.device===device&&
        typeof f.image==='string'&&/^data:image\/(?:png|jpeg);base64,/.test(f.image)).length!==1)))
      throw Error('Complete viewport evidence is required.');
    return {assessment:await review(frames,model)};
  };
  const first=await verify(initial);
  await checkpoint('reviewed',first.assessment);
  await checkpoint('candidate-v0',{version:0,model:initial,assessment:first.assessment});
  const proposed=applyWebsiteVisualReview(initial,first.assessment.corrections,productIds);
  if(!proposed.changes.length){
    await checkpoint('best-candidate',{version:0,reason:'No applicable correction.'});
    return {model:initial,changes:[],assessment:first.assessment,bestVersion:0,comparison:null};
  }
  await checkpoint('corrected',proposed.model);
  await checkpoint('candidate-v1',{version:1,model:proposed.model,changes:proposed.changes});
  let final:Awaited<ReturnType<typeof verify>>;
  try { final=await verify(proposed.model); }
  catch {
    // Do not redispatch an uncertain review. Its reservation remains in the
    // spending ledger; the already reviewed original is safe to deliver.
    await checkpoint('best-candidate',{version:0,reason:'Correction reassessment unavailable; original retained.'});
    return {model:initial,changes:[],assessment:first.assessment,bestVersion:0,comparison:null};
  }
  await checkpoint('reassessed',final.assessment);
  const comparison=compareVisualCandidates(initial,proposed.model,first.assessment,final.assessment);
  await checkpoint('candidate-comparison',comparison);
  await checkpoint('best-candidate',{version:comparison.bestVersion,
    reason:comparison.accepted?'Comparable evidence improved without a regression.':'Correction rejected; original retained.'});
  return {model:comparison.accepted?proposed.model:initial,changes:comparison.accepted?proposed.changes:[],
    assessment:comparison.accepted?final.assessment:first.assessment,bestVersion:comparison.bestVersion,comparison};
}
