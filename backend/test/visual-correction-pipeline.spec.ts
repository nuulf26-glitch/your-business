import {runVisualCorrection} from '../src/visual-correction-pipeline';
const model={brandName:'Demo',pages:[{id:'home',slug:'',title:'Home',sections:[
  {id:'hero',type:'hero',title:'Welcome'},{id:'text',type:'text',title:'Details',body:'Details here'}]}]};
describe('bounded visual correction',()=>{
  it('requires every page and viewport',async()=>{
    await expect(runVisualCorrection(model,async()=>[],async()=>({findings:[],corrections:[]}))).rejects.toThrow('evidence');
  });
  it('corrects and reassesses once without mutating the original',async()=>{
    const render=jest.fn(async()=>['desktop','mobile'].map(device=>({pageId:'home',device:device as 'desktop'|'mobile',image:'data:image/png;base64,AA=='})));
    const review=jest.fn(async()=>({findings:['Spacing'],corrections:[{pageId:'home',sectionId:'text',action:'responsive-compact',reason:'Mobile spacing'}]}));
    const result=await runVisualCorrection(model,render,review);
    expect(render).toHaveBeenCalledTimes(2);expect(review).toHaveBeenCalledTimes(2);
    expect(result.changes).toHaveLength(1);
    expect(model.pages[0].sections[1]).not.toHaveProperty('responsive');
  });
});

it('requires every product detail viewport and limits product changes to the shared layout',async()=>{
 const render=async()=>['home','product:p1'].flatMap(pageId=>['desktop','mobile'].map(device=>({
   pageId,device:device as 'desktop'|'mobile',image:'data:image/png;base64,AA=='})));
 const result=await runVisualCorrection(model,render,async()=>({findings:[],corrections:[
   {pageId:'product:p1',action:'product-layout',layout:'gallery-first',reason:'More room for images'}]}),
   async()=>undefined,['p1']);
 expect(result.model.productPageLayout).toBe('gallery-first');
 await expect(runVisualCorrection(model,async()=>[],async()=>({findings:[],corrections:[]}),
   async()=>undefined,['p1'])).rejects.toThrow('evidence');
});
