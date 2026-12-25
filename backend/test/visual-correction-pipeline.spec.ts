import {runVisualCorrection,compareVisualCandidates,VISUAL_CRITERIA,VisualAssessment} from '../src/visual-correction-pipeline';
const model={brandName:'Demo',pages:[{id:'home',slug:'',title:'Home',sections:[
  {id:'hero',type:'hero',title:'Welcome'},{id:'text',type:'text',title:'Details',body:'Details here'}]}]};
const assessment=(score:number,corrections:unknown[]=[],changes:Record<string,number|null>={}):VisualAssessment=>({
  findings:[],corrections,criteria:VISUAL_CRITERIA.map(name=>({name,score:name in changes?changes[name]:score,evidence:'Rendered evidence'}))
});
const render=async(website:Record<string,any>=model)=>['desktop','mobile'].map(device=>({pageId:'home',device:device as 'desktop'|'mobile',
  image:'data:image/png;base64,'+Buffer.from(JSON.stringify(website)).toString('base64')}));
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
    expect(compareVisualCandidates(model,model,assessment(8),assessment(9)).accepted).toBe(false);
  });
  it('rejects a higher score when the rendered frames are identical',async()=>{
    const review=jest.fn().mockResolvedValueOnce(assessment(8,[correction])).mockResolvedValueOnce(assessment(9));
    const result=await runVisualCorrection(model,async()=>render(model),review);
    expect(result.bestVersion).toBe(0);
    expect(result.comparison).toMatchObject({accepted:false,renderChanged:false});
  });
  it('requires every product detail viewport',async()=>{
    const productRender=async(website:Record<string,any>)=>[...await render(website),...['desktop','mobile'].map(device=>({
      pageId:'product:p1',device:device as 'desktop'|'mobile',image:'data:image/png;base64,AA=='}))];
    const review=jest.fn().mockResolvedValueOnce(assessment(8,[
      {pageId:'product:p1',action:'product-layout',layout:'gallery-first',reason:'Improve gallery'}]))
      .mockResolvedValueOnce(assessment(9));
    const result=await runVisualCorrection(model,productRender,review,async()=>undefined,['p1']);
    expect(result.model.productPageLayout).toBe('gallery-first');
    await expect(runVisualCorrection(model,render,review,async()=>undefined,['p1'])).rejects.toThrow('evidence');
  });
});

it('rejects a degraded page batch even when aggregate scores improve',()=>{
  const before=assessment(8),after=assessment(9);
  before.groups=[{pageIds:['home'],criteria:before.criteria!},{pageIds:['shop'],criteria:before.criteria!}];
  after.groups=[{pageIds:['home'],criteria:assessment(7).criteria!},{pageIds:['shop'],criteria:after.criteria!}];
  const result=compareVisualCandidates(model,model,before,after);
  expect(result.accepted).toBe(false);
  expect(result.groupRegressions.some(r=>r.pageIds[0]==='home')).toBe(true);
  after.groups=undefined;
  expect(compareVisualCandidates(model,model,before,after).accepted).toBe(false);
});

it('protects content while validating new grid settings',()=>{
  const initial:any={brandName:'Studio',pages:[{id:'home',slug:'',sections:[
    {id:'group',type:'group',children:[{id:'a',type:'text',body:'A'},{id:'b',type:'text',body:'B'}]}
  ]}]};
  const candidate=structuredClone(initial);
  candidate.pages[0].sections[0].layoutSpec={tracks:{laptop:[2,1],ipad:[1,1],phone:[1]},
    gap:'normal',align:'start',inset:'none',motion:'none'};
  expect(compareVisualCandidates(initial,candidate,assessment(8),assessment(9)).contentPreserved).toBe(true);
  candidate.pages[0].sections[0].layoutSpec.gap='url(unsafe)';
  expect(compareVisualCandidates(initial,candidate,assessment(8),assessment(9)).accepted).toBe(false);
});

it('uses measured mobile clipping without changing desktop story composition',async()=>{
  const {withMobileCropCorrections}=await import('../src/visual-correction-pipeline');
  const initial:any={brandName:'Studio',folioSystem:'folio-v1',pages:[{id:'home',slug:'',sections:[
    {id:'gallery',type:'gallery',media:[{type:'image',url:'/images/editorial/rings.jpg'},{type:'image',url:'/images/editorial/ring-detail.jpg'}],
      storySpec:{layout:'diptych',mobile:'wide',side:'start'}}
  ]}]};
  const frames=await Promise.resolve([{pageId:'home',device:'mobile' as const,image:'data:image/png;base64,AA==',storyCropRisks:['gallery','missing']}]);
  const proposals=withMobileCropCorrections(initial,frames,[]);
  expect(proposals).toHaveLength(1);
  expect(proposals[0]).toMatchObject({action:'story-layout',layout:'diptych',mobile:'stack',side:'start'});
  expect(initial.pages[0].sections[0].storySpec.mobile).toBe('wide');
  expect(withMobileCropCorrections(initial,frames,[{pageId:'home',sectionId:'gallery',action:'folio-layout'}])).toHaveLength(1);
});

it('only accepts verified reused source media when comparing candidates',()=>{
  const initial:any={brandName:'Studio',pages:[{id:'home',slug:'',sections:[
    {id:'hero',type:'hero',heroLayout:'masthead'},
    {id:'intro',type:'text',title:'Introduction'},
    {id:'photo',type:'photo',media:[{type:'image',url:'/images/editorial/rings.jpg'}]}
  ]}]};
  const candidate=structuredClone(initial);
  candidate.pages[0].sections[0].media=[structuredClone(initial.pages[0].sections[2].media[0])];
  candidate.pages[0].sections[0].heroLayout='image-first';
  expect(compareVisualCandidates(initial,candidate,assessment(8),assessment(9)).contentPreserved).toBe(true);
  candidate.pages[0].sections[0].media[0].url='https://example.com/unverified.jpg';
  expect(compareVisualCandidates(initial,candidate,assessment(8),assessment(9)).contentPreserved).toBe(false);
});
