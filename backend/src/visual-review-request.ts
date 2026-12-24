import { VISUAL_CRITERIA, VisualFrame } from './visual-correction-pipeline';
import { FOLIO_LAYOUTS } from './folio-composition';

export function buildVisualReviewPayload(modelName:string,model:Record<string,any>,frames:VisualFrame[],
  products:Array<Record<string,any>>=[]) {
  const visibleProducts=products.filter(p=>frames.some(f=>f.pageId==='product:'+p.id))
    .map(({id,name,category,description,sellingPrice,salePrice,stock,variants,productDetails})=>
      ({id,name,category,description,sellingPrice,salePrice,stock,variants,productDetails}));
  const visibleIds=new Set(frames.map(f=>f.pageId));
  const targets:Array<Record<string,unknown>>=[];
  const visit=(sections:any[],pageId:string)=>{for(const s of sections||[]){
    const actions:Record<string,unknown>={};
    if(s.type==='hero')actions.hero=['split','masthead','image-first'];
    if(model.folioSystem==='folio-v1'&&FOLIO_LAYOUTS[s.type])actions.folio=FOLIO_LAYOUTS[s.type];
    if(s.storySpec&&['about','text','gallery'].includes(s.type)&&s.dataSource!=='catalog')
      actions.story={layouts:['plate','diptych','sequence','margin'],mobile:['inset','wide'],side:['start','end']};
    if(Object.keys(actions).length)targets.push({pageId,sectionId:s.id,type:s.type,title:s.title,actions,
      current:{hero:s.heroLayout,folio:s.folioLayout,story:s.storySpec}});
    if(Array.isArray(s.children))visit(s.children,pageId);
  }};
  for(const p of model.pages||[])if(visibleIds.has(p.id))visit(p.sections,p.id);
  const productTargets=visibleProducts.map(p=>'product:'+p.id);
  return {model:modelName,max_output_tokens:2500,
        text:{format:{type:'json_object'}},
        instructions:'Review the supplied screenshots for each named page and viewport. Return JSON with findings (strings), criteria (objects with name, score from 0 to 10, and evidence), and corrections (objects with pageId, sectionId, action, reason, anchorId, layout, mobile, side). Score each of these criteria exactly once: '+VISUAL_CRITERIA.join(', ')+'. Use the same rubric before and after. Use null when evidence cannot establish a score, especially editing or accessibility. Never invent evidence. Identify the specific visible defect, its page and section, and why the proposed action fixes it. Use only exact pageId and sectionId pairs from Eligible correction targets. Never use a grid ID as a section. For a product target use the exact product: ID as pageId and product-layout as action. Review each shown product independently and repeat the same layout suggestion for each product only when each supports it. Prefer folio-layout or story-layout for composition defects; use their listed choices and include layout, mobile and side for story-layout. Prefer no correction to generic spacing changes. Allowed correction actions are compact, normal, split, masthead, image-first, responsive-compact, move-before, move-after, product-layout, folio-layout, story-layout. For folio-layout, use an existing section ID and a layout allowed for that section type. For story-layout choose only an existing storySpec on an about, text or gallery section. Specify layout plate, diptych, sequence or margin, mobile inset or wide, and side start or end. Match the number of available images and preserve image content. Collection layouts are catalog-folio, selection-folio, catalog-grid, catalog-index, selection-mosaic, standard. Menu layouts are menu-register, menu-columns, standard. Services and integrations use service-index, service-grid, standard. Other supported sections can use standard or their existing folio layout. Only suggest a structural change when the specific screenshot supports it. Product layout is shared: propose product-layout only if every product page in the supplied evidence needs the same layout; use a product: ID and layout split, gallery-first or stacked. Use existing IDs only. Never alter merchant facts. Use empty anchorId unless moving a sibling.',
        input:[{role:'user',content:[{type:'input_text',text:'Return the website review as JSON.\n'+JSON.stringify(model)+
          '\nAuthoritative product details for these screenshots only:\n'+JSON.stringify(visibleProducts)+
          '\nEligible correction targets for these screenshots:\n'+JSON.stringify({sections:targets,products:productTargets})},
          ...frames.flatMap(f=>[{type:'input_text',text:f.pageId+' '+f.device},
            // Full-page screenshots can be several thousand pixels tall.
            // Preserve more detail for page-specific typography and content.
            {type:'input_image',image_url:f.image,detail:'original'}])]}]};
}

export function normalizeVisualAssessment(value:any) {
  if(!value||!Array.isArray(value.findings)||!Array.isArray(value.corrections)||!Array.isArray(value.criteria))
    throw Error('Invalid visual review.');
  const criteria=value.criteria.map((entry:any)=>{
    const name=VISUAL_CRITERIA.find(n=>n.toLowerCase()===String(entry?.name||'').trim().toLowerCase());
    if(!name||(typeof entry.evidence!=='string'&&!(entry.score===null&&entry.evidence==null))||(entry.score!==null&&
      (!Number.isFinite(entry.score)||entry.score<0||entry.score>10)))throw Error('Invalid visual criterion.');
    return {name,score:entry.score,evidence:typeof entry.evidence==='string'?entry.evidence.slice(0,4000):'Evidence unavailable.'};
  });
  if(criteria.length!==VISUAL_CRITERIA.length||new Set(criteria.map((c:any)=>c.name)).size!==VISUAL_CRITERIA.length)
    throw Error('Incomplete visual criteria.');
  return {
    findings:value.findings.slice(0,30).map((f:any)=>typeof f==='string'?f:
      [f?.pageId,f?.sectionId,f?.issue].filter((s:any)=>typeof s==='string').join(' — ')).filter(Boolean),
    corrections:value.corrections.slice(0,8),criteria
  };
}
