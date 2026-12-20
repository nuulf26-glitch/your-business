const fs = require('node:fs');
const {buildAiWebsite} = require('../../backend/dist/ai-website-builder.js');
const briefs = require('./briefs.cjs');
const sites = briefs.map(([id,industry,brief,heading,intro]) => {
  const features = {commerce:/boutique|shop/.test(brief), booking:/appointment|reservations|consultation/.test(brief), menu:industry==='restaurant', portfolio:false};
  const pages = {
    home:{heading,intro}, about:{heading:'The approach to '+heading.toLowerCase(),intro},
    offering:{heading:heading, intro, highlights:[]},
    contact:{heading:'Ask about '+heading.toLowerCase(),intro:'Use the form to share your questions.'},
    booking:{heading:'Request an appointment',intro:'Ask about availability.'},
    menu:{heading:'Explore the menu',intro:'Menu details can be added by the merchant.'}
  };
  const arabic = id === 'jewelry-arabic';
  if (arabic) Object.assign(pages,{
    about:{heading:'عن الاستوديو',intro:'تعرف على تصميم المجوهرات حسب الطلب.'},
    offering:{heading:'تصميم المجوهرات',intro,highlights:[]},
    contact:{heading:'تواصل معنا',intro:'أرسل استفسارك عبر النموذج.'}
  });
  const {model} = buildAiWebsite({industry,features,pages,design:{composition:'feature'}},
    arabic ? 'استوديو تجريبي' : 'Synthetic '+industry+' studio',brief);
  return {id,brief,model};
});
fs.writeFileSync(__dirname+'/pairs.generated.json',JSON.stringify(sites));
