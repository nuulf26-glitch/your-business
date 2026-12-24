import { VISUAL_CRITERIA, VisualFrame } from './visual-correction-pipeline';

export function buildVisualReviewPayload(modelName:string,model:Record<string,any>,frames:VisualFrame[],
  products:Array<Record<string,any>>=[]) {
  const visibleProducts=products.filter(p=>frames.some(f=>f.pageId==='product:'+p.id))
    .map(({id,name,category,description,sellingPrice,salePrice,stock,variants,productDetails})=>
      ({id,name,category,description,sellingPrice,salePrice,stock,variants,productDetails}));
  return {model:modelName,max_output_tokens:2500,
        text:{format:{type:'json_object'}},
        instructions:'Review the supplied screenshots for each named page and viewport. Return JSON with findings (strings), criteria (objects with name, score from 0 to 10, and evidence), and corrections (objects with pageId, sectionId, action, reason, anchorId, layout). Score each of these criteria exactly once: '+VISUAL_CRITERIA.join(', ')+'. Use the same rubric before and after. Use null when evidence cannot establish a score, especially editing or accessibility. Never invent evidence. Identify the specific visible defect, its page and section, and why the proposed action fixes it. Prefer no correction to generic spacing changes. Allowed correction actions are compact, normal, split, masthead, image-first, responsive-compact, move-before, move-after, product-layout, folio-layout. For folio-layout, use an existing section ID and a layout allowed for that section type. Collection layouts are catalog-folio, selection-folio, catalog-grid, catalog-index, selection-mosaic, standard. Menu layouts are menu-register, menu-columns, standard. Services and integrations use service-index, service-grid, standard. Other supported sections can use standard or their existing folio layout. Only suggest a structural change when the specific screenshot supports it. Product layout is shared: propose product-layout only if every product page in the supplied evidence needs the same layout; use a product: ID and layout split, gallery-first or stacked. Use existing IDs only. Never alter merchant facts. Use empty anchorId unless moving a sibling.',
        input:[{role:'user',content:[{type:'input_text',text:'Return the website review as JSON.\n'+JSON.stringify(model)+
          '\nAuthoritative product details for these screenshots only:\n'+JSON.stringify(visibleProducts)},
          ...frames.flatMap(f=>[{type:'input_text',text:f.pageId+' '+f.device},
            {type:'input_image',image_url:f.image,detail:'low'}])]}]};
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
