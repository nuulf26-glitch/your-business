import { STORY_LAYOUTS, STORY_MOBILE, STORY_SIDES, validateStorySpec } from './editorial-story';
import { validateWebsite } from './website-policy';
import { FOLIO_LAYOUTS } from './folio-composition';

// Apply screenshot-review suggestions to an editable document. The reviewer
// cannot introduce content, URLs, CSS, code or business records.
export function applyWebsiteVisualReview(input:Record<string,any>,suggestions:unknown,productIds:string[]=[]){
  const model=structuredClone(input);
  const changes:Array<{pageId:string;sectionId:string;action:string;reason:string}>=[];
  const flatten=(sections:any[]):any[]=>sections.flatMap(s=>[s,...(Array.isArray(s.children)?flatten(s.children):[])]);
  const proposals=Array.isArray(suggestions)?suggestions:[];
  // The product layout is shared. A suggestion for one product must not
  // silently redesign every other product page.
  const sharedProductLayout=(layout:string)=>productIds.every(id=>proposals.some(p=>
    p?.action==='product-layout'&&p.pageId==='product:'+id&&p.layout===layout));
  for(const item of proposals.slice(0,168)){
    if(changes.length>=8)break;
    if(!item||typeof item.reason!=='string')continue;
    if(item.action==='product-layout'&&productIds.includes(String(item.pageId).replace(/^product:/,''))&&
      String(item.pageId).startsWith('product:')&&['split','gallery-first','stacked'].includes(item.layout)&&sharedProductLayout(item.layout)){
      if(model.productPageLayout!==item.layout){
        model.productPageLayout=item.layout;
        changes.push({pageId:item.pageId,sectionId:'product-layout',action:item.action,reason:item.reason.slice(0,500)});
      }
      continue;
    }
    const page=model.pages?.find((p:any)=>p.id===item.pageId);
    const section=page&&flatten(page.sections||[]).find(s=>s.id===item.sectionId);
    if(!section)continue;
    if(item.action==='story-layout'){
      if(model.folioSystem!=='folio-v1'||!['about','text','gallery'].includes(section.type)||
        section.dataSource==='catalog'||!section.storySpec||!STORY_LAYOUTS.includes(item.layout)||
        !STORY_MOBILE.includes(item.mobile)||!STORY_SIDES.includes(item.side))continue;
      const imageCount=Array.isArray(section.media)&&section.media.length
        ?section.media.filter((m:any)=>m.type==='image').length
        :Array.isArray(section.images)&&section.images.length?section.images.length:section.image?1:0;
      if((item.layout==='diptych'&&imageCount<2)||(item.layout==='sequence'&&imageCount<3))continue;
      const spec={layout:item.layout,mobile:item.mobile,side:item.side};
      validateStorySpec({...section,storySpec:spec});
      if(JSON.stringify(section.storySpec)===JSON.stringify(spec))continue;
      section.storySpec=spec;
    }else if(item.action==='folio-layout'){
      if(model.folioSystem!=='folio-v1'||!FOLIO_LAYOUTS[section.type]?.includes(item.layout)||
        section.folioLayout===item.layout)continue;
      section.folioLayout=item.layout;
    }else if(['compact','normal'].includes(item.action)){
      if(['footer','group','container','columns'].includes(section.type))continue;
      const paddingY=item.action==='compact'?24:48;
      if(section.style?.paddingY===paddingY)continue;
      section.style={...(section.style||{}),paddingY};
    }else if(['split','masthead','image-first'].includes(item.action)){
      if(section.type!=='hero'||section.heroLayout===item.action)continue;
      section.heroLayout=item.action;
    }else if(['move-before','move-after'].includes(item.action)){
      // Only reorder siblings on the same page. Preserve all content and IDs.
      const siblings=(page.sections as any[]).find(s=>s.id===section.id)?page.sections:
        flatten(page.sections||[]).find(s=>Array.isArray(s.children)&&s.children.some((c:any)=>c.id===section.id))?.children;
      if(!siblings||typeof item.anchorId!=='string'||item.anchorId===section.id)continue;
      const from=siblings.findIndex((s:any)=>s.id===section.id);
      if(from<0||['hero','footer'].includes(section.type)||!siblings.some((s:any)=>s.id===item.anchorId))continue;
      const anchor=siblings.find((s:any)=>s.id===item.anchorId);
      if((anchor?.type==='hero'&&item.action==='move-before')||(anchor?.type==='footer'&&item.action==='move-after'))continue;
      siblings.splice(from,1);
      const to=siblings.findIndex((s:any)=>s.id===item.anchorId)+(item.action==='move-after'?1:0);
      siblings.splice(to,0,section);
      if(to===from)continue;
    }else if(item.action==='responsive-compact'){
      if(['footer','group','container','columns'].includes(section.type))continue;
      const previous=section.responsive?.phone||{};
      if(previous.paddingY===24)continue;
      section.responsive={...(section.responsive||{}),phone:{...previous,paddingY:24}};
    }else continue;
    changes.push({pageId:page.id,sectionId:section.id,action:item.action,reason:item.reason.slice(0,500)});
  }
  if(model.pages?.[0])model.sections=model.pages[0].sections;
  return {model:validateWebsite(model,true),changes};
}
