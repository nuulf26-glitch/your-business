import {compileFlexibleDraft,runFlexibleWebsiteExperiment,refineGeneratedTypography,completeInquiryRoutes,completeCommerceJourneys,completeIndustryJourneys,protectEditorialHeroSubject,bindMerchantProductPages,dedupeCatalogSections,scopeNamedCatalogSections,ensurePageFooters,repairCollectionHeroActions} from '../src/flexible-website-generator';
import {editorialIndustry} from '../src/builder-editorial';
const merchant={name:'Aster',brief:'A jewelry studio. Visitors can inquire about a design.',language:'en' as const,
 industry:'jewelry',assets:[{id:'hero',url:'/images/editorial/filigree-ring.jpg',alt:'Filigree ring'}],capabilities:{}};
const section=(type:string,title:string)=>({type,title,body:'Explore the design approach.',eyebrow:'',assetId:'',targetPageSlug:'',buttonText:'',heroLayout:'masthead'});
const draft=()=>({palette:{primaryColor:'#554236',backgroundColor:'#f5f0e7',textColor:'#27221e',headingFont:'Georgia',bodyFont:'Arial'},
 pages:[{title:'Home',slug:'',description:'Studio introduction',sections:[{...section('hero','Filigree study'),assetId:'hero',targetPageSlug:'contact',buttonText:'Contact'},section('text','The approach'),section('footer','Aster')]},
 {title:'Contact',slug:'contact',description:'Send an inquiry',sections:[section('contact','Contact')]}]});
describe('flexible website draft',()=>{
 it('routes a collection hero to its own catalog when its CTA names a single product',()=>{
  const model:any={language:'en',pages:[{id:'edit',title:'Everyday Forms',sections:[
    {id:'hero',type:'hero',title:'Everyday Forms',targetPageId:'trousers',buttonText:'View Wide Trousers'},
    {id:'catalog',type:'collection'}]},
    {id:'trousers',title:'Wide Trousers',sections:[{id:'product',type:'product'}]}]};
  repairCollectionHeroActions(model);
  expect(model.pages[0].sections[0]).toMatchObject({href:'#catalog',buttonText:'Browse collection'});
  expect(model.pages[0].sections[0].targetPageId).toBeUndefined();
 });
 it('adds an editable footer to generated journey pages without duplicating existing footers',()=>{
  const model:any={brandName:'Studio',pages:[{id:'home',sections:[{id:'home-footer',type:'footer'}]},
    {id:'journey',sections:[{id:'intro',type:'text',title:'Use cases'}]}]};
  ensurePageFooters(model);ensurePageFooters(model);
  expect(model.pages[0].sections).toHaveLength(1);
  expect(model.pages[1].sections[1]).toMatchObject({type:'footer',title:'Studio'});
  expect(model.pages[1].sections).toHaveLength(2);
 });
 it('keeps a requested commission form reachable when all page slots are occupied',()=>{
  const pages=Array.from({length:12},(_,i)=>({id:'p'+i,slug:i?'page-'+i:'',title:i?'Study '+i:'Home',
   sections:i?[{id:'s'+i,type:'text'}]:[{id:'hero',type:'hero',targetPageId:'p1',buttonText:'Shop'}]}));
  const model:any={language:'en',pages,sections:pages[0].sections};
  completeInquiryRoutes(model,'Make commission inquiries clear.');
  expect(model.pages).toHaveLength(12);
  expect(model.pages[0].sections[0]).toMatchObject({targetPageId:'p1',buttonText:'Shop'});
  const form=model.pages[0].sections.find((s:any)=>s.type==='contact');
  expect(form).toBeDefined();
  expect(model.pages[0].sections[1]).toMatchObject({type:'button',href:'#'+form.id});
 });
 it('previews supplied workflows on relevant secondary pages without changing pricing or contact',()=>{
  const raw:any=draft();
  raw.artDirection={audience:'Operations teams',positioning:'Reporting workspace',motif:'Review flows',
   profile:'interface',imageTreatment:'interface',rhythm:'compact'};
  raw.pages.push({title:'Workflow',slug:'workflow',description:'Review workflow',
   sections:[section('heading','Reporting workflow')]});
  raw.pages.push({title:'Plans',slug:'plans',description:'Compare plans',
   sections:[section('hero','Compare plans')]});
  const model=compileFlexibleDraft(raw,{...merchant,industry:'technology',capabilities:{useCases:true},
   catalogContext:{useCases:[{name:'Reporting',description:'Review reports.'}]}});
  expect(model.pages[2].sections[0].interfacePreview).toBe(true);
  expect(model.pages[3].sections[0].interfacePreview).toBeUndefined();
 });
 it('uses compatible AI-selected section presentations and ignores incompatible choices',()=>{
  const raw=draft();
  Object.assign(raw.pages[0].sections[1],{sectionPresentation:'text-chapter'});
  Object.assign(raw.pages[1].sections[0],{sectionPresentation:'menu-register'});
  const model=compileFlexibleDraft(raw,merchant);
  expect(model.pages[0].sections[1].folioLayout).toBe('text-chapter');
  expect(model.pages[1].sections[0].folioLayout).toBeUndefined();
 });
 it('renders the merchant menu once and removes generated duplicate dish lists',()=>{
  const model:any={pages:[{id:'home',title:'Home',sections:[{id:'hero',type:'hero'}]},
   {id:'menu',title:'Menu',sections:[{id:'intro',type:'text',body:'Garden mezze and Roast chicken'},
    {id:'group',type:'group',children:[{id:'a',type:'menu',title:'Small plates',body:'Garden mezze $14'},
      {id:'b',type:'menu',title:'Mains',body:'Roast chicken $26'}]}]}]};
  completeIndustryJourneys(model,{...merchant,brief:'Restaurant menu',capabilities:{menu:true},
    catalogContext:{menu:[{name:'Garden mezze',category:'Small plates'},{name:'Roast chicken',category:'Mains'}]}});
  expect(model.pages[1].sections).toHaveLength(1);
  expect(model.pages[1].sections[0].children).toHaveLength(1);
  expect(model.pages[1].sections[0].children[0]).toMatchObject({type:'menu',title:'Menu by category',body:'',dataSource:'catalog'});
 });
 it('curates a jewelry collection on home and connects the commission inquiry',()=>{
  const model:any={pages:[
   {id:'home',slug:'',title:'Home',sections:[{id:'hero',type:'hero'},{id:'collection',type:'collection'}]},
   {id:'shop',slug:'shop',title:'Shop',sections:[{id:'all',type:'collection'}]},
   {id:'contact',slug:'contact',title:'Commission Inquiry',sections:[{id:'intro',type:'about'}]}
  ]};
  completeCommerceJourneys(model,{...merchant,brief:'Present jewelry pieces and collections with a commission inquiry.',capabilities:{commerce:true}});
  completeInquiryRoutes(model,'Present jewelry pieces and collections with a commission inquiry.');
  expect(model.pages[0].sections[0]).toMatchObject({targetPageId:'contact'});
  expect(model.pages[0].sections[1]).toMatchObject({preview:true,limit:4,targetPageId:'shop'});
  expect(model.pages[2].sections.some((s:any)=>s.type==='contact')).toBe(true);
 });
 it('renders a connected catalog once per page while retaining distinct editorial copy',()=>{
  const model:any={pages:[{sections:[
   {id:'a',type:'services',dataSource:'useCases',title:'Use cases'},
   {id:'b',type:'services',dataSource:'useCases',title:'Approval',body:'Review an approval.'},
   {id:'c',type:'services',dataSource:'catalog',title:'Services'},
  ]}]};
  dedupeCatalogSections(model);
  expect(model.pages[0].sections.map((s:any)=>s.type)).toEqual(['services','about','services']);
  expect(model.pages[0].sections[1].body).toBe('Review an approval.');
 });
 it('recovers misplaced authorized images and removes unresolved navigation safely',()=>{
  const raw=draft();
  Object.assign(raw.pages[0].sections[0],{assetId:'',assetIds:['hero','foreign'],targetPageSlug:'missing'});
  Object.assign(raw.pages[0].sections[1],{assetIds:['foreign','hero'],buttonText:'Missing',targetPageSlug:'missing'});
  const model=compileFlexibleDraft(raw,merchant);
  expect(model.pages[0].sections[0].image).toBe('/images/editorial/filigree-ring.jpg');
  expect(model.pages[0].sections[0]).not.toHaveProperty('targetPageId');
  expect(model.pages[0].sections[0]).not.toHaveProperty('buttonText');
  expect(JSON.stringify(model)).not.toContain('foreign');
 });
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
  const result=await runFlexibleWebsiteExperiment(merchant,async(stage,input)=>{
   if(stage==='draft')return raw;
   layoutDirection=input.artDirection;
   return {pages:[]}; // The safe fallback preserves the draft.
  });
  expect(layoutDirection).toEqual(artDirection);
  expect(result.layoutDecision).toBe('fallback');
 });
 it('keeps editorial image subjects visible unless an overlay was requested',()=>{
  const hero={heroLayout:'overlay',image:'/images/editorial/filigree-ring.jpg'};
  expect(protectEditorialHeroSubject({...hero},'A jewelry studio').heroLayout).toBe('image-first');
  expect(protectEditorialHeroSubject({...hero},'Use a text overlay').heroLayout).toBe('overlay');
  expect(protectEditorialHeroSubject({...hero,image:'/api/v1/uploads/media/owned'},'A studio').heroLayout).toBe('overlay');
 });
 it('connects plainly named plans and integrations to existing merchant pages',()=>{
  const model:any={pages:[
   {id:'home',slug:'',title:'Home',sections:[{id:'hero',type:'hero'}]},
   {id:'plans',slug:'plans',title:'Plans',sections:[{id:'intro',type:'about'}]},
   {id:'integrations',slug:'integrations',title:'Integrations',sections:[{id:'intro2',type:'about'}]},
  ]};
  completeIndustryJourneys(model,{...merchant,brief:'Show plans and integrations.',capabilities:{plans:true,integrations:true}});
  expect(model.pages.find((p:any)=>p.id==='plans').sections).toContainEqual(expect.objectContaining({type:'plans',dataSource:'catalog'}));
  expect(model.pages.find((p:any)=>p.id==='integrations').sections).toContainEqual(expect.objectContaining({type:'integrations',dataSource:'catalog'}));
  expect(model.pages.filter((p:any)=>p.sections.some((s:any)=>s.type==='plans'))).toHaveLength(1);
 });
 it('resolves a model collection on pricing and integration pages to merchant catalog sections',()=>{
  const raw=draft();
  raw.pages.push({title:'Plans',slug:'plans',description:'Plan options',sections:[section('collection','Plans')]},
    {title:'Integrations',slug:'integrations',description:'Connected tools',sections:[section('collection','Integrations')]});
  const result=compileFlexibleDraft(raw,{...merchant,capabilities:{plans:true,integrations:true}});
  expect(result.pages[2].sections[0]).toMatchObject({type:'plans',dataSource:'catalog'});
  expect(result.pages[3].sections[0]).toMatchObject({type:'integrations',dataSource:'catalog'});
  const unconnected=compileFlexibleDraft(raw,merchant);
  expect(unconnected.pages.flatMap((p:any)=>p.sections).some((s:any)=>['plans','integrations'].includes(s.type))).toBe(false);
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
 it('scopes each named catalog section independently without guessing ambiguous matches',()=>{
  const model:any={pages:[{id:'shop',sections:[{type:'collection',title:'All products'},
    {type:'collection',title:'Rings'},{type:'collection',title:'Necklaces'},
    {type:'collection',title:'Contour'},{type:'collection',title:'Shared'},
    {type:'collection',title:'Rings',categoryFilter:'Custom'}]}]};
  scopeNamedCatalogSections(model,[{category:'Rings',details:{collection:'Contour'}},
    {category:'Necklaces',details:{collection:'Shared'}},{category:'Shared'}]);
  const sections=model.pages[0].sections;
  expect(sections[0].categoryFilter).toBeUndefined();
  expect(sections[1]).toMatchObject({categoryFilter:'Rings',browse:false});
  expect(sections[2]).toMatchObject({categoryFilter:'Necklaces',browse:false});
  expect(sections[3]).toMatchObject({collectionFilter:'Contour',browse:false});
  expect(sections[4].categoryFilter).toBeUndefined();
  expect(sections[4].collectionFilter).toBeUndefined();
  expect(sections[5].categoryFilter).toBe('Custom');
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
 it('drops unauthorized assets and broken links while rejecting invalid palettes and page identities',()=>{
  const untrusted=draft();
  untrusted.pages[0].sections[0].assetId='foreign';
  untrusted.pages[0].sections[0].targetPageSlug='missing';
  const hero=compileFlexibleDraft(untrusted,merchant).pages[0].sections[0];
  expect(hero.image).not.toContain('foreign');
  expect(hero.targetPageId).toBeUndefined();
  expect(hero.buttonText).toBeUndefined();
  for(const change of [
   (d:any)=>d.palette.primaryColor='url(javascript:alert(1))',
   (d:any)=>d.pages[1].slug=''
  ]){const d=draft();change(d);expect(()=>compileFlexibleDraft(d,merchant)).toThrow();}
 });
 it('stops on invalid drafts before asking for a layout',async()=>{
  let calls=0;await expect(runFlexibleWebsiteExperiment(merchant,async()=>{calls++;return {}; })).rejects.toThrow();
  expect(calls).toBe(1);
 });
});

it('compiles section-specific story and catalog presentations using only authorized assets',()=>{
  const raw=draft();
  const gallerySection={...section('gallery','Material studies'),assetIds:['hero','detail','unknown'],storyLayout:'diptych',storyMobile:'wide',storySide:'end'};
  const catalogSection={...section('collection','Selected pieces'),catalogPresentation:'catalog-index'};
  raw.pages[0].sections.splice(1,0,gallerySection,catalogSection);
  const model=compileFlexibleDraft(raw,{...merchant,capabilities:{commerce:true},
    assets:[...merchant.assets,{id:'detail',url:'/images/editorial/ring-detail.jpg',alt:'Ring detail'}]});
  const gallery=model.pages[0].sections.find((s:any)=>s.type==='gallery');
  const catalog=model.pages[0].sections.find((s:any)=>s.type==='collection');
  expect(gallery.storySpec).toEqual({layout:'diptych',mobile:'wide',side:'end'});
  expect(gallery.media.map((m:any)=>m.id)).toEqual(['hero','detail']);
  expect(catalog.folioLayout).toBe('catalog-index');
});
