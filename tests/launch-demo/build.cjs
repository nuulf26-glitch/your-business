// Authored fictional briefs for offline launch review. No provider calls.
const fs = require('node:fs');
const { buildAiWebsite } = require('../../backend/dist/ai-website-builder');
const cases = [
  {
    name: 'Vale Gold Studio', industry: 'jewelry',
    brief: 'Bespoke gold jewelry commissions. Visitors bring sketches and discuss the shape, finish and setting with the studio.',
    heading: 'Gold, shaped around your idea',
    intro: 'Start with a sketch, a shape or a stone. Discuss how it could become a personal piece.',
    about: ['A piece begins with a conversation', 'The studio starts by listening to the idea behind the piece. Bring a sketch or describe the shapes and finishes you have in mind.'],
    offer: ['Bespoke commissions', 'Explore the details to consider when discussing a custom piece.'],
    highlights: [['Shape and proportion','Describe the silhouette and how you would like the piece to sit.'],['Finish and setting','Share the surface and setting preferences you want to discuss.']],
    journey: ['From idea to inquiry', 'Prepare the details for your first conversation.', [['Gather references','Collect sketches or images that explain your idea.'],['Describe the piece','Note the shape, finish and setting you would like to discuss.']]],
    contact: ['Discuss your commission','Tell us about your idea and the details you want to explore.']
  },
  {
    name: 'Fieldline Atelier', industry: 'fashion',
    brief: 'Fashion atelier for garment alterations and repair. Explain fitting, sleeve adjustments and mending inquiries.',
    heading: 'A second life for your wardrobe',
    intro: 'Explore garment alterations and repairs, from a sleeve adjustment to a carefully described mend.',
    about: ['Clothes in a new light', 'Fieldline focuses on alterations and repair. Start with the garment and what you would like to change.'],
    offer: ['Alterations and repair', 'Choose the kind of adjustment you want to discuss.'],
    highlights: [['Sleeve adjustments','Describe the sleeve length and the fit you are looking for.'],['Mending','Point out the area that needs attention and the type of fabric.']],
    journey: ['Prepare for a fitting inquiry','A few details can make the conversation more useful.',[['Describe the garment','Note the fabric and the area you want to change.'],['Explain the fit','Share how the garment currently sits and what you prefer.']]],
    contact: ['Ask about an alteration','Describe your garment and the adjustment or repair you have in mind.']
  },
  {
    name: 'Morning Terrace', industry: 'restaurant',
    brief: 'Regional breakfast café. Present the breakfast menu and let visitors ask about ingredients.',
    heading: 'A slower kind of morning',
    intro: 'Explore regional breakfast dishes and ask the café about ingredients before your visit.',
    about: ['Breakfast at the terrace', 'Morning Terrace centers its menu on regional breakfast. Browse the dishes and contact the café with ingredient questions.'],
    offer: ['Breakfast menu', 'Browse the breakfast selections below.'],
    highlights: [['Savory plates','Explore savory breakfast options.'],['Bakery','Ask about the pastries shown on the current menu.']],
    journey: ['Plan your visit','Use the menu to prepare for your visit.',[['Browse the menu','Review the breakfast selections.'],['Ask about ingredients','Contact the café with dietary questions before visiting.']]],
    contact: ['Ask the café','Send your questions about the menu or a visit.']
  },
  {
    name: 'Relay Metrics', industry: 'technology',
    brief: 'Inventory reporting software for operations teams. Explain stock reporting and review workflows and invite a product discussion.',
    heading: 'Inventory reporting for operations',
    intro: 'Explore how stock reporting and review workflows fit into your team’s daily work.',
    about: ['Reporting for the operations team','Relay Metrics focuses on inventory reporting. Discuss the stock information your team needs to review.'],
    offer: ['Reporting workflows','Explore the steps involved in reviewing inventory information.'],
    highlights: [['Stock reporting','Identify the inventory information your team wants to view.'],['Review workflow','Describe who reviews reports and which decisions follow.']],
    journey: ['Map your reporting needs','Prepare a discussion around your current workflow.',[['Identify the data','List the stock information your team works with.'],['Describe the review','Note who needs to see the reports and when.']]],
    contact: ['Request a discussion','Tell us about your reporting workflow and questions.']
  }
];
const rows = cases.map((c,index) => {
  const ar = false;
  const copy = ([heading,intro]) => ({heading,intro});
  const plan = {
    industry:c.industry,features:{commerce:false,booking:false,menu:c.industry==='restaurant',portfolio:false},
    palette:{primaryColor:['#755025','#602d46','#693a28','#205468'][index],backgroundColor:['#faf2e5','#f7edf1','#f8efdf','#edf5f8'][index],textColor:'#222222',headingFont:index===3?'Arial':'Georgia',bodyFont:'Arial'},
    design:{composition:'feature',heroVariant:'split',sectionVariant:'standard',density:'comfortable',artDirection:'illustration'},
    pages:{home:{heading:c.heading,intro:c.intro,blocks:['offering','about','contact'],previews:{about:copy(c.about),offering:copy(c.offer),contact:copy(c.contact)}},
      about:copy(c.about),offering:{...copy(c.offer),highlights:c.highlights.map(([name,description])=>({name,description}))},
      contact:copy(c.contact),menu:copy(c.offer),faq:{heading:'',items:[]}},
    journey:{...copy(c.journey),steps:c.journey[2].map(([name,description])=>({name,description}))}
  };
  const {model} = buildAiWebsite(plan,c.name,c.brief);
  return {name:c.name,industry:c.industry,model};
});
fs.writeFileSync(__dirname+'/sites.json',JSON.stringify(rows));
console.log('Compiled four fictional offline examples.');
