import {runVisualCorrection,compareVisualCandidates,VISUAL_CRITERIA,VisualAssessment} from '../src/visual-correction-pipeline';
const model={brandName:'Demo',pages:[{id:'home',slug:'',title:'Home',sections:[
  {id:'hero',type:'hero',title:'Welcome'},{id:'text',type:'text',title:'Details',body:'Details here'}]}]};
const assessment=(score:number,corrections:unknown[]=[],changes:Record<string,number|null>={}):VisualAssessment=>({
  findings:[],corrections,criteria:VISUAL_CRITERIA.map(name=>({name,score:name in changes?changes[name]:score,evidence:'Rendered evidence'}))
});
const render=async()=>['desktop','mobile'].map(device=>({pageId:'home',device:device as 'desktop'|'mobile',image:'data:image/png;base64,AA=='}));
const correction={pageId:'home',sectionId:'text',action:'responsive-compact',reason:'Reduce mobile gap'};
describe('bounded visual correction',()=>{
  it('requires every page and viewport',async()=>{
    await expect(runVisualCorrection(model,async()=>[],async()=>assessment(8))).rejects.toThrow('evidence');
  });
  it('retains a better candidate and checkpoints both versions',async()=>{
    const review=jest.fn().mockResolvedValueOnce(assessment(8,[correction])).mockResolvedValueOnce(assessment(8.5));
    const stages:string[]=[];
    const result=await runVisualCorrection(model,render,review,async stage=>{stages.push(stage);});
    expect(result.bestVersion).toBe(1);
    expect(result.changes).toHaveLength(1);
    expect(result.model.pages[0].sections[1]).toHaveProperty('responsive');
    expect(model.pages[0].sections[1]).not.toHaveProperty('responsive');
    expect(stages).toEqual(expect.arrayContaining(['candidate-v0','candidate-v1','candidate-comparison','best-candidate']));
  });
  it('rolls back even when the mean rises if a criterion regresses',async()=>{
    const review=jest.fn().mockResolvedValueOnce(assessment(8,[correction]))
      .mockResolvedValueOnce(assessment(9,[],{originality:7}));
    const result=await runVisualCorrection(model,render,review);
    expect(result.model).toEqual(model);expect(result.bestVersion).toBe(0);
    expect(result.comparison?.regressions[0].criterion).toBe('originality');
    expect(result.changes).toEqual([]);
  });
  it('rejects lost evidence and changes to merchant content',()=>{
    expect(compareVisualCandidates(model,model,assessment(8),assessment(9,[],{content:null})).accepted).toBe(false);
    const altered=structuredClone(model);altered.pages[0].sections[1].body='Invented';
    expect(compareVisualCandidates(model,altered,assessment(8),assessment(9)).contentPreserved).toBe(false);
    expect(compareVisualCandidates(model,model,assessment(8),assessment(8)).accepted).toBe(false);
  });
  it('requires every product detail viewport',async()=>{
    const productRender=async()=>[...await render(),...['desktop','mobile'].map(device=>({
      pageId:'product:p1',device:device as 'desktop'|'mobile',image:'data:image/png;base64,AA=='}))];
    const review=jest.fn().mockResolvedValueOnce(assessment(8,[
      {pageId:'product:p1',action:'product-layout',layout:'gallery-first',reason:'Improve gallery'}]))
      .mockResolvedValueOnce(assessment(9));
    const result=await runVisualCorrection(model,productRender,review,async()=>undefined,['p1']);
    expect(result.model.productPageLayout).toBe('gallery-first');
    await expect(runVisualCorrection(model,render,review,async()=>undefined,['p1'])).rejects.toThrow('evidence');
  });
});
