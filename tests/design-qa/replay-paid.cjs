// Non-billable replay of saved pilot models through current art direction.
// This does not call the provider or regenerate copy.
const fs=require('node:fs');
const {selectEditorialImage}=require('../../backend/dist/builder-editorial');
const {selectComposition,COMPOSITION_VARIANTS}=require('../../backend/dist/builder-composition');
const {designProfile}=require('../../backend/dist/builder-strategy');
const sites=require('./paid-pilot-fixtures.json');
for(const site of sites) {
  for(const model of [site.model,site.edited]) {
    model.designProfile=designProfile(site.industry,site.brief);
    const hero=model.pages[0].sections.find(s=>s.type==='hero');
    const composition=selectComposition(site.industry,site.brief,hero.composition);
    const oldImage=hero.image;
    Object.assign(hero,selectEditorialImage(site.industry,site.brief,false,model.language==='ar'),
      {composition,variant:COMPOSITION_VARIANTS[composition]});
    if(model.language==='en') {
      if(site.industry==='jewelry' && /restor|restring/i.test(site.brief)) hero.buttonText='Explore restoration services';
      else if(site.industry==='jewelry' && /commission|bespoke/i.test(site.brief)) hero.buttonText='Explore commissions';
      else if(site.industry==='fashion' && /repair|alteration/i.test(site.brief)) hero.buttonText='Explore repair services';
      else if(site.industry==='technology' && /reporting|dashboard/i.test(site.brief)) hero.buttonText='Explore reporting';
    }
    for(const section of model.pages[0].sections) if(section.type==='about' && oldImage!==hero.image) { section.composition=composition; delete section.image; delete section.alt; }
    model.sections=model.pages[0].sections;
  }
}
fs.writeFileSync(__dirname+'/paid-after.generated.json',JSON.stringify(sites));
