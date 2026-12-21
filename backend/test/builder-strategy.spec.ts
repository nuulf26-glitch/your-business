import { designProfile, selectHeroLayout, parseMerchantContent, applyMerchantAssets } from '../src/builder-strategy';
import { buildAiWebsite } from '../src/ai-website-builder';

const id='12345678-1234-4234-8234-123456789abc';
const second='12345678-1234-4234-8234-123456789abd';
const plan={industry:'jewelry',features:{},pages:{
  home:{heading:'Pearl restoration',intro:'Ask about assessment.'},
  about:{heading:'Our approach',intro:'Assessment first.'},
  offering:{heading:'Restoration services',intro:'Discuss restringing.'},
  contact:{heading:'Contact the studio',intro:'Send your questions.'}
},journey:{heading:'Start an inquiry',intro:'Prepare your request.',steps:[
  {name:'Describe the strand',description:'Tell us what needs attention.'},
  {name:'Request an assessment',description:'Ask about the next step.'}
]}};

describe('brief-specific design and merchant content',()=>{
  it.each([
    ['objects','Sculptural jewelry','image-first'],
    ['scene','Breakfast café','image-first'],
    ['process','Pearl restoration','masthead'],
    ['interface','Inventory dashboard','split'],
    ['objects','Wide hero for a jewelry studio','masthead'],
    ['interface','Text overlay on the photo','overlay']
  ] as const)('selects an editable arrangement for %s / %s', (profile,brief,expected)=>
    expect(selectHeroLayout(profile,brief)).toBe(expected));
  it('persists the generated arrangement on the editable hero',()=>{
    const model=buildAiWebsite(plan,'Studio','Pearl restoration').model;
    expect(model.pages[0].sections[0].heroLayout).toBe('masthead');
  });
  it.each(['commerce','menu'] as const)('adds an editable merchant %s preview to the homepage', feature=>{
    const model=buildAiWebsite({...plan,features:{[feature]:true}},'Studio','Pearl restoration').model;
    const preview=model.pages[0].sections.find((s:any)=>s.preview);
    expect(preview).toMatchObject({type:feature==='commerce'?'collection':'menu',limit:3,targetPageId:'offering'});
    expect(preview.items).toBeUndefined();
    expect(model.pages.some((p:any)=>p.id==='offering')).toBe(true);
  });
  it.each([
    ['jewelry','Pearl restoration','process'],
    ['jewelry','Sculptural silver jewelry collection','objects'],
    ['restaurant','Regional breakfast cafe','scene'],
    ['technology','Inventory software dashboard','interface'],
    ['beauty','Skincare consultations','editorial'],
    ['restaurant','Restaurant booking consultation','scene'],
    ['creative','Landscape photography portfolio','editorial']
  ])('selects %s / %s', (industry,brief,expected)=>expect(designProfile(industry,brief)).toBe(expected));
  it('builds a separate editable journey from supplied plan steps',()=>{
    const model=buildAiWebsite(plan,'Pearl Studio','Pearl restoration').model;
    expect(model.designProfile).toBe('process');
    const page=model.pages.find((p:any)=>p.id==='journey');
    expect(page.sections.filter((s:any)=>s.variant==='offset').map((s:any)=>s.title)).toEqual(['Describe the strand','Request an assessment']);
    expect(page.sections.find((s:any)=>s.type==='button').targetPageId).toBe('contact');
  });
  it('keeps home invitations separate from detailed destination copy',()=>{
    const updated={...plan,pages:{...plan.pages,home:{...plan.pages.home,previews:{
      about:{heading:'Meet the studio',intro:'See our approach.'},
      offering:{heading:'Explore restoration',intro:'Review the available services.'},
      contact:{heading:'Ask about a strand',intro:'Tell us what needs attention.'}
    }}}};
    const model=buildAiWebsite(updated,'Studio','Pearl restoration').model;
    expect(model.pages[0].sections.find((s:any)=>s.type==='about').title).toBe('Meet the studio');
    expect(model.pages.find((p:any)=>p.id==='about').sections[0].title).toBe('Our approach');
    expect(model.pages.find((p:any)=>p.id==='about').seoTitle).toContain('Our approach');
  });
  it('does not add duplicate navigation labels for extra pages',()=>{
    const model=buildAiWebsite({...plan,extraPages:[{title:'Contact',heading:'Contact again',intro:'Send a message.'}]},'Studio','Pearl restoration').model;
    expect(model.pages.filter((p:any)=>p.title==='Contact')).toHaveLength(1);
  });
  it('deduplicates Arabic navigation labels with diacritics and spacing',()=>{
    const model=buildAiWebsite({...plan,pages:{...plan.pages,home:{heading:'ترميم اللؤلؤ',intro:'استفسر عن الترميم'}},
      extraPages:[{title:'اتّصل  بنا',heading:'تواصل',intro:'أرسل استفسارك'}]},'Studio','ترميم اللؤلؤ').model;
    expect(model.pages.filter((p:any)=>p.title.includes('اتصل'))).toHaveLength(1);
    expect(model.pages.some((p:any)=>p.id.startsWith('extra-'))).toBe(false);
  });
  it('omits unsupported or incomplete journeys',()=>{
    const model=buildAiWebsite({...plan,journey:{steps:[{name:'Only one',description:'One'}]}},'Studio','Jewelry').model;
    expect(model.pages.some((p:any)=>p.id==='journey')).toBe(false);
  });
  it('rejects malformed, duplicate and ambiguous assets',()=>{
    const a={id,role:'hero',alt:'Pearls'};
    expect(()=>parseMerchantContent({assets:[a,a]})).toThrow();
    expect(()=>parseMerchantContent({assets:[a,{...a,id:second}]})).toThrow();
    expect(()=>parseMerchantContent({assets:[{...a,id:'https://example.org'}]})).toThrow();
    expect(()=>parseMerchantContent({assets:[{...a,alt:''}]})).toThrow();
    expect(()=>parseMerchantContent({facts:'x'.repeat(1601)})).toThrow();
  });
  it('places supplied assets in editable sections without inventing products',()=>{
    const model=buildAiWebsite(plan,'Studio','Pearl restoration').model;
    const assets=parseMerchantContent({facts:'Pearl studio',assets:[
      {id,role:'hero',alt:'Pearl strands'},
      {id:second,role:'portfolio',alt:'Restoration sample'}
    ]}).assets;
    const result=applyMerchantAssets(model,assets);
    expect(result.pages[0].sections[0].image).toBe('/api/v1/uploads/media/'+id);
    expect(result.pages.find((p:any)=>p.id==='about').sections[1].media[0].url).toBe('/api/v1/uploads/media/'+second);
    expect(result.pages.some((p:any)=>p.sections.some((s:any)=>s.type==='product'))).toBe(false);
  });
});

it('removes planning commentary from visitor copy while retaining useful steps',()=>{
  const updated={...plan,journey:{...plan.journey,
    intro:'The website should guide visitors through the process.',
    steps:[...plan.journey.steps,{name:'More',description:'The brief only supports an overview.'}]
  },pages:{...plan.pages,faq:{heading:'Questions',items:[
    {question:'What should I send?',answer:'Describe the strand.'},
    {question:'What is available?',answer:'The brief only supports a work overview.'}
  ]}}};
  const model=buildAiWebsite(updated,'Studio','Pearl restoration').model;
  const journey=model.pages.find((p:any)=>p.id==='journey');
  expect(journey.sections[0].body).toBe('');
  expect(journey.sections.filter((s:any)=>s.variant==='offset')).toHaveLength(2);
  expect(model.pages.find((p:any)=>p.id==='faq').sections[0].items).toHaveLength(1);
});
