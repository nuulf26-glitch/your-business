const fs=require('node:fs'),path=require('node:path');
const root=path.resolve('docs/qa/visual-redesign/models');
const {validateWebsite}=require('../../backend/dist/website-policy');
const walk=ss=>ss.flatMap(s=>[s,...(Array.isArray(s.children)?walk(s.children):[])]);
for(const id of ['jewelry','fashion','restaurant','technology']){
 const version=['jewelry','fashion'].includes(id)?'curated':'cycle3-corrected';
 const file=path.join(root,'live-'+id+'-'+version+'.json'),m=JSON.parse(fs.readFileSync(file));
 const sections=walk(m.pages.flatMap(p=>p.sections));
 const get=id=>{const s=sections.find(s=>s.id===id);if(!s)throw Error('Missing '+id);return s;};
 if(id==='technology'){
  const hero=get('section-0-0');hero.image='/images/editorial/reporting-workspace.svg';
  hero.alt='Conceptual reporting workspace showing request, review and share stages';delete hero.caption;delete hero.media;delete hero.images;
  hero.body='Define a report request, discuss the findings with your product team, and share updates from the same workspace.';
  get('section-0-1').title='From request to shared report';
  const home=m.pages[0].sections;
  const groups=home.filter(s=>s.type==='group');
  if(groups.length===2){
   const heading=get('section-0-1'),steps=['section-0-2','section-0-3','section-0-4'].map(get);
   const action=get('section-0-5');
   const row={...groups[0],layoutSpec:{...groups[0].layoutSpec,tracks:{laptop:[1,1,1],ipad:[1,1,1],phone:[1]}},children:steps};
   m.pages[0].sections=[home[0],heading,row,action,home.at(-1)];
  }
  for(const p of m.pages.slice(1))for(const s of walk(p.sections))if(s.type==='hero'){delete s.image;delete s.media;delete s.images;}
 }
 if(id==='jewelry'){
  const hero=get('section-0-0'),study=get('section-1-1');
  study.type='about';study.label='about';study.title='Geometry';study.image=hero.image;study.alt=hero.alt;
  study.body='Consider the balance of the curved silver forms, their open space and their contrasting edges.';
  get('section-1-2').body='Asymmetry and repetition change the rhythm of a pair. Look at the space between each curve and the edge of the form.';
  hero.targetPageId='page-2';hero.buttonText='Commission inquiries';
 }
 if(id==='fashion'){
  const contact={id:'page-contact',title:'Contact',slug:'contact',sections:[
   {id:'contact-hero',type:'hero',title:'Discuss an alteration',body:'Tell the atelier about the sleeve or closure you would like to discuss.',targetPageId:'page-0',buttonText:'Return to Mendline'},
   {id:'contact-form',type:'contact',title:'Send an inquiry',body:'Describe the garment and the adjustment you have in mind.'},
   {id:'contact-footer',type:'footer',title:'Mendline',body:'Sleeve and closure alterations.'}
  ]};
  m.pages.push(contact);
  m.pages[0].sections.splice(m.pages[0].sections.length-1,0,{id:'home-contact',type:'button',title:'Contact the atelier',buttonText:'Contact the atelier',targetPageId:contact.id});
 }
 if(id==='restaurant'){
  get('section-0-1').title='زيارة هادئة تتجدّد';
  get('section-0-2').body='تتبدل خيارات الفطور النباتي. لمعرفة القائمة المتاحة وقت زيارتك، اسألنا قبل الحضور.';
  get('section-1-1').title='قائمة تتغيّر';
  get('section-1-2').body='تتغيّر خيارات الفطور النباتي، لذلك لا نعرض قائمة ثابتة.';
  get('section-1-3').title='كيف تعرف الخيارات الحالية؟';
  get('section-1-4').body='أرسل استفسارك عن القائمة الحالية قبل الزيارة لمعرفة الخيارات المتاحة.';
  get('section-1-5').buttonText='استفسر عن القائمة';
 }
 m.sections=m.pages[0].sections;validateWebsite(m,true);
 fs.writeFileSync(file,JSON.stringify(m,null,2));
}
