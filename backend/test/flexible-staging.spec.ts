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
 it('permits live mode only on the dedicated staging database and explicit gate',()=>{
  const live={NODE_ENV:'staging',CYB_FLEX_BUILDER_ENABLED:'true',CYB_FLEX_PROVIDER_MODE:'live',CYB_FLEX_LIVE_APPROVED:'true',
   RENDER_SERVICE_ID:'srv-dbf7a6u7bikc73cevhjg',PUBLIC_APP_URL:'https://getcyb-staging-web.onrender.com',
   DATABASE_URL:'postgresql://qa@localhost/getcyb_staging_db'};
  expect(flexibleStagingMode(live)).toBe('live');
  for(const change of [{NODE_ENV:'production'},{DATABASE_URL:'postgresql://qa@localhost/production'},
    {CYB_FLEX_LIVE_APPROVED:'false'},{RENDER_SERVICE_ID:'srv-other'}])expect(flexibleStagingMode({...live,...change})).toBeNull();
 });
 it('limits the local live bridge to its isolated test process',()=>{
  const local={NODE_ENV:'test',CYB_FLEX_BUILDER_ENABLED:'true',CYB_FLEX_PROVIDER_MODE:'live',
   CYB_FLEX_LIVE_APPROVED:'true',CYB_LOCAL_LIVE_QA:'true',OPENAI_API_KEY:'staging-bridge-only',
   DATABASE_URL:'postgresql://qa@127.0.0.1:55440/cyb_live_qa'};
  expect(flexibleStagingMode(local)).toBe('live');
  for(const change of [{NODE_ENV:'production'},{CYB_LOCAL_LIVE_QA:'false'},
    {RENDER_SERVICE_ID:'srv-production'},{OPENAI_API_KEY:'other'},
    {DATABASE_URL:'postgresql://qa@127.0.0.1:55440/production'}])
    expect(flexibleStagingMode({...local,...change})).toBeNull();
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
