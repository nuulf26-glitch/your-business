import { applyWebsiteVisualReview } from './website-visual-review';

export type VisualFrame = {pageId:string; device:'desktop'|'mobile'; image:string};
export const VISUAL_CRITERIA=['prompt adherence','industry relevance','originality','layout','typography','imagery',
 'brand consistency','responsive design','accessibility','navigation and functionality','content','editing','SEO'] as const;
export type VisualAssessment = {findings:string[]; corrections:unknown[];
  criteria?:Array<{name:string;score:number|null;evidence:string}>};
export type VisualRenderer = (model:Record<string,any>)=>Promise<VisualFrame[]>;
export type VisualReviewer = (frames:VisualFrame[], model:Record<string,any>)=>Promise<VisualAssessment>;

// One correction and a second render at most. The caller supplies the renderer
// and a metered reviewer. Missing page/device evidence fails closed.
export async function runVisualCorrection(initial:Record<string,any>,render:VisualRenderer,review:VisualReviewer,
  checkpoint:(stage:string,value:unknown)=>Promise<void>=async()=>undefined,productIds:string[]=[]) {
  const verify=async(model:Record<string,any>)=>{
    const frames=await render(model);
    const pages=[...(model.pages||[]).map((p:any)=>p.id),...productIds.map(id=>'product:'+id)];
    if(!model.pages?.length||frames.length!==pages.length*2||pages.some((id:string)=>
      (['desktop','mobile'] as const).some(device=>frames.filter(f=>f.pageId===id&&f.device===device&&
        typeof f.image==='string'&&f.image.startsWith('data:image/png;base64,')).length!==1)))
      throw Error('Complete desktop and mobile evidence is required.');
    return {frames,assessment:await review(frames,model)};
  };
  const first=await verify(initial);
  await checkpoint('reviewed',first.assessment);
  const {model,changes}=applyWebsiteVisualReview(initial,first.assessment.corrections,productIds);
  if(!changes.length)return {model:initial,changes,assessment:first.assessment};
  await checkpoint('corrected',model);
  const final=await verify(model);
  await checkpoint('reassessed',final.assessment);
  return {model,changes,assessment:final.assessment};
}
