process.env.TS_NODE_PROJECT=require('node:path').resolve(__dirname,'../../backend/tsconfig.json');
require('../../backend/node_modules/ts-node/register');
const {buildAiWebsite}=require('../../backend/src/ai-website-builder');
const fs=require('node:fs');
const plan={
 industry:'professional',features:{booking:true,commerce:false,menu:false,portfolio:false},
 palette:{primaryColor:'#334b55',backgroundColor:'#f1f3ef',textColor:'#202b30',headingFont:'Georgia',bodyFont:'Arial'},
 design:{heroVariant:'split',sectionVariant:'offset',density:'compact',artDirection:'illustration'},
 pages:{
  home:{heading:'Accounting advice for small businesses',intro:'Discuss bookkeeping and financial reporting for your business.'},
  about:{heading:'A practical advisory approach',intro:'Start with the questions behind your reporting needs.'},
  offering:{heading:'Accounting services',intro:'Explore bookkeeping and reporting support.',highlights:[{name:'Bookkeeping',description:'Discuss recording business transactions.'},{name:'Reporting',description:'Ask about financial reporting requirements.'}]},
  contact:{heading:'Discuss your accounting needs',intro:'Share the questions you would like to cover.'},
  booking:{heading:'Request a consultation',intro:'Ask about a suitable time to discuss your needs.'}
 }
};
const {model}=buildAiWebsite(plan,'Northline Advisory','An accounting advisory practice offering consultations.');
fs.writeFileSync(__dirname+'/professional-fixture.json',JSON.stringify({id:'professional',model}));
