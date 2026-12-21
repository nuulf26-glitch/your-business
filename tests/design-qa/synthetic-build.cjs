const fs=require('node:fs'),assert=require('node:assert/strict');
const {buildAiWebsite,navigationKey}=require('../../backend/dist/ai-website-builder');
const briefs=require('./synthetic-briefs.cjs');
const palettes=[['#76552d','#faf4e7','Georgia'],['#453e63','#f4eff7','Georgia'],
 ['#383735','#f5f1eb','Arial'],['#643e4c','#f8f1ed','Georgia'],
 ['#814528','#fff3df','Georgia'],['#426044','#f5f1e5','Georgia'],
 ['#365b68','#eff6f5','Arial'],['#6b4663','#f7f0f5','Georgia'],
 ['#215e72','#eef5f7','Trebuchet MS'],['#46368b','#f3f0ff','Arial'],
 ['#76552d','#faf4e7','Georgia'],['#814528','#fff3df','Georgia']];
const rows=briefs.map(([name,industry,brief,heading,intro,journeyHeading,journeyIntro,s1,s2,commerce,booking,menu,portfolio],index)=>{
  const ar=/[\u0600-\u06ff]/.test(heading);
  const [about,offer,contact]=ar?['عن النشاط','ما نقدمه','التواصل']:['About the business','What to explore','Contact the business'];
  const copy={heading:about,intro:ar?'تعرف على النهج الموضح في وصف النشاط.':'Read the approach described in the business brief.'};
  const offering={heading:offer,intro,highlights:[{name:s1[0],description:s1[1]},{name:s2[0],description:s2[1]}]};
  const [primaryColor,backgroundColor,headingFont]=palettes[index];
  const plan={industry,features:{commerce,booking,menu,portfolio},palette:{primaryColor,backgroundColor,textColor:'#222222',headingFont,bodyFont:'Arial'},
    design:{composition:'feature',heroVariant:'split',sectionVariant:'standard',density:'comfortable',artDirection:'illustration'},
    pages:{home:{heading,intro,blocks:['about','offering','contact'],previews:{about:copy,offering:{heading:offer,intro},contact:{heading:contact,intro:ar?'اطرح أسئلتك.':'Prepare your questions.'}}},
      about:copy,offering,contact:{heading:contact,intro:ar?'أرسل استفسارك.':'Send your questions about the services.'},
      booking:{heading:ar?'الحجز':'Booking',intro},menu:{heading:ar?'القائمة':'Menu',intro},portfolio:{heading:ar?'أعمالنا':'Work',intro},faq:{heading:'',items:[]}},
    journey:{heading:journeyHeading,intro:journeyIntro,steps:[s1,s2].map(([name,description])=>({name,description}))},
    extraPages:ar?[{title:menu?'القائمة':'اتّصل  بنا',heading:'تواصل',intro:'معلومات'}]:[]};
  const {model}=buildAiWebsite(plan,name,brief);
  const keys=model.pages.map(p=>navigationKey(p.title));
  assert.equal(new Set(keys).size,keys.length,name+' duplicate navigation');
  const journey=model.pages.find(p=>p.id==='journey').sections;
  assert.ok(journey.some(s=>s.items?.length>=2) || journey.filter(s=>s.variant==='offset').length>=2);
  assert.ok(model.pages.every(p=>p.seoTitle&&p.sections.length));
  const ids=new Set(model.pages.map(p=>p.id));
  for(const p of model.pages) for(const s of p.sections) if(s.targetPageId) assert.ok(ids.has(s.targetPageId),name+' broken target');
  if(ar) assert.equal(model.language,'ar');
  return {index,name,industry,brief,model};
});
for(const industry of ['jewelry','fashion','restaurant','beauty','technology']) {
  const group=rows.filter(r=>r.industry===industry);
  assert.ok(new Set(group.map(r=>r.model.pages[0].sections[0].composition)).size>=2,industry+' compositions');
}
fs.writeFileSync(__dirname+'/synthetic.generated.json',JSON.stringify(rows));
console.log('Validated '+rows.length+' synthetic compiled sites; no provider calls.');
