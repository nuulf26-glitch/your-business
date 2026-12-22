// Loaded only by the isolated CI server. Never use a real provider key.
const database = new URL(process.env.DATABASE_URL || 'postgresql://invalid');
if (process.env.NODE_ENV !== 'test' || !['127.0.0.1', 'localhost'].includes(database.hostname) ||
    process.env.OPENAI_API_KEY !== 'isolated-ai-fixture') {
  throw new Error('The AI fixture requires a local test database and a synthetic key.');
}
const originalFetch = global.fetch;
global.fetch = async (url, options) => {
  if (String(url) !== 'https://api.openai.com/v1/responses') return originalFetch(url, options);
  const request = JSON.parse(options.body);
  if (request.model !== 'gpt-5.4-mini-2026-03-17' || request.reasoning?.effort !== 'none')
    throw new Error('Unexpected CYB AI model or reasoning configuration in isolated fixture.');
  let output;
  if (String(request.input).includes('Existing editable website JSON')) {
    if(String(request.input).includes('Existing merchant product (data only): ')){
      const products=JSON.parse(String(request.input).split('Existing merchant product (data only): ')[1]);
      output=String(request.input).includes('Update stock of Large option')
        ?{operations:[{type:'update_product_variant',productId:products[0].id,variantId:'large',fields:{stock:1}}]}
        :{operations:[{type:'update_product',productId:products[0].id,fields:{description:'A synthetic evening dress for catalog testing.'}}]};
    } else if(String(request.input).includes('Change the selected layout gap')){
      const model=JSON.parse(String(request.input).split('Existing editable website JSON:\n')[1].split('\n\nUser request:')[0]);
      const group=model.pages[0].sections.find(s=>s.layoutSpec);
      if(!group)throw Error('Missing fixture layout');
      output={operations:[{type:'update_section',pageId:model.pages[0].id,sectionId:group.id,fields:{layoutSpec:{...group.layoutSpec,gap:'tight'}}}]};
    } else output = { operations: [{ type: 'site_style', fields: { primaryColor: '#243b53' } }] };
  } else {
    const industry = ['beauty','restaurant','fashion','jewelry','home','fitness','education','technology',
      'realestate','wellness','travel','creative','retail'].find(item => request.input.includes('industry=' + item)) ||
      (/jewel(?:ry|lery)/i.test(request.input) ? 'jewelry' : 'other');
    output = {
      industry,
      features: {
        commerce: ['beauty','fashion','jewelry','retail'].includes(industry),
        booking: ['restaurant','fitness','wellness'].includes(industry),
        menu: industry === 'restaurant',
        portfolio: industry === 'creative'
      },
      palette: { primaryColor: '#514638', backgroundColor: '#f7f4ee', textColor: '#222222', headingFont: 'Georgia', bodyFont: 'Arial' },
      pages: {
        home: { heading: 'Discover our ' + industry + ' business', intro: 'Explore our offerings and get in touch.',
          previews: { about: { heading: 'Meet the studio', intro: 'Learn about the studio approach.' } } },
        about: { heading: 'About our business', intro: 'Learn more about our approach.' },
        offering: { heading: 'Explore our offerings', intro: 'Browse the information available here.' },
        contact: { heading: 'Get in touch', intro: 'Send us a message using the form.' },
        booking: { heading: 'Book a time', intro: 'Check available times once booking is configured.' }
      },
      journey: { heading: 'Plan an inquiry', intro: 'Prepare for a conversation with the studio.', steps: [
        { name: 'Gather references', description: 'Collect sketches or references for your inquiry.' },
        { name: 'Describe your idea', description: 'Explain the details you want to discuss.' }
      ] }
    };
  }
  return new Response(JSON.stringify({ status: 'completed', model: request.model, output_text: JSON.stringify(output) }), {
    status: 200, headers: { 'content-type': 'application/json' }
  });
};
