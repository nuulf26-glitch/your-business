import {applyWebsiteVisualReview} from '../src/website-visual-review';

it('keeps a heading next to its paragraph when moving sections',()=>{
  const model:any={brandName:'Studio',pages:[{id:'home',slug:'',sections:[
    {id:'heading',type:'heading',title:'Contact'}, {id:'body',type:'text',body:'Contact us'},
    {id:'form',type:'contact'}]}]};
  const result=applyWebsiteVisualReview(model,[{pageId:'home',sectionId:'heading',action:'move-before',
    anchorId:'form',reason:'Separate heading'}]);
  expect(result.changes).toHaveLength(0);
  expect(result.decisions[0].status).toBe('reading-order');
  expect(result.model.pages[0].sections.map((s:any)=>s.id)).toEqual(['heading','body','form']);
});
describe('bounded visual corrections',()=>{
 it('accepts only type-compatible structural treatments on opted-in sites',()=>{
  const model={brandName:'Studio',folioSystem:'folio-v1',pages:[{id:'home',slug:'',sections:[
    {id:'catalog',type:'collection',folioLayout:'catalog-folio',title:'Collection'},
    {id:'menu',type:'menu',folioLayout:'menu-register',title:'Menu'},
  ]}]};
  const result=applyWebsiteVisualReview(model,[
    {pageId:'home',sectionId:'catalog',action:'folio-layout',layout:'catalog-grid',reason:'Improve scan density.'},
    {pageId:'home',sectionId:'menu',action:'folio-layout',layout:'catalog-grid',reason:'Invalid treatment.'},
  ]);
  expect(result.changes).toHaveLength(1);
  expect(result.model.pages[0].sections[0]).toMatchObject({folioLayout:'catalog-grid',title:'Collection'});
  expect(result.model.pages[0].sections[1].folioLayout).toBe('menu-register');
  expect(model.pages[0].sections[0].folioLayout).toBe('catalog-folio');
 });
 it('changes only existing visual properties and preserves content',()=>{
  const model={brandName:'Studio',pages:[{id:'home',slug:'',sections:[
   {id:'hero',type:'hero',title:'Studio',heroLayout:'split'},
   {id:'text',type:'text',body:'Verified facts'}]}]};
  const result=applyWebsiteVisualReview(model,[
   {pageId:'home',sectionId:'hero',action:'masthead',reason:'Improve composition'},
   {pageId:'home',sectionId:'text',action:'compact',reason:'Reduce space'},
   {pageId:'home',sectionId:'text',action:'replace-content',reason:'Untrusted'},
   {pageId:'other',sectionId:'hero',action:'compact',reason:'Unknown page'}
  ]);
  expect(result.changes).toHaveLength(2);
  expect(result.model.pages[0].sections[0].heroLayout).toBe('masthead');
  expect(result.model.pages[0].sections[1]).toMatchObject({body:'Verified facts',style:{paddingY:24}});
  expect(model.pages[0].sections[0].heroLayout).toBe('split');
 });
});

it('allows a bounded story composition change without changing merchant content',()=>{
  const model:any={brandName:'Sample',folioSystem:'folio-v1',pages:[{id:'home',slug:'',title:'Home',
    sections:[{id:'gallery',type:'gallery',title:'Study',media:[{type:'image',url:'/images/editorial/rings.jpg'}],storySpec:{layout:'plate',mobile:'inset',side:'start'}}]}]};
  const result=applyWebsiteVisualReview(model,[
    {pageId:'home',sectionId:'gallery',action:'story-layout',layout:'margin',mobile:'wide',side:'end',reason:'Improve reading order.'},
    {pageId:'home',sectionId:'gallery',action:'story-layout',layout:'<script>',mobile:'wide',side:'end',reason:'Invalid.'}
    ,{pageId:'home',sectionId:'gallery',action:'story-layout',layout:'sequence',mobile:'wide',side:'end',reason:'Too few images.'}
  ]);
  expect(result.changes).toHaveLength(1);
  expect(result.model.pages[0].sections[0]).toMatchObject({title:'Study',storySpec:{layout:'margin',mobile:'wide',side:'end'}});
});

it('translates legacy layout names and rejects conflicting hero instructions',()=>{
  const model:any={brandName:'Sample',folioSystem:'folio-v1',pages:[{id:'home',slug:'',sections:[
    {id:'hero',type:'hero',image:'/images/editorial/rings.jpg',heroLayout:'masthead'},
    {id:'catalog',type:'collection',folioLayout:'catalog-grid'}
  ]}]};
  const result=applyWebsiteVisualReview(model,[
    {pageId:'home',sectionId:'hero',action:'split',reason:'First proposal'},
    {pageId:'home',sectionId:'hero',action:'image-first',reason:'Conflicting proposal'},
    {pageId:'home',sectionId:'catalog',action:'catalog-index',reason:'Use a readable index'}
  ]);
  expect(result.changes.map(c=>c.action)).toEqual(['folio-layout']);
  expect(result.decisions.filter(d=>d.status==='conflict')).toHaveLength(2);
  expect(result.model.pages[0].sections[0].heroLayout).toBe('masthead');
  expect(result.model.pages[0].sections[1].folioLayout).toBe('catalog-index');
});

it('does not assign an image-first layout to a text-only hero',()=>{
  const result=applyWebsiteVisualReview({brandName:'Studio',pages:[{id:'home',slug:'',sections:[
    {id:'hero',type:'hero',title:'Plans'}]}]},[
    {pageId:'home',sectionId:'hero',action:'image-first',reason:'Show the product'}
  ]);
  expect(result.changes).toHaveLength(0);
  expect(result.decisions[0].status).toBe('unsupported');
});

it('supports validated responsive group composition without changing child content',()=>{
  const model:any={brandName:'Studio',pages:[{id:'home',slug:'',sections:[
    {id:'group',type:'group',children:[{id:'a',type:'text',body:'A'},{id:'b',type:'text',body:'B'}]}
  ]}]};
  const layoutSpec={tracks:{laptop:[2,1],ipad:[1,1],phone:[1]},gap:'normal',align:'start',inset:'none',motion:'none'};
  const result=applyWebsiteVisualReview(model,[
    {pageId:'home',sectionId:'group',action:'group-layout',layoutSpec,spans:{a:{laptop:2}},reason:'Lead across two tracks'}
  ]);
  expect(result.changes).toHaveLength(1);
  expect(result.model.pages[0].sections[0]).toMatchObject({layoutSpec,children:[
    {id:'a',body:'A',layoutSpan:{laptop:2}},{id:'b',body:'B'}
  ]});
  const bad=applyWebsiteVisualReview(model,[
    {pageId:'home',sectionId:'group',action:'group-layout',layoutSpec,spans:{a:{phone:2}},reason:'Invalid span'}
  ]);
  expect(bad.changes).toHaveLength(0);
  expect(bad.decisions[0].status).toBe('invalid-grid');
});

it('reuses only an existing same-page image for a text-only hero',()=>{
  const model:any={brandName:'Studio',pages:[{id:'home',slug:'',sections:[
    {id:'hero',type:'hero',title:'Workspace',heroLayout:'masthead'},
    {id:'intro',type:'text',title:'Introduction'},
    {id:'photo',type:'photo',media:[{type:'image',url:'/images/editorial/analytics-screen.jpg',alt:'Workspace'}]}
  ]}]};
  const proposal={pageId:'home',sectionId:'hero',action:'hero-media',sourceSectionId:'photo',imageIndex:0,
    layout:'image-first',reason:'Show the workspace'};
  const result=applyWebsiteVisualReview(model,[proposal]);
  expect(result.changes).toHaveLength(1);
  expect(result.model.pages[0].sections[0].media).toEqual(model.pages[0].sections[2].media);
  expect(result.model.pages[0].sections[2]).toEqual(model.pages[0].sections[2]);
  expect(applyWebsiteVisualReview(model,[{...proposal,imageIndex:9}]).changes).toHaveLength(0);
  expect(applyWebsiteVisualReview(model,[{...proposal,sourceSectionId:'other-page'}]).changes).toHaveLength(0);
});

it('does not duplicate an adjacent image or guess an incomplete hero selection',()=>{
  const model:any={brandName:'Studio',pages:[{id:'home',slug:'',sections:[
    {id:'hero',type:'hero',title:'Workspace',heroLayout:'masthead'},
    {id:'photo',type:'photo',media:[{type:'image',url:'/images/editorial/analytics-screen.jpg',alt:'Workspace'}]}
  ]}]};
  const proposal={pageId:'home',sectionId:'hero',action:'hero-media',reason:'Integrate the workspace image.'};
  const result=applyWebsiteVisualReview(model,[proposal]);
  expect(result.changes).toHaveLength(0);
  expect(applyWebsiteVisualReview(model,[{...proposal,sourceSectionId:'photo',imageIndex:0,layout:'split'}]).changes).toHaveLength(0);
  expect(applyWebsiteVisualReview(model,[{...proposal,imageIndex:9}]).changes).toHaveLength(0);
});
