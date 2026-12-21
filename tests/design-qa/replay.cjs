// Replays the saved synthetic pilot copy through the new composition rules.
// This local-only fixture never calls a provider or changes the historical files.
const fs = require('node:fs');
const {selectComposition,COMPOSITION_VARIANTS} = require('../../backend/dist/builder-composition.js');
const {selectEditorialImage} = require('../../backend/dist/builder-editorial.js');
const sites = require('../ai-website-quality/pilot-editorial.json');
const usage = require('../../docs/qa/commercial-pilot-20261220/usage.json');
const ids = ['fashion-1','fashion-2','jewelry-3','jewelry-4','beauty-5','beauty-6','restaurant-7','restaurant-8','technology-15','technology-16'];
const output = sites.filter(site=>ids.includes(site.id)).map(site=>{
  const index = Number(site.id.split('-').at(-1))-1;
  const brief = usage.rows[index].description;
  const industry = usage.rows[index].industry;
  const composition = selectComposition(industry,brief,'feature');
  for (const page of site.model.pages) for (const section of page.sections) {
    if (section.type === 'hero') Object.assign(section,selectEditorialImage(industry,brief),{
      composition,variant:COMPOSITION_VARIANTS[composition]
    });
    if (section.type === 'about') Object.assign(section,selectEditorialImage(industry,brief,true),{composition});
  }
  site.model.sections = site.model.pages[0].sections;
  return {...site,brief};
});
fs.writeFileSync(__dirname+'/replay.generated.json',JSON.stringify(output));
