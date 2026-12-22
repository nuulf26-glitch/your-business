// Reproducible, non-billable editorial corrections for the four saved concepts.
// These are review artifacts, not special cases in the website generator.
const fs=require('node:fs/promises');
const path=require('node:path');
const {refineGeneratedTypography,completeInquiryRoutes}=require('../../backend/dist/flexible-website-generator');
const {validateWebsite}=require('../../backend/dist/website-policy');
const root=path.resolve('artifacts/visual-builder');
const read=async f=>JSON.parse(await fs.readFile(path.join(root,f+'.json'),'utf8'));
const walk=sections=>sections.flatMap(s=>[s,...(Array.isArray(s.children)?walk(s.children):[])]);
async function main(){
 const sources={
  jewelry:{version:'iteration-corrected',brief:'Invite commission inquiries.'},
  fashion:{version:'iteration-corrected',brief:'Explain the assessment and repair conversation.'},
  restaurant:{version:'final',brief:'مقهى يقدم وجبات فطور نباتية متغيرة. اشرح تجربة الزيارة والاستفسار عن القائمة.'},
  technology:{version:'final',brief:'Explain how a team requests, reviews and shares reports.'}
 };
 for(const [id,config] of Object.entries(sources)){
  const site='live-'+id,m=await read(site+'-'+config.version);
  refineGeneratedTypography(m);
  completeInquiryRoutes(m,config.brief);
  const sections=walk(m.pages.flatMap(p=>p.sections));
  const get=id=>{const s=sections.find(x=>x.id===id);if(!s)throw Error('Missing section '+id);return s;};
  if(id==='jewelry'){
   const index=get('section-0-2');
   index.title='';index.body='Explore how silhouette, proportion and surface shape the silver studies.';
  }
  if(id==='fashion'){
   get('section-0-2').title='Inspect the garment';
   get('section-0-3').title='Discuss the adjustment';
   get('section-0-4').title='Confirm the direction';
  }
  if(id==='restaurant'){
   const asset=await read('cycle2-restaurant-asset');
   const hero=get('section-0-0');hero.image=asset.url;hero.alt='صورة توضيحية لمائدة فطور نباتي في ضوء الصباح';
   delete hero.media;delete hero.images;
   hero.title='صباح الفطور النباتي';
   hero.body='اجلس إلى مائدة هادئة واكتشف فطوراً نباتياً تتغير خياراته. اسألنا عن القائمة الحالية قبل زيارتك.';
   get('section-0-1').body='في المقهى، تبدأ الزيارة بجلسة دافئة وفطور نباتي تتبدل خياراته. للاستفسار عن المتاح اليوم، انتقل إلى صفحة الاستفسار.';
   get('section-1-1').body='تتغير خيارات الفطور النباتي، لذا يمكنك الاستفسار عن القائمة الحالية قبل الزيارة.';
   get('section-2-0').body='اسأل عن القائمة الحالية أو عن تجربة الزيارة قبل الحضور.';
   get('section-2-1').body='أرسل سؤالك عن خيارات الفطور النباتي أو عن الزيارة.';
  }
  if(id==='technology'){
   const hero=get('section-0-0');hero.image='/images/editorial/reporting-flow.svg';
   hero.alt='Concept illustration of a reporting workspace with a review panel';
   delete hero.media;delete hero.images;
   hero.body='Request a report, review the findings with your product team, and share updates from one workspace.';
   get('section-0-2').body='Move from a report request to a shared review and team updates.';
   for(const page of m.pages.slice(1))for(const s of walk(page.sections)){
    // Repeated conceptual art is useful on the overview only.
    if(s.type==='hero'){delete s.image;delete s.media;delete s.images;delete s.alt;}
   }
  }
  m.sections=m.pages[0].sections;validateWebsite(m,true);
  await fs.writeFile(path.join(root,site+'-curated.json'),JSON.stringify(m,null,2));
  console.log('Prepared',site);
 }
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
