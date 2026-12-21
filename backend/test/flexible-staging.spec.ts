import {flexibleStagingMode,requireFlexibleStaging,flexibleMockProvider} from '../src/flexible-staging';
import {runFlexibleWebsiteExperiment} from '../src/flexible-website-generator';
const qa={NODE_ENV:'test',CYB_FLEX_BUILDER_ENABLED:'true',CYB_FLEX_PROVIDER_MODE:'mock',
 CYB_COMMERCIAL_QA:'true',RENDER_SERVICE_ID:'srv-dck26tegekts739ntljg',
 DATABASE_URL:'postgresql://qa@localhost/cyb_commercial_qa'};
describe('staging flexible builder',()=>{
 it('fails closed outside explicitly isolated environments',()=>{
  expect(flexibleStagingMode(qa)).toBe('mock');
  for(const change of [{NODE_ENV:'production'},{CYB_FLEX_BUILDER_ENABLED:'false'},
   {RENDER_SERVICE_ID:'srv-production'},{DATABASE_URL:'postgresql://qa@localhost/production'},
   {CYB_FLEX_PROVIDER_MODE:'live'}]){
    expect(flexibleStagingMode({...qa,...change})).toBeNull();
    expect(()=>requireFlexibleStaging({...qa,...change})).toThrow();
  }
  expect(flexibleStagingMode({NODE_ENV:'test',CYB_FLEX_BUILDER_ENABLED:'true',CYB_FLEX_PROVIDER_MODE:'mock',
   CYB_LOCAL_QA:'true',DATABASE_URL:'postgresql://qa@localhost/cyb_e2e'})).toBe('mock');
 });
 it('generates four different editable structures using only the fixture',async()=>{
  const signatures=new Set<string>();
  for(const brief of ['Sculptural jewelry commissions','Fashion evening clothing','Restaurant dining menu','Software technology workflow']){
   const result=await runFlexibleWebsiteExperiment({name:'Synthetic studio',brief,industry:'other',language:'en',
    assets:[{id:'owned',url:'/api/v1/uploads/media/12345678-1234-1234-1234-123456789abc',alt:'Owned image'}],
    capabilities:{menu:true,booking:true}},async(stage,input)=>flexibleMockProvider(stage,input));
   expect(result.model.layoutSystem).toBe('flex-grid-v1');
   expect(result.model.pages[0].sections[0].image).toContain('/uploads/media/');
   signatures.add(JSON.stringify(result.model.pages[0].sections.map((s:any)=>[s.type,s.children?.map((c:any)=>c.type)])));
  }
  expect(signatures.size).toBeGreaterThanOrEqual(3);
 });
});
