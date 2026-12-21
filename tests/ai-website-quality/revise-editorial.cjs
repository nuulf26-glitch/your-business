// Replay saved results without invoking an AI provider.
const fs = require('node:fs');
const { selectEditorialImage } = require('../../backend/dist/builder-editorial.js');
const sites = require('./pilot-revised.json');
for (const site of sites) {
  const model = site.model;
  const brief = model.tagline + ' ' + model.description;
  const art = selectEditorialImage(model.visualTheme, brief);
  if (!art) continue;
  const alternate = selectEditorialImage(model.visualTheme, brief, true);
  model.designSystem = 'editorial-v1';
  for (const page of model.pages) {
    for (const section of page.sections) {
      if (section.type === 'hero') Object.assign(section, art);
      if (section.type === 'about') Object.assign(section, alternate);
    }
  }
  model.sections = model.pages[0].sections;
}
fs.writeFileSync('tests/ai-website-quality/pilot-editorial.json', JSON.stringify(sites, null, 2) + '\n');
