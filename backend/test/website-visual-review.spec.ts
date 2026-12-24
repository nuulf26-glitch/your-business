import {applyWebsiteVisualReview} from '../src/website-visual-review';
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
