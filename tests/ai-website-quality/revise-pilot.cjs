// Replay the saved pilot through the current artwork selection without calling a provider.
const fs=require('node:fs');
const {selectBuilderArtwork}=require('../../backend/dist/ai-website-builder.js');
const sites=require('./pilot-fixtures.json');
for(const site of sites){
  const model=site.model;
  if(!['jewelry','fashion','restaurant','beauty','technology'].includes(model.visualTheme)) continue;
  const art=selectBuilderArtwork(model.visualTheme,model.tagline+' '+model.description);
  if(!art) continue;
  for(const sections of [model.sections,...model.pages.map(p=>p.sections)]){
    const hero=sections?.find(s=>s.type==='hero');
    if(hero) Object.assign(hero,art);
  }
  const about=model.pages.find(page=>page.id==='about')?.sections.find(section=>section.type==='about');
  if(about && /gold-craft|gemstone|wardrobe|italian-table|cafe-table|bridal-beauty|skin-ritual|cloud-system|workflow-system/.test(art.image)) {
    about.image='/images/cyb-builder-'+model.visualTheme+'-line.svg';
    about.alt='Decorative illustration';
  }
}
fs.writeFileSync('tests/ai-website-quality/pilot-revised.json',JSON.stringify(sites,null,2)+'\n');
