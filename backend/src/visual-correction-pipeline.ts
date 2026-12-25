import { applyWebsiteVisualReview, heroMediaSources } from './website-visual-review';
import { validateLayoutSpec } from './layout-policy';
import { validateStorySpec } from './editorial-story';

export type VisualFrame = {pageId:string; device:'desktop'|'tablet'|'mobile'; image:string; storyCropRisks?:string[];
  sectionSpacing?:Array<{id:string;top:number;bottom:number}>};
export const VISUAL_CRITERIA=['prompt adherence','industry relevance','originality','layout','typography','imagery',
 'brand consistency','responsive design','accessibility','navigation and functionality','content','editing','SEO'] as const;
export type VisualCriterion = {name:string;score:number|null;evidence:string};
export type VisualAssessment = {findings:string[]; corrections:unknown[];
  criteria?:VisualCriterion[];
  groups?:Array<{pageIds:string[];criteria:VisualCriterion[]}>};
export type VisualRenderer = (model:Record<string,any>)=>Promise<VisualFrame[]>;
export type VisualReviewer = (frames:VisualFrame[], model:Record<string,any>)=>Promise<VisualAssessment>;

// Adjacent generated headings and paragraphs can accumulate large vertical
// padding before a form. Use measured padding at every viewport, and retain
// the phone spacing. Never alter media, copy, or the order of sections.
export function withMeasuredFlowCorrections(model:Record<string,any>,frames:VisualFrame[],proposals:unknown[]) {
  const fixes:any[]=[];
  for(const page of model.pages||[]){
    const views=frames.filter(f=>f.pageId===page.id);
    const desktop=views.find(f=>f.device==='desktop'),phone=views.find(f=>f.device==='mobile');
    if(!desktop?.sectionSpacing||!phone?.sectionSpacing)continue;
    const sections=page.sections||[];
    for(let i=0;i<sections.length-1;i++){
      const current=sections[i],next=sections[i+1];
      if(!['heading','text'].includes(current.type)||!['text','contact','cta'].includes(next.type))continue;
      const measure=(frame:VisualFrame,id:string)=>frame.sectionSpacing?.find(s=>s.id===id);
      const a=measure(desktop,current.id),b=measure(desktop,next.id),m=measure(phone,current.id);
      if(!a||!b||!m||a.bottom+b.top<112||a.top!==a.bottom||m.top!==m.bottom||m.top>32||
        (current.style?.paddingY!=null&&current.style.paddingY!==64)||
        current.responsive?.ipad?.paddingY!=null||current.responsive?.phone?.paddingY!=null&&current.responsive.phone.paddingY!==m.top)continue;
      if(views.some(v=>v.device==='tablet'&&(!measure(v,current.id)||!measure(v,next.id)||
        measure(v,current.id)!.bottom+measure(v,next.id)!.top<112)))continue;
      fixes.push({pageId:page.id,sectionId:current.id,action:'normal',phonePaddingY:m.top,
        reason:'Measured adjacent sections have excessive vertical padding on larger screens.'});
    }
  }
  const targets=new Set(fixes.map(p=>p.pageId+'\0'+p.sectionId));
  return [...fixes,...proposals.filter((p:any)=>!targets.has(p?.pageId+'\0'+p?.sectionId))];
}

function verifiedFlowImprovement(changes:Array<{pageId:string;sectionId:string;action:string}>,
  before:VisualFrame[],after:VisualFrame[],fixes:unknown[]){
  const measured=new Set((fixes as any[]).filter(p=>p.action==='normal'&&Number.isFinite(p.phonePaddingY))
    .map(p=>p.pageId+'\0'+p.sectionId));
  const applied=changes.filter(c=>measured.has(c.pageId+'\0'+c.sectionId)&&c.action==='normal');
  // Other changes still require a scored improvement of their own.
  if(!applied.length||applied.length!==changes.length)return false;
  return applied.every(c=>{
    const views=before.filter(f=>f.pageId===c.pageId);
    return views.some(f=>f.device==='desktop')&&views.some(f=>f.device==='mobile')&&views.every(f=>{
      const old=f.sectionSpacing?.find(s=>s.id===c.sectionId);
      const next=after.find(n=>n.pageId===f.pageId&&n.device===f.device)?.sectionSpacing?.find(s=>s.id===c.sectionId);
      return !!old&&!!next&&next.top<=old.top&&next.bottom<=old.bottom&&
        (f.device!=='desktop'||old.bottom-next.bottom>=16);
    });
  });
}

// Browser-measured mobile clipping is actionable without another provider
// call. Preserve the desktop composition and all source images. Never mix
// competing operations on the same section.
export function withMobileCropCorrections(model:Record<string,any>,frames:VisualFrame[],proposals:unknown[]) {
  const result=[...proposals];
  const flatten=(sections:any[]):any[]=>sections.flatMap(s=>[s,...(Array.isArray(s.children)?flatten(s.children):[])]);
  for(const frame of frames){
    if(frame.device!=='mobile'||!Array.isArray(frame.storyCropRisks))continue;
    const page=model.pages?.find((p:any)=>p.id===frame.pageId);
    if(!page)continue;
    for(const id of frame.storyCropRisks.slice(0,200)){
      const section=flatten(page.sections||[]).find(s=>s.id===id);
      if(!section?.storySpec||section.dataSource==='catalog'||section.storySpec.mobile==='stack'||
        !['about','text','gallery'].includes(section.type)||model.folioSystem!=='folio-v1')continue;
      const existing=result.filter((p:any)=>p?.pageId===frame.pageId&&p.sectionId===id) as any[];
      if(existing.length){
        if(existing.length===1&&existing[0].action==='story-layout'){
          const index=result.indexOf(existing[0]);result[index]={...existing[0],mobile:'stack'};
        }
        continue;
      }
      result.unshift({pageId:frame.pageId,sectionId:id,action:'story-layout',...section.storySpec,mobile:'stack',
        side:section.storySpec.side||'start',reason:'Mobile rendering clips the source image substantially; stack images at their native aspect ratio.'});
    }
  }
  return result;
}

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
    if(['group','container','columns'].includes(section.type))delete section.layoutSpec;
    delete section.layoutSpan;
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

// A hero may reuse one existing image from the same page. Verify the exact
// media record against the original before ignoring that presentation change.
function restoreVerifiedHeroMedia(initial:Record<string,any>,candidate:Record<string,any>) {
  const copy=structuredClone(candidate);
  const flatten=(sections:any[]):any[]=>sections.flatMap(s=>[s,...(Array.isArray(s.children)?flatten(s.children):[])]);
  for(const page of copy.pages||[]){
    const original=initial.pages?.find((p:any)=>p.id===page.id);
    if(!original)continue;
    const sections=flatten(original.sections||[]);
    for(const hero of flatten(page.sections||[]).filter(s=>s.type==='hero')){
      const before=sections.find(s=>s.id===hero.id);
      if(!before||before.type!=='hero'||before.interfacePreview||before.image||before.imageUrl||
        before.images?.length||before.media?.length||!Array.isArray(hero.media)||hero.media.length!==1)continue;
      const matched=heroMediaSources(original,hero.id).some(source=>
        JSON.stringify(sections.find(s=>s.id===source.sectionId)?.media?.[source.index])===JSON.stringify(hero.media[0]));
      if(matched){if(before.media===undefined)delete hero.media;else hero.media=structuredClone(before.media);}
    }
  }
  return copy;
}

export function compareVisualCandidates(initial:Record<string,any>,candidate:Record<string,any>,
  before:VisualAssessment,after:VisualAssessment) {
  // A reviewer can score an unchanged render higher. Ignore the legacy first-
  // page alias and key ordering when checking whether a candidate changed.
  const canonical=(model:Record<string,any>)=>{
    const copy={...model};delete copy.sections;
    const sort=(v:any):any=>Array.isArray(v)?v.map(sort):v&&typeof v==='object'?
      Object.fromEntries(Object.keys(v).sort().map(k=>[k,sort(v[k])])):v;
    return JSON.stringify(sort(copy));
  };
  const designChanged=canonical(initial)!==canonical(candidate);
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
  const validDesign=(sections:any[]):boolean=>sections.every(s=>{
    try{validateLayoutSpec(s);validateStorySpec(s);}catch{return false;}
    return !Array.isArray(s.children)||validDesign(s.children);
  });
  const contentPreserved=!!candidate.pages?.every((p:any)=>validDesign(p.sections||[]))&&
    protectedWebsite(initial)===protectedWebsite(restoreVerifiedHeroMedia(initial,candidate));
  // Aggregate scores can conceal a degraded page batch. Require the same
  // evidence coverage and reject a regression in any matching batch.
  const groupRegressions:Array<{pageIds:string[];criterion:string;before:number;after:number|null}>=[];
  if(before.groups||after.groups){
    const old=before.groups||[],next=after.groups||[];
    if(old.length!==next.length||new Set(old.map(g=>JSON.stringify(g.pageIds))).size!==old.length)
      groupRegressions.push({pageIds:[],criterion:'evidence coverage',before:10,after:null});
    for(const group of old){
      const match=next.find(g=>JSON.stringify(g.pageIds)===JSON.stringify(group.pageIds));
      if(!match){groupRegressions.push({pageIds:group.pageIds,criterion:'evidence coverage',before:10,after:null});continue;}
      for(const c of group.criteria){
        if(typeof c.score!=='number')continue;
        const score=match.criteria.find(n=>n.name===c.name)?.score;
        if(typeof score!=='number'||!Number.isFinite(score)||score<c.score)
          groupRegressions.push({pageIds:group.pageIds,criterion:c.name,before:c.score,after:typeof score==='number'?score:null});
      }
    }
  }
  // Missing evidence on a previously scored criterion is itself a regression.
  const lostEvidence=missing.filter(name=>typeof before.criteria?.find(c=>
    c.name.toLowerCase()===name.toLowerCase())?.score==='number');
  const accepted=designChanged&&contentPreserved&&!regressions.length&&!groupRegressions.length&&!lostEvidence.length&&improvements.length>0;
  return {accepted,designChanged,contentPreserved,regressions,groupRegressions,improvements,unscored:missing,lostEvidence,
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
    return {frames,assessment:await review(frames,model)};
  };
  const first=await verify(initial);
  await checkpoint('reviewed',first.assessment);
  await checkpoint('candidate-v0',{version:0,model:initial,assessment:first.assessment});
  const flowProposals=withMeasuredFlowCorrections(initial,first.frames,first.assessment.corrections);
  const proposals=withMobileCropCorrections(initial,first.frames,flowProposals);
  const proposed=applyWebsiteVisualReview(initial,proposals,productIds);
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
  // Require a changed rendered frame as well as a changed model. A layout
  // setting unsupported by the renderer can otherwise earn a false gain.
  const renderChanged=first.frames.some(frame=>final.frames.some(next=>next.pageId===frame.pageId&&
    next.device===frame.device&&next.image!==frame.image));
  const measuredSpacingImprovement=verifiedFlowImprovement(proposed.changes,first.frames,final.frames,
    withMeasuredFlowCorrections(initial,first.frames,[]));
  // A measured reduction in excessive padding can establish a layout gain
  // when scores are unchanged. It never overrides a scored regression.
  if(measuredSpacingImprovement&&comparison.designChanged&&comparison.contentPreserved&&
    !comparison.regressions.length&&!comparison.groupRegressions.length&&!comparison.lostEvidence.length){
    comparison.accepted=true;comparison.bestVersion=1;
  }
  if(!renderChanged){comparison.accepted=false;comparison.bestVersion=0;}
  const evidenceComparison={...comparison,renderChanged,measuredSpacingImprovement};
  await checkpoint('candidate-comparison',evidenceComparison);
  await checkpoint('best-candidate',{version:comparison.bestVersion,
    reason:comparison.accepted?'Comparable evidence improved without a regression.':'Correction rejected; original retained.'});
  return {model:comparison.accepted?proposed.model:initial,changes:comparison.accepted?proposed.changes:[],
    assessment:comparison.accepted?final.assessment:first.assessment,bestVersion:comparison.bestVersion,comparison:evidenceComparison};
}
