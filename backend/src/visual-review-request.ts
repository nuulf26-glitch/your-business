import { VISUAL_CRITERIA, VisualFrame } from './visual-correction-pipeline';
import { FOLIO_LAYOUTS } from './folio-composition';
import { STORY_LAYOUTS, STORY_MOBILE, STORY_SIDES } from './editorial-story';
import { layoutDevices } from './layout-policy';
import { heroMediaSources } from './website-visual-review';

export function buildVisualReviewPayload(modelName:string,model:Record<string,any>,frames:VisualFrame[],
  products:Array<Record<string,any>>=[]) {
  const visibleProducts=products.filter(p=>frames.some(f=>f.pageId==='product:'+p.id))
    .map(({id,name,category,description,sellingPrice,salePrice,stock,variants,productDetails})=>
      ({id,name,category,description,sellingPrice,salePrice,stock,variants,productDetails}));
  const visibleIds=new Set(frames.map(f=>f.pageId));
  const targets:Array<Record<string,unknown>>=[];
  const visit=(sections:any[],pageId:string,parentId?:string)=>{for(const s of sections||[]){
    const actions:Record<string,unknown>={};
    const mediaCount=Array.isArray(s.media)&&s.media.length?s.media.filter((m:any)=>m.type==='image').length:
      Array.isArray(s.images)&&s.images.length?s.images.length:(s.image||s.imageUrl?1:0);
    if(s.type==='hero'&&(mediaCount||s.interfacePreview))actions.hero=['split','masthead','image-first'];
    if(s.type==='hero'&&!s.interfacePreview&&!s.image&&!s.imageUrl&&!s.images?.length&&!s.media?.length){
      const sources=heroMediaSources(model.pages.find((p:any)=>p.id===pageId),s.id);
      if(sources.length)actions.heroMedia=sources;
    }
    if(model.folioSystem==='folio-v1'&&FOLIO_LAYOUTS[s.type])actions.folio=FOLIO_LAYOUTS[s.type];
    if(model.folioSystem==='folio-v1'&&s.storySpec&&['about','text','gallery'].includes(s.type)&&s.dataSource!=='catalog')
      actions.story={layouts:STORY_LAYOUTS.filter(l=>l==='diptych'?mediaCount>=2:l==='sequence'?mediaCount>=3:mediaCount>=1),
        mobile:STORY_MOBILE,side:STORY_SIDES};
    if(['group','container','columns'].includes(s.type)&&s.children?.length>=2)
      actions.grid={devices:layoutDevices,children:s.children.map((c:any)=>({id:c.id,type:c.type,span:c.layoutSpan}))};
    if(!['footer','group','container','columns'].includes(s.type))
      actions.spacing=['compact','normal','responsive-compact'];
    if(Object.keys(actions).length)targets.push({pageId,sectionId:s.id,parentId,type:s.type,title:s.title,actions,
      current:{hero:s.heroLayout,folio:s.folioLayout,story:s.storySpec,grid:s.layoutSpec,
        paddingY:s.style?.paddingY,phonePaddingY:s.responsive?.phone?.paddingY},mediaCount});
    if(Array.isArray(s.children))visit(s.children,pageId,s.id);
  }};
  const pages=(model.pages||[]).filter((p:any)=>visibleIds.has(p.id));
  for(const p of pages)visit(p.sections,p.id);
  const context={brandName:model.brandName,language:model.language,artDirection:model.artDirection,
    designProfile:model.designProfile,productPageLayout:model.productPageLayout,pages};
  const instructions=[
    'Review the actual screenshots, using their exact page and viewport labels. Compare visible defects with the supplied section structure.',
    'Return JSON with findings (strings naming page, section, device and defect), criteria (objects with name, score 0 to 10 or null, and evidence), and corrections.',
    'Score each criterion exactly once using the same rubric before and after: '+VISUAL_CRITERIA.join(', ')+'.',
    'Use consistent anchors: 6 means substantially weak or generic, 8 means polished with material gaps, 9 means excellent with minor gaps, and 9.5 requires premium quality with no material defect. Do not reward a change merely for being different.',
    'For every scored criterion cite a concrete page ID, viewport and observed evidence. Identify the weakest visible page as well as strengths. Do not treat a strong home page as evidence for unreviewed pages.',
    'Use null when evidence cannot establish a score, especially editing or accessibility. Do not infer functionality or SEO from appearance.',
    'Suggest at most one correction per section. Prefer no change to an unsupported or generic fix. Preserve all merchant facts and media.',
    'Every correction has pageId, sectionId, action and reason. Use exact IDs and only actions available in Eligible targets. A heading or paragraph is not a group. Never propose group-layout unless that target lists grid.',
    'Preserve the reading order of headings and their following paragraphs. Prefer a listed spacing action for excess padding. Omit corrections when no listed action addresses the observed issue.',
    'Include every action-specific field. Example shape: {"pageId":"existing-page-id","sectionId":"existing-hero-id","action":"hero-media","sourceSectionId":"listed-source-id","imageIndex":0,"layout":"split","reason":"Observed defect"}. Replace example IDs with listed IDs.',
    'For hero-media copy sectionId and index from the target heroMedia source entry into sourceSectionId and imageIndex. Choose layout split, image-first or masthead. For folio-layout include layout with one of the target folio choices, different from current. Omit the correction when no supported change addresses the defect.',
    'For story-layout include layout, mobile and side. For group-layout include layoutSpec. For move-before or move-after include anchorId. For product-layout include layout. Do not return a no-op as a correction.',
    'For a folio change use action "folio-layout" and layout from that target’s folio choices. Never put a layout name in action.',
    'For a hero use action "split", "masthead" or "image-first" only when the target has hero choices. For spacing use action "compact", "normal" or "responsive-compact" only when spacing is listed.',
    'For a text-only hero with eligible same-page images, use action "hero-media" with sourceSectionId, imageIndex and layout. Select only a listed image that visibly matches the hero subject. Keep the source section intact.',
    'For a story use action "story-layout" with layout, mobile and side from its story choices. Use mobile "stack" when cropping or narrow paired images impair the mobile composition.',
    'For a grid use action "group-layout" with layoutSpec {tracks:{laptop:[2,1],ipad:[1,1],phone:[1]},gap:"normal",align:"start",inset:"none",motion:"none"}.',
    'Grid tracks use 1–6 integer weights from 1 to 4 per device. Optional spans maps direct child IDs to {laptop:1,ipad:1,phone:1}; spans cannot exceed track counts.',
    'For a product use action "product-layout", pageId "product:<id>", layout "split", "gallery-first" or "stacked".',
    'Product layout is shared. Suggest it only when every shown product supports the same change; repeat the proposal for each product.',
    'Do not request spacing changes to solve missing imagery or copy. State those limitations in findings. Do not invent image content, URLs, code or CSS.'
  ].join(' ');
  return {model:modelName,max_output_tokens:2500,text:{format:{type:'json_object'}},instructions,
    input:[{role:'user',content:[{type:'input_text',text:'Return the website review as JSON.\n'+JSON.stringify(context)+
      '\nAuthoritative product details for these screenshots only:\n'+JSON.stringify(visibleProducts)+
      '\nEligible correction targets for these screenshots:\n'+JSON.stringify({sections:targets,products:visibleProducts.map(p=>'product:'+p.id)})},
      ...frames.flatMap(f=>[{type:'input_text',text:f.pageId+' '+f.device},
        {type:'input_image',image_url:f.image,detail:'original'}])]}]};
}

export function normalizeVisualAssessment(value:any) {
  if(!value||!Array.isArray(value.findings)||!Array.isArray(value.corrections)||!Array.isArray(value.criteria))
    throw Error('Invalid visual review.');
  const criteria=value.criteria.map((entry:any)=>{
    const name=VISUAL_CRITERIA.find(n=>n.toLowerCase()===String(entry?.name||'').trim().toLowerCase());
    if(!name||(typeof entry.evidence!=='string'&&!(entry.score===null&&entry.evidence==null))||(entry.score!==null&&
      (!Number.isFinite(entry.score)||entry.score<0||entry.score>10)))throw Error('Invalid visual criterion.');
    const evidence=typeof entry.evidence==='string'?entry.evidence.trim().slice(0,4000):'';
    return {name,score:evidence?entry.score:null,evidence:evidence||'Evidence unavailable.'};
  });
  if(criteria.length!==VISUAL_CRITERIA.length||new Set(criteria.map((c:any)=>c.name)).size!==VISUAL_CRITERIA.length)
    throw Error('Incomplete visual criteria.');
  return {findings:value.findings.slice(0,30).map((f:any)=>typeof f==='string'?f:
      [f?.pageId,f?.sectionId,f?.issue].filter((s:any)=>typeof s==='string').join(' — ')).filter(Boolean),
    corrections:value.corrections.slice(0,8),criteria};
}
