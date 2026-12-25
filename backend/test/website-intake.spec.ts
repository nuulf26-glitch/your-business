import { applyWebsiteDesignPreferences, parseDesignPreferences, parseIntake, WebsiteIntakeStore } from '../src/website-intake';

const draft=()=>({industry:'store',name:'Atelier',brief:'A jewelry store',audience:'',details:{materials:'Gold'},preferences:{},assets:[],step:0});
describe('website creation intake',()=>{
  it('saves incomplete drafts and validates final preferences separately',()=>{
    expect(parseIntake({...draft(),name:'',preferences:{backgroundColor:'#ab'}}).preferences.backgroundColor).toBe('#ab');
    expect(()=>parseDesignPreferences({backgroundColor:'#ab'})).toThrow();
    expect(()=>parseDesignPreferences({headingFont:'untrusted font'})).toThrow();
    expect(()=>parseIntake({...draft(),industry:'unknown'})).toThrow();
  });
  it('rejects duplicate image roles and IDs',()=>{
    const id='12345678-1234-1234-1234-123456789abc';
    expect(()=>parseIntake({...draft(),assets:[{id,role:'logo',alt:'Logo'},{id,role:'hero',alt:'Hero'}]})).toThrow();
  });
  it('sets clean defaults for new drafts and preserves explicit preferences',()=>{
    const model:Record<string,any>={backgroundColor:'#f7f4ee',textColor:'#222222',primaryColor:'#514638',headingFont:'Georgia',
      pages:[{sections:[{style:{fontFamily:'Georgia',color:'#222222'}},{style:{backgroundColor:'#123456',color:'#ffffff'}}]}]};
    applyWebsiteDesignPreferences(model,{headingFont:'Tahoma',primaryColor:'#123456'},'A gold jewelry store');
    expect(model.backgroundColor).toBe('#ffffff');
    expect(model.textColor).toBe('#111111');
    expect(model.primaryColor).toBe('#123456');
    expect(model.pages[0].sections[0].style).toEqual({fontFamily:'Tahoma',color:'#111111'});
    expect(model.pages[0].sections[1].style.color).toBe('#ffffff');
    expect(model.sections).toBe(model.pages[0].sections);
  });
  it('respects requested colors and logo identity',()=>{
    const model={backgroundColor:'#123456',textColor:'#ffffff',primaryColor:'#abcdef',headingFont:'Georgia'};
    applyWebsiteDesignPreferences(model,{},'Use background #123456 and text #ffffff');
    expect(model.backgroundColor).toBe('#123456');
    expect(model.textColor).toBe('#ffffff');
    applyWebsiteDesignPreferences(model,{},'Our brand',true);
    expect(model.backgroundColor).toBe('#123456');
  });
  it('rejects media not owned by the account',async()=>{
    const db={mediaAsset:{findMany:jest.fn().mockResolvedValue([])}} as any;
    const store=new WebsiteIntakeStore(db);
    await expect(store.save('business','owner',{...draft(),assets:[{id:'12345678-1234-1234-1234-123456789abc',role:'logo',alt:'Logo'}]},0)).rejects.toThrow();
  });
  it('checks revision on updates and reports conflicts',async()=>{
    const db={businessRecord:{updateMany:jest.fn().mockResolvedValue({count:0})}} as any;
    const store=new WebsiteIntakeStore(db);
    await expect(store.save('business','owner',draft(),2)).rejects.toThrow('another session');
    expect(db.businessRecord.updateMany.mock.calls[0][0].where).toEqual({id:'website-intake:business',businessId:'business',type:'website-intake',status:'2'});
  });
});
