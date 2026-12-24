import { validateWebsite } from '../src/website-policy';

describe('collection story image control', () => {
  const site=(section:Record<string,unknown>)=>({brandName:'Atelier',pages:[{
    id:'home',slug:'',title:'Home',sections:[{id:'story',type:'text',title:'Studio',body:'Collection',...section}]
  }]});
  it('preserves a boolean choice on text sections',()=>{
    expect(validateWebsite(site({showCollectionImage:false})).pages[0].sections[0].showCollectionImage).toBe(false);
  });
  it('rejects invalid values and controls on other section types',()=>{
    expect(()=>validateWebsite(site({showCollectionImage:'yes'}))).toThrow('Invalid collection image setting');
    expect(()=>validateWebsite(site({type:'heading',showCollectionImage:true}))).toThrow('Invalid collection image setting');
  });
});
