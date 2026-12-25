import { STORY_LAYOUTS, STORY_MOBILE, STORY_SIDES, validateStorySpec } from './editorial-story';
import { validateWebsite } from './website-policy';
import { FOLIO_LAYOUTS } from './folio-composition';
import { layoutDevices, validateLayoutSpec } from './layout-policy';

const groups=['group','container','columns'];
const heroLayouts=['split','masthead','image-first'];
const productLayouts=['split','gallery-first','stacked'];
const flatten=(sections:any[]):any[]=>sections.flatMap(s=>[s,...(Array.isArray(s.children)?flatten(s.children):[])]);
export function heroMediaSources(page:any,heroId:string) {
  const sections=flatten(page?.sections||[]).filter(s=>!groups.includes(s.type)),heroIndex=sections.findIndex(s=>s.id===heroId);
  // Reusing an immediately adjacent image duplicates it in the first viewport.
  // Keep that composition intact until an actual move can be represented.
  return sections.filter((s,index)=>s.id!==heroId&&Math.abs(index-heroIndex)>1&&
    ['photo','gallery','about','text'].includes(s.type)&&s.dataSource!=='catalog')
    .flatMap(s=>(Array.isArray(s.media)?s.media:[]).flatMap((m:any,index:number)=>
      m?.type==='image'&&typeof m.url==='string'?[{sectionId:s.id,index,title:s.title,alt:m.alt||''}]:[]));
}
type Decision={pageId:string;sectionId:string;action:string;status:string};
type Change={pageId:string;sectionId:string;action:string;reason:string};

// Older reviewers sometimes returned the layout name as the action. Resolve
// it only when the target's type makes the intended operation unambiguous.
function canonicalProposal(item:any,section:any) {
  if(!item||typeof item!=='object')return null;
  // "standard" is often used as a no-op in older review responses. It
  // cannot safely be interpreted as a request to remove a composition.
  if(item.action!=='standard'&&FOLIO_LAYOUTS[section?.type]?.includes(item.action))
    return {...item,action:'folio-layout',layout:item.action};
  if(String(item.pageId).startsWith('product:')&&productLayouts.includes(item.action))
    return {...item,action:'product-layout',layout:item.action};
  return item;
}

// Only native, validated presentation fields can change. No copy, media,
// URLs, business records or executable styles are accepted from the reviewer.
export function applyWebsiteVisualReview(input:Record<string,any>,suggestions:unknown,productIds:string[]=[]){
  const model=structuredClone(input);
  const changes:Change[]=[],decisions:Decision[]=[];
  const raw=Array.isArray(suggestions)?suggestions.slice(0,168):[];
  const candidates=raw.filter(p=>p&&typeof p==='object').map(p=>{
    const page=model.pages?.find((x:any)=>x.id===p.pageId);
    const section=page&&flatten(page.sections||[]).find(s=>s.id===p.sectionId);
    return {item:canonicalProposal(p,section),page,section};
  });
  const sharedProductLayout=(layout:string)=>productIds.length>0&&productIds.every(id=>candidates.some(({item:p})=>
    p?.action==='product-layout'&&p.pageId==='product:'+id&&p.layout===layout));
  const target=(p:any)=>String(p.pageId)+'\0'+String(p.sectionId||'');
  // Conflicting suggestions for the same section are ambiguous. Do not let
  // their response order decide which design the customer receives.
  const fingerprint=(p:any)=>JSON.stringify([p.action,p.layout,p.mobile,p.side,p.anchorId,p.layoutSpec,p.spans,p.sourceSectionId,p.imageIndex]);
  const eligible=(p:any,s:any)=>{
    if(!s||!p)return false;
    if(p.action==='story-layout'){
      const count=Array.isArray(s.media)&&s.media.length?s.media.filter((m:any)=>m.type==='image').length:
        Array.isArray(s.images)&&s.images.length?s.images.length:s.image?1:0;
      return model.folioSystem==='folio-v1'&&['about','text','gallery'].includes(s.type)&&s.dataSource!=='catalog'&&
        !!s.storySpec&&STORY_LAYOUTS.includes(p.layout)&&STORY_MOBILE.includes(p.mobile)&&STORY_SIDES.includes(p.side)&&
        (p.layout!=='diptych'||count>=2)&&(p.layout!=='sequence'||count>=3);
    }
    if(p.action==='folio-layout')return model.folioSystem==='folio-v1'&&FOLIO_LAYOUTS[s.type]?.includes(p.layout);
    if(p.action==='hero-media')return s.type==='hero'&&!s.interfacePreview&&
      ['split','image-first','masthead'].includes(p.layout)&&!s.image&&!s.imageUrl&&!s.images?.length&&!s.media?.length;
    if(p.action==='group-layout')return groups.includes(s.type)&&Array.isArray(s.children)&&s.children.length>=2;
    if(['compact','normal','responsive-compact'].includes(p.action))return !['footer',...groups].includes(s.type);
    return ['move-before','move-after'].includes(p.action)||
      (heroLayouts.includes(p.action)&&s.type==='hero'&&(p.action==='masthead'||
        !!(s.image||s.imageUrl||s.media?.length||s.images?.length||s.interfacePreview)));
  };
  const byTarget=new Map<string,Set<string>>();
  for(const {item:p,section} of candidates){
    if(!eligible(p,section))continue;
    const key=target(p);if(!byTarget.has(key))byTarget.set(key,new Set());
    byTarget.get(key)!.add(fingerprint(p));
  }
  const seen=new Set<string>();
  const priority=(p:any)=>['hero-media','group-layout','story-layout','folio-layout','product-layout'].includes(p?.action)?0:
    heroLayouts.includes(p?.action)||['move-before','move-after'].includes(p?.action)?1:2;
  // Stable ordering gives structural fixes a chance before spacing changes.
  candidates.sort((a,b)=>priority(a.item)-priority(b.item));
  for(const {item,page,section} of candidates){
    const p=item;
    const note=(status:string)=>decisions.push({pageId:String(p?.pageId||''),sectionId:String(p?.sectionId||''),action:String(p?.action||''),status});
    if(!p||typeof p.reason!=='string'||!p.reason.trim()){note('missing-reason');continue;}
    if(changes.length>=8){note('limit');continue;}
    if(p.action==='product-layout'){
      if(!String(p.pageId).startsWith('product:')||!productIds.includes(String(p.pageId).slice(8))||
        !productLayouts.includes(p.layout)||!sharedProductLayout(p.layout)){note('unsupported');continue;}
      if(model.productPageLayout===p.layout){note('unchanged');continue;}
      // Conflicting consensus proposals must not flip the shared layout.
      const agreed=productLayouts.filter(layout=>sharedProductLayout(layout));
      if(agreed.length!==1){note('conflict');continue;}
      model.productPageLayout=p.layout;
      changes.push({pageId:p.pageId,sectionId:'product-layout',action:p.action,reason:p.reason.slice(0,500)});
      note('applied');continue;
    }
    if(!section||!page){note('unknown-target');continue;}
    if(!eligible(p,section)){note('unsupported');continue;}
    const key=target(p);
    if(byTarget.get(key)!.size>1){note('conflict');continue;}
    if(seen.has(key)){note('duplicate');continue;}
    seen.add(key);
    if(p.action==='hero-media'){
      if(section.type!=='hero'||section.interfacePreview||!['split','image-first','masthead'].includes(p.layout)||
        section.image||section.imageUrl||section.images?.length||section.media?.length){note('unsupported');continue;}
      const source=heroMediaSources(page,section.id).find(s=>s.sectionId===p.sourceSectionId&&s.index===p.imageIndex);
      if(!source){note('unsupported');continue;}
      const original=flatten(page.sections).find(s=>s.id===source.sectionId).media[source.index];
      section.media=[structuredClone(original)];
      section.heroLayout=p.layout;
    }else if(p.action==='story-layout'){
      if(model.folioSystem!=='folio-v1'||!['about','text','gallery'].includes(section.type)||
        section.dataSource==='catalog'||!section.storySpec||!STORY_LAYOUTS.includes(p.layout)||
        !STORY_MOBILE.includes(p.mobile)||!STORY_SIDES.includes(p.side)){note('unsupported');continue;}
      const count=Array.isArray(section.media)&&section.media.length?section.media.filter((m:any)=>m.type==='image').length:
        Array.isArray(section.images)&&section.images.length?section.images.length:section.image?1:0;
      if((p.layout==='diptych'&&count<2)||(p.layout==='sequence'&&count<3)){note('insufficient-media');continue;}
      const spec={layout:p.layout,mobile:p.mobile,side:p.side};
      validateStorySpec({...section,storySpec:spec});
      if(JSON.stringify(section.storySpec)===JSON.stringify(spec)){note('unchanged');continue;}
      section.storySpec=spec;
    }else if(p.action==='folio-layout'){
      if(model.folioSystem!=='folio-v1'||!FOLIO_LAYOUTS[section.type]?.includes(p.layout)){note('unsupported');continue;}
      if(section.folioLayout===p.layout){note('unchanged');continue;}
      section.folioLayout=p.layout;
    }else if(p.action==='group-layout'){
      if(!groups.includes(section.type)||!Array.isArray(section.children)||section.children.length<2){note('unsupported');continue;}
      const next=structuredClone(section);
      next.layoutSpec=p.layoutSpec;
      if(!next.layoutSpec){note('unsupported');continue;}
      if(p.spans!==undefined){
        if(!p.spans||typeof p.spans!=='object'||Array.isArray(p.spans)||
          Object.keys(p.spans).some(id=>!next.children.some((c:any)=>c.id===id))){note('unsupported');continue;}
        for(const child of next.children)if(Object.hasOwn(p.spans,child.id))child.layoutSpan=p.spans[child.id];
      }
      try{
        validateLayoutSpec(next);
        for(const child of next.children)validateLayoutSpec(child);
        if(layoutDevices.some(d=>!next.layoutSpec.tracks[d]))throw Error();
      }catch{note('invalid-grid');continue;}
      if(JSON.stringify([section.layoutSpec,section.children.map((c:any)=>c.layoutSpan)])===
        JSON.stringify([next.layoutSpec,next.children.map((c:any)=>c.layoutSpan)])){note('unchanged');continue;}
      section.layoutSpec=next.layoutSpec;
      section.children.forEach((c:any,i:number)=>{if(next.children[i].layoutSpan!==undefined)c.layoutSpan=next.children[i].layoutSpan;});
    }else if(['compact','normal'].includes(p.action)){
      if(['footer',...groups].includes(section.type)){note('unsupported');continue;}
      const paddingY=p.action==='compact'?24:48;
      if(section.style?.paddingY===paddingY){note('unchanged');continue;}
      section.style={...(section.style||{}),paddingY};
      if(p.action==='normal'&&Number.isInteger(p.phonePaddingY)&&p.phonePaddingY>=0&&p.phonePaddingY<=32)
        section.responsive={...(section.responsive||{}),phone:{...(section.responsive?.phone||{}),paddingY:p.phonePaddingY}};
    }else if(heroLayouts.includes(p.action)){
      // Split and image-first cannot improve a text-only hero.
      const hasMedia=!!(section.image||section.imageUrl||section.media?.length||section.images?.length||section.interfacePreview);
      if(section.type!=='hero'||(!hasMedia&&p.action!=='masthead')){note('missing-hero-media');continue;}
      if(section.heroLayout===p.action){note('unchanged');continue;}
      section.heroLayout=p.action;
    }else if(['move-before','move-after'].includes(p.action)){
      const siblings=(page.sections as any[]).some(s=>s.id===section.id)?page.sections:
        flatten(page.sections||[]).find(s=>Array.isArray(s.children)&&s.children.some((c:any)=>c.id===section.id))?.children;
      if(!siblings||typeof p.anchorId!=='string'||p.anchorId===section.id){note('unsupported');continue;}
      const from=siblings.findIndex((s:any)=>s.id===section.id);
      const anchor=siblings.find((s:any)=>s.id===p.anchorId);
      if(from<0||['hero','footer'].includes(section.type)||!anchor||
        (anchor.type==='hero'&&p.action==='move-before')||(anchor.type==='footer'&&p.action==='move-after')){note('unsupported');continue;}
      const reordered=[...siblings];
      reordered.splice(from,1);
      const destination=reordered.findIndex((s:any)=>s.id===p.anchorId)+(p.action==='move-after'?1:0);
      reordered.splice(destination,0,section);
      // Keep a heading attached to its following paragraph for visual and
      // assistive-technology reading order.
      if(siblings.some((s:any,i:number)=>s.type==='heading'&&siblings[i+1]?.type==='text'&&
        reordered.findIndex((r:any)=>r.id===siblings[i+1].id)!==reordered.findIndex((r:any)=>r.id===s.id)+1)){
        note('reading-order');continue;
      }
      siblings.splice(from,1);
      const to=siblings.findIndex((s:any)=>s.id===p.anchorId)+(p.action==='move-after'?1:0);
      siblings.splice(to,0,section);
      if(to===from){note('unchanged');continue;}
    }else if(p.action==='responsive-compact'){
      if(['footer',...groups].includes(section.type)){note('unsupported');continue;}
      if(section.responsive?.phone?.paddingY===24){note('unchanged');continue;}
      section.responsive={...(section.responsive||{}),phone:{...(section.responsive?.phone||{}),paddingY:24}};
    }else{note('unsupported');continue;}
    changes.push({pageId:page.id,sectionId:section.id,action:p.action,reason:p.reason.slice(0,500)});
    note('applied');
  }
  if(model.pages?.[0])model.sections=model.pages[0].sections;
  return {model:validateWebsite(model,true),changes,decisions};
}
