import { validateWebsite } from './website-policy';

// Apply screenshot-review suggestions to an editable document. The reviewer
// cannot introduce content, URLs, CSS, code or business records.
export function applyWebsiteVisualReview(input:Record<string,any>,suggestions:unknown) {
  const model=structuredClone(input);
  const changes:Array<{pageId:string;sectionId:string;action:string;reason:string}>=[];
  const flatten=(sections:any[]):any[]=>sections.flatMap(s=>[s,...(Array.isArray(s.children)?flatten(s.children):[])]);
  for(const item of (Array.isArray(suggestions)?suggestions:[]).slice(0,8)){
    if(!item||typeof item.reason!=='string')continue;
    const page=model.pages?.find((p:any)=>p.id===item.pageId);
    const section=page&&flatten(page.sections||[]).find(s=>s.id===item.sectionId);
    if(!section)continue;
    if(['compact','normal'].includes(item.action)){
      if(['footer','group','container','columns'].includes(section.type))continue;
      const paddingY=item.action==='compact'?24:48;
      if(section.style?.paddingY===paddingY)continue;
      section.style={...(section.style||{}),paddingY};
    }else if(['split','masthead','image-first'].includes(item.action)){
      if(section.type!=='hero'||section.heroLayout===item.action)continue;
      section.heroLayout=item.action;
    }else continue;
    changes.push({pageId:page.id,sectionId:section.id,action:item.action,reason:item.reason.slice(0,500)});
  }
  if(model.pages?.[0])model.sections=model.pages[0].sections;
  return {model:validateWebsite(model,true),changes};
}
