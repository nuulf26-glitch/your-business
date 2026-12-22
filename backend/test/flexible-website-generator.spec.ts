import {compileFlexibleDraft,runFlexibleWebsiteExperiment,refineGeneratedTypography,completeInquiryRoutes,completeCommerceJourneys,completeIndustryJourneys} from '../src/flexible-website-generator';
import {editorialIndustry} from '../src/builder-editorial';
const merchant={name:'Aster',brief:'A jewelry studio. Visitors can inquire about a design.',language:'en' as const,
 industry:'jewelry',assets:[{id:'hero',url:'/images/editorial/filigree-ring.jpg',alt:'Filigree ring'}],capabilities:{}};
const section=(type:string,title:string)=>({type,title,body:'Explore the design approach.',eyebrow:'',assetId:'',targetPageSlug:'',buttonText:'',heroLayout:'masthead'});
const draft=()=>({palette:{primaryColor:'#554236',backgroundColor:'#f5f0e7',textColor:'#27221e',headingFont:'Georgia',bodyFont:'Arial'},
 pages:[{title:'Home',slug:'',description:'Studio introduction',sections:[{...section('hero','Filigree study'),assetId:'hero',targetPageSlug:'contact',buttonText:'Contact'},section('text','The approach'),section('footer','Aster')]},
 {title:'Contact',slug:'contact',description:'Send an inquiry',sections:[section('contact','Contact')]}]});
describe('flexible website draft',()=>{
 it('builds a shop journey with preview-only setup when inventory is missing',()=>{
  const m=compileFlexibleDraft(draft(),merchant);
  const shop=completeCommerceJourneys(m,{...merchant,brief:'Fashion online store',capabilities:{}});
  expect(shop.catalogSetupRequired).toBe(true);
  expect(shop.pages.some((p:any)=>p.sections.some((s:any)=>s.type==='collection'&&s.browse))).toBe(true);
  expect(shop.pages[0].sections.some((s:any)=>s.type==='collection'&&s.preview)).toBe(true);
  const excluded=compileFlexibleDraft(draft(),merchant);
  expect(completeCommerceJourneys(excluded,{...merchant,brief:'No online store'}).pages).toHaveLength(2);
 });
 it('adds requested native guides and flags unconfigured bookings without inventing facts',()=>{
  const m=compileFlexibleDraft(draft(),merchant);
  completeIndustryJourneys(m,{...merchant,brief:'Include a size guide, opening hours and online booking',capabilities:{}});
  expect(m.pages.some((p:any)=>p.sections.some((s:any)=>s.type==='hours'))).toBe(true);
  expect(m.pages.some((p:any)=>p.title==='Size guide')).toBe(true);
  expect(m.businessSetupRequired).toEqual(['booking','hours']);
 });
 it('links industry journeys to merchant catalogs and flags missing information',()=>{
  const m=compileFlexibleDraft(draft(),merchant);
  completeIndustryJourneys(m,{...merchant,brief:'Technology site with pricing plans and software integrations',capabilities:{plans:true}});
  expect(m.pages.find((p:any)=>p.slug==='pricing').sections[0]).toMatchObject({type:'plans',dataSource:'catalog'});
  expect(m.pages.find((p:any)=>p.slug==='integrations').sections[0]).toMatchObject({type:'integrations',dataSource:'catalog'});
  expect(m.businessSetupRequired).toEqual(['integrations']);
  const restaurant=compileFlexibleDraft(draft(),merchant);
  completeIndustryJourneys(restaurant,{...merchant,brief:'A restaurant with a menu and reservations'});
  expect(restaurant.pages.some((p:any)=>p.sections.some((s:any)=>s.type==='menu'))).toBe(true);
  expect(restaurant.businessSetupRequired).toEqual(['menu','booking']);
 });
 it('resolves a specific brief for general store categories without guessing ambiguous subjects',()=>{
  expect(editorialIndustry('retail','Fashion evening clothing studio')).toBe('fashion');
  expect(editorialIndustry('retail','Fashion and jewelry studio')).toBeUndefined();
  expect(editorialIndustry('jewelry','A studio')).toBe('jewelry');
 });
 it('retains the first authorized hero image when the model omits asset IDs',()=>{
  const d=draft();d.pages[0].sections[0].assetId='';
  expect(compileFlexibleDraft(d,merchant).pages[0].sections[0]).toMatchObject({image:merchant.assets[0].url,alt:'Filigree ring'});
  expect(compileFlexibleDraft(d,{...merchant,assets:[]}).pages[0].sections[0]).not.toHaveProperty('image');
 });
 it('keeps generated paragraphs and links compact and adds an explicitly requested inquiry route',()=>{
  const m=compileFlexibleDraft(draft(),merchant);
  const text=m.pages[0].sections[1] as any;
  text.style={backgroundColor:'#111111',color:'#ffffff',fontSize:100,paddingY:88};
  refineGeneratedTypography(m);
  expect(text.style).toEqual({fontSize:24,paddingY:12});
  (m.pages[1].sections as any[]).splice(0,1);
  completeInquiryRoutes(m,'Invite commission inquiries.');
  expect(m.pages[1].sections.some((s:any)=>s.type==='contact')).toBe(true);
  expect(m.pages[0].sections[0]).toMatchObject({targetPageId:'page-1',buttonText:'Contact'});
  completeInquiryRoutes(m,'Invite commission inquiries.');
  expect(m.pages[1].sections.filter((s:any)=>s.type==='contact')).toHaveLength(1);
 });
 it('publishes localized page identifiers as safe URLs while preserving links',()=>{
  const d=draft();d.pages[1].slug='الاستفسار';d.pages[0].sections[0].targetPageSlug='الاستفسار';
  const m=compileFlexibleDraft(d,{...merchant,language:'ar'});
  expect(m.pages[1].slug).toMatch(/^page-[a-f0-9]{12}$/);
  expect(m.pages[0].sections[0].targetPageId).toBe(m.pages[1].id);
 });
 it('builds distinct pages with approved assets and real navigation targets',async()=>{
  const calls:string[]=[];
  const result=await runFlexibleWebsiteExperiment(merchant,async(stage,input)=>{
   calls.push(stage);
   if(stage==='draft'){expect(input.assets).toEqual([{id:'hero',alt:'Filigree ring'}]);return draft();}
   return {pages:[{pageId:'page-0',nodes:[0,1,2].map(i=>({kind:'section',sectionId:'section-0-'+i}))},
    {pageId:'page-1',nodes:[{kind:'section',sectionId:'section-1-0'}]}]};
  });
  expect(calls).toEqual(['draft','layout']);
  expect(result.model.pages[0].sections[0]).toMatchObject({image:merchant.assets[0].url,targetPageId:'page-1'});
  expect(result.model.layoutSystem).toBe('flex-grid-v1');
 });
 it('rejects invented assets, unsupported business features, unsafe palettes and missing links',()=>{
  for(const change of [
   (d:any)=>d.pages[0].sections[0].assetId='foreign',
   (d:any)=>d.pages[0].sections[1].type='collection',
   (d:any)=>d.palette.primaryColor='url(javascript:alert(1))',
   (d:any)=>d.pages[0].sections[0].targetPageSlug='missing',
   (d:any)=>d.pages[1].slug=''
  ]){const d=draft();change(d);expect(()=>compileFlexibleDraft(d,merchant)).toThrow();}
 });
 it('stops on invalid drafts before asking for a layout',async()=>{
  let calls=0;await expect(runFlexibleWebsiteExperiment(merchant,async()=>{calls++;return {}; })).rejects.toThrow();
  expect(calls).toBe(1);
 });
});
