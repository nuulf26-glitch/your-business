import { reviewGeneratedWebsite } from '../src/builder-quality';
import { applyAiWebsiteOperations } from '../src/ai-website';
import { buildAiWebsite } from '../src/ai-website-builder';

const model=():any=>({brandName:'Test',pages:[
 {id:'home',title:'Home',slug:'',sections:[{id:'hero',type:'hero',title:'Silver earrings',body:'Explore geometric silver earrings.',image:'/images/editorial/silver-bracelet.jpg',targetPageId:'contact'}]},
 {id:'contact',title:'Contact',slug:'contact',sections:[{id:'contact-form',type:'contact',title:'Contact',body:'The website should guide visitors through the process.'}]}
]});

describe('pre-preview design review',()=>{
 it('corrects subject mismatch and planning commentary without claiming visual certification',()=>{
  const site=model();
  const result=reviewGeneratedWebsite(site,{brief:'Geometric silver earrings',industry:'jewelry'});
  expect(site.pages[0].sections[0].image).toBe('/images/editorial/silver-earrings.svg');
  expect(site.pages[1].sections[0].body).toBe('');
  expect(result.checks.filter(c=>c.status==='corrected')).toHaveLength(2);
  expect(result.limitations).toContain('do not certify');
 });
 it('blocks broken navigation and missing explicitly requested functionality',()=>{
  const site=model();site.pages[0].sections[0].targetPageId='missing';
  expect(()=>reviewGeneratedWebsite(site,{brief:'An online store',industry:'jewelry'})).toThrow(/missing page/);
  expect(()=>reviewGeneratedWebsite(model(),{brief:'An online store',industry:'jewelry'})).toThrow(/commerce/);
 });
 it('does not require explicitly excluded features',()=>{
  expect(()=>reviewGeneratedWebsite(model(),{brief:'No online store',industry:'jewelry'})).not.toThrow();
 });
});

describe('targeted conversational edits',()=>{
 const site=()=>({...model(),sections:model().pages[0].sections});
 it('resolves an omitted page only for a uniquely identified section',()=>{
  const original=site();
  const edit={operations:[{type:'update_section',sectionId:'contact-form',fields:{title:'Ask the studio'}}]};
  expect(applyAiWebsiteOperations(original,edit,'Change the contact heading').model.pages[1].sections[0].title).toBe('Ask the studio');
  original.pages[0].sections.push({...original.pages[1].sections[0]});
  expect(()=>applyAiWebsiteOperations(original,{operations:[{type:'update_section',sectionId:'contact-form',fields:{title:'Ask the studio'}}]},'Change the contact heading')).toThrow();
 });
 it('rejects a wrong page and preserves the original',()=>{
  const original=site();
  expect(()=>applyAiWebsiteOperations(original,{operations:[{type:'update_section',pageId:'home',sectionId:'hero',fields:{title:'New'}}]},'Change the heading on Contact page')).toThrow(/different page/);
  expect(original.pages[0].sections[0].title).toBe('Silver earrings');
 });
 it('rejects global styling for a page-specific request and reports no-ops',()=>{
  expect(()=>applyAiWebsiteOperations(site(),{operations:[{type:'site_style',fields:{primaryColor:'#123456'}}]},'Change colors on Contact page')).toThrow(/names a page/);
  expect(()=>applyAiWebsiteOperations(site(),{operations:[{type:'update_section',pageId:'home',sectionId:'hero',fields:{title:'Silver earrings'}}]},'Change the hero')).toThrow(/no changes|no changes|made no changes/);
 });
 it('applies an edit to the named page only',()=>{
  const result=applyAiWebsiteOperations(site(),{operations:[{type:'update_section',pageId:'contact',sectionId:'contact-form',fields:{title:'Ask the studio'}}]},'Change the heading on Contact page');
  expect(result.model.pages[1].sections[0].title).toBe('Ask the studio');
  expect(result.model.pages[0].sections[0].title).toBe('Silver earrings');
 });
});
it('restricts conversational catalog controls to collections',()=>{
 const site:any=model();site.pages[0].sections.push({id:'catalog',type:'collection',title:'Shop'});
 const result=applyAiWebsiteOperations(site,{operations:[{type:'update_section',pageId:'home',sectionId:'catalog',fields:{catalogView:'new',categoryFilter:'Dresses'}}]},'Show new dresses');
 expect(result.model.pages[0].sections[1]).toMatchObject({catalogView:'new',categoryFilter:'Dresses'});
 expect(()=>applyAiWebsiteOperations(site,{operations:[{type:'update_section',pageId:'home',sectionId:'hero',fields:{catalogView:'new'}}]},'Change hero')).toThrow();
});

it('uses different editable journey structures for process and interface briefs',()=>{
 const plan:any={industry:'jewelry',features:{},pages:{home:{heading:'Stone care',intro:'Discuss stone care.'},
  about:{heading:'Our approach',intro:'Discuss the stone.'},offering:{heading:'Restoration',intro:'Ask about restoration.'},
  contact:{heading:'Contact',intro:'Send your questions.'}},
  journey:{heading:'Inquiry steps',intro:'Prepare your inquiry.',steps:[{name:'Describe',description:'Describe the stone.'},{name:'Ask',description:'Ask about options.'}]}};
 const process=buildAiWebsite(plan,'Studio','Jewelry restoration').model;
 const interfaceSite=buildAiWebsite({...plan,industry:'technology'},'Studio','Software workflow').model;
 expect(process.pages.find((p:any)=>p.id==='journey').sections.map((s:any)=>s.type)).toEqual(['heading','text','about','about','button','footer']);
 expect(interfaceSite.pages.find((p:any)=>p.id==='journey').sections[0]).toMatchObject({type:'services',variant:'columns'});
});

it('rejects an edit to a different named section on the same page',()=>{
 const site:any=model();
 site.pages[0].sections.push({id:'about',type:'about',title:'Our approach',body:'About the studio.'});
 expect(()=>applyAiWebsiteOperations(site,{operations:[{type:'update_section',pageId:'home',sectionId:'hero',fields:{title:'Changed'}}]},'Update the section "Our approach"')).toThrow(/different section/);
});
it('blocks unsupported numeric claims and accepts supplied prices',()=>{
 const site:any=model();site.pages[0].sections[0].body='Starting at $120';
 expect(()=>reviewGeneratedWebsite(site,{brief:'Silver earrings',industry:'jewelry'})).toThrow(/numeric business claim/);
 expect(()=>reviewGeneratedWebsite(site,{brief:'Silver earrings starting at $120',industry:'jewelry'})).not.toThrow();
});

it('places the menu before the story and separates pickup guidance from the live menu',()=>{
 const plan:any={industry:'restaurant',features:{menu:true},pages:{
  home:{heading:'Lunch',intro:'Browse lunch.'},about:{heading:'Our kitchen',intro:'Meet the kitchen.'},
  offering:{heading:'Lunch to go',intro:'Browse the current takeaway menu.'},contact:{heading:'Contact',intro:'Ask a question.'}
 }};
 const pickup=buildAiWebsite(plan,'Kitchen','Takeaway restaurant').model;
 const dining=buildAiWebsite(plan,'Kitchen','Sit-down restaurant').model;
 expect(pickup.pages[0].sections[1]).toMatchObject({type:'menu',preview:true,dataSource:'catalog',targetPageId:'offering'});
 expect(pickup.pages.find((p:any)=>p.id==='offering').sections.map((s:any)=>s.type)).toEqual(['heading','text','menu','cta','footer']);
 expect(dining.pages.find((p:any)=>p.id==='offering').sections[0].type).toBe('menu');
});
