import {compileFlexibleDraft,runFlexibleWebsiteExperiment,refineGeneratedTypography,completeInquiryRoutes,completeCommerceJourneys,completeIndustryJourneys,protectEditorialHeroSubject,bindMerchantProductPages} from '../src/flexible-website-generator';
import {editorialIndustry} from '../src/builder-editorial';
const merchant={name:'Aster',brief:'A jewelry studio. Visitors can inquire about a design.',language:'en' as const,
 industry:'jewelry',assets:[{id:'hero',url:'/images/editorial/filigree-ring.jpg',alt:'Filigree ring'}],capabilities:{}};
const section=(type:string,title:string)=>({type,title,body:'Explore the design approach.',eyebrow:'',assetId:'',targetPageSlug:'',buttonText:'',heroLayout:'masthead'});
const draft=()=>({palette:{primaryColor:'#554236',backgroundColor:'#f5f0e7',textColor:'#27221e',headingFont:'Georgia',bodyFont:'Arial'},
 pages:[{title:'Home',slug:'',description:'Studio introduction',sections:[{...section('hero','Filigree study'),assetId:'hero',targetPageSlug:'contact',buttonText:'Contact'},section('text','The approach'),section('footer','Aster')]},
 {title:'Contact',slug:'contact',description:'Send an inquiry',sections:[section('contact','Contact')]}]});
describe('flexible website draft',()=>{
 it('binds named product pages to their own catalog records and leaves ambiguous names alone',()=>{
  const model={pages:[{sections:[{type:'hero'}]},{title:'Stone Ring',sections:[{id:'hero',type:'hero',image:'wrong'}]}]};
  const result=bindMerchantProductPages(structuredClone(model),[{name:'Stone Ring',description:'A silver band.'}]);
  expect(result.pages[1].sections[0]).toMatchObject({type:'product',productName:'Stone Ring',body:'A silver band.'});
  expect(result.pages[1].sections[0]).not.toHaveProperty('image');
  const ambiguous=bindMerchantProductPages(structuredClone(model),[{name:'Stone Ring'},{name:'Stone Ring'}]);
  expect(ambiguous.pages[1].sections[0].type).toBe('hero');
 });
 it('applies a validated art direction profile and rejects unbounded directions',async()=>{
  const artDirection={audience:'Collectors',positioning:'Sculptural jewelry',motif:'Material studies',
    profile:'objects',imageTreatment:'detail',rhythm:'gallery'};
  const raw={...draft(),artDirection};
  expect(compileFlexibleDraft(raw,merchant).designProfile).toBe('objects');
  expect(()=>compileFlexibleDraft({...raw,artDirection:{...artDirection,profile:'arbitrary'}},merchant)).toThrow();
  expect(()=>compileFlexibleDraft({...raw,artDirection:{...artDirection,motif:''}},merchant)).toThrow();
  let layoutDirection:unknown;
  await runFlexibleWebsiteExperiment(merchant,async(stage,input)=>{
   if(stage==='draft')return raw;
   layoutDirection=input.artDirection;
   return {pages:[]}; // The safe fallback preserves the draft.
  });
  expect(layoutDirection).toEqual(artDirection);
 });
 it('keeps editorial image subjects visible unless an overlay was requested',()=>{
  const hero={heroLayout:'overlay',image:'/images/editorial/filigree-ring.jpg'};
  expect(protectEditorialHeroSubject({...hero},'A jewelry studio').heroLayout).toBe('image-first');
  expect(protectEditorialHeroSubject({...hero},'Use a text overlay').heroLayout).toBe('overlay');
  expect(protectEditorialHeroSubject({...hero,image:'/api/v1/uploads/media/owned'},'A studio').heroLayout).toBe('overlay');
 });
 it('resolves a model collection on pricing and integration pages to merchant catalog sections',()=>{
  const raw=draft();
  raw.pages.push({title:'Plans',slug:'plans',description:'Plan options',sections:[section('collection','Plans')]},
    {title:'Integrations',slug:'integrations',description:'Connected tools',sections:[section('collection','Integrations')]});
  const result=compileFlexibleDraft(raw,{...merchant,capabilities:{plans:true,integrations:true}});
  expect(result.pages[2].sections[0]).toMatchObject({type:'plans',dataSource:'catalog'});
  expect(result.pages[3].sections[0]).toMatchObject({type:'integrations',dataSource:'catalog'});
  expect(()=>compileFlexibleDraft(raw,merchant)).toThrow();
  const withPlans=completeIndustryJourneys(result,{...merchant,brief:'Show pricing plans',capabilities:{plans:true}});
  expect(withPlans.pages.filter((p:any)=>p.sections.some((s:any)=>s.type==='plans'))).toHaveLength(1);
  expect(withPlans.pages.some((p:any)=>p.slug==='pricing')).toBe(false);
  expect(withPlans.pages.filter((p:any)=>p.sections.some((s:any)=>s.type==='contact'))).toHaveLength(1);
  const repeated=completeIndustryJourneys(withPlans,{...merchant,brief:'Show pricing plans',capabilities:{plans:true}});
  expect(repeated.pages.filter((p:any)=>p.sections.some((s:any)=>s.type==='contact'))).toHaveLength(1);
 });
 it('resolves use-case collections and inquiry forms even when booking is available',()=>{
  const raw=draft();
  raw.pages.push({title:'Use Cases',slug:'use-cases',description:'Reporting',sections:[section('collection','Finance review')]},
    {title:'Inquiry',slug:'inquiry',description:'Contact',sections:[section('booking','Ask a question')]});
  const result=compileFlexibleDraft(raw,{...merchant,capabilities:{useCases:true,booking:true}});
  expect(result.pages[2].sections[0]).toMatchObject({type:'services',dataSource:'useCases'});
  expect(result.pages[3].sections[0].type).toBe('contact');
 });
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
 it('curates home catalogs and scopes collection pages to merchant records',()=>{
  const m=compileFlexibleDraft(draft(),merchant);
  m.pages.push({id:'edit',slug:'evening',title:'Evening Edit',description:'',sections:[]});
  completeCommerceJourneys(m,{...merchant,brief:'An online store',capabilities:{commerce:true},
    catalogContext:{products:[{category:'Dresses',details:{collection:'Evening Edit'}}]}});
  expect(m.pages[0].sections.find((s:any)=>s.type==='collection')).toMatchObject({limit:4,preview:true});
  expect(m.pages.find((p:any)=>p.id==='edit').sections[0]).toMatchObject({type:'collection',collectionFilter:'Evening Edit'});
 });
 it('connects requested software demonstrations and use cases to their own catalogs',()=>{
  const m=compileFlexibleDraft(draft(),merchant);
  completeIndustryJourneys(m,{...merchant,brief:'Show product demonstrations and use cases',capabilities:{projects:true,useCases:true}});
  expect(m.pages.find((p:any)=>p.slug==='product-demos').sections[0]).toMatchObject({type:'gallery',dataSource:'catalog'});
  expect(m.pages.find((p:any)=>p.slug==='use-cases').sections[0]).toMatchObject({type:'services',dataSource:'useCases'});
 });
 it('renders a connected demo catalog only once even inside nested layouts',()=>{
  const m=compileFlexibleDraft(draft(),merchant);
  m.pages.push({id:'demos',slug:'demos',title:'Product demonstrations',description:'',sections:[
   {id:'group',type:'group',children:[{id:'a',type:'gallery',dataSource:'catalog'},
    {id:'b',type:'gallery',dataSource:'catalog'}]} as any]});
  completeIndustryJourneys(m,{...merchant,brief:'Show product demonstrations',capabilities:{projects:true}});
  const children=(m.pages.find((p:any)=>p.id==='demos')!.sections[0] as any).children;
  expect(children).toHaveLength(1);expect(children[0].title).toBe('Product demonstrations');
 });
 it('renders supplied restaurant hours on the visit page even when the model only adds a heading',()=>{
  const m=compileFlexibleDraft(draft(),merchant);
  m.pages.push({id:'visit',slug:'visit',title:'Visit',sections:[{id:'hours-heading',type:'heading',title:'Hours'},{id:'footer',type:'footer'}]});
  completeIndustryJourneys(m,{...merchant,brief:'Restaurant with menu and reservations. Use the supplied menu and hours only.',capabilities:{menu:true,booking:true,hours:true}});
  expect(m.pages.find((p:any)=>p.id==='visit').sections[0]).toMatchObject({type:'hours',title:'Opening hours'});
  expect(m.businessSetupRequired||[]).not.toContain('hours');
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
