import { VISUAL_CRITERIA, VisualFrame } from './visual-correction-pipeline';

export function buildVisualReviewPayload(modelName:string,model:Record<string,any>,frames:VisualFrame[]) {
  return {model:modelName,max_output_tokens:2500,
        text:{format:{type:'json_object'}},
        instructions:'Review all supplied website screenshots. Return JSON with findings (strings), criteria (objects with name, score from 0 to 10, and evidence), and corrections (objects with pageId, sectionId, action, reason, anchorId, layout). Score each of these criteria exactly once: '+VISUAL_CRITERIA.join(', ')+'. Use null when evidence cannot establish a score, especially editing or accessibility. Never invent evidence. Allowed correction actions are compact, normal, split, masthead, image-first, responsive-compact, move-before, move-after, product-layout. For product-layout use a product: ID and layout split, gallery-first or stacked; this applies to all product pages. Use existing IDs only. Never alter merchant facts. Use empty anchorId unless moving a sibling.',
        input:[{role:'user',content:[{type:'input_text',text:'Return the website review as JSON.\n'+JSON.stringify(model)},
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
