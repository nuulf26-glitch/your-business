import {applyWebsiteVisualReview} from '../src/website-visual-review';
describe('bounded visual corrections',()=>{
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
