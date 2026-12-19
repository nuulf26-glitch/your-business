// Synthetic plans for deterministic renderer QA. These are not provider responses.
process.env.TS_NODE_PROJECT = require('node:path').resolve(__dirname, '../../backend/tsconfig.json');
require('../../backend/node_modules/ts-node/register');
const { buildAiWebsite } = require('../../backend/src/ai-website-builder');
const fs = require('node:fs');
const path = require('node:path');
const rows = [
  ['fashion','atelier','eveningwear alterations','occasionwear rental','#502b42','#f4e8e8','stacked','framed'],
  ['jewelry','fine','bespoke gemstone design','modern gold collections','#4b3924','#f5efe3','framed','editorial'],
  ['beauty','studio','skin consultations','bridal makeup','#623e4e','#f8e9ec','split','offset'],
  ['restaurant','table','seasonal tasting menus','seasonal bakery menu','#703626','#f6ecdb','editorial','stacked'],
  ['fitness','training','strength coaching','mat pilates','#183c40','#e8f1ec','offset','split'],
  ['realestate','residences','residential property search','commercial leasing','#254054','#e9f0f2','stacked','offset'],
  ['education','learning','adult language tutoring','children’s science workshops','#283967','#e9ebfa','split','editorial'],
  ['technology','systems','cloud consulting','workflow software','#143e53','#e5f2f5','offset','stacked'],
  ['retail','market','stationery retail','home accessories','#4e3a25','#f3ebd8','stacked','split'],
  ['travel','routes','desert excursions','city walking tours','#29484a','#e8f1e9','editorial','offset'],
  ['creative','works','brand identity design','architectural photography','#35285a','#efebfa','offset','framed'],
  ['wellness','practice','guided meditation','breathwork sessions','#344b38','#edf2e6','framed','split'],
  ['home','services','interior styling','home maintenance','#49402f','#f1eadc','split','stacked']
];
const sites = rows.flatMap(([industry, suffix, first, second, primaryColor, backgroundColor, a, b]) =>
  [first, second].map((concept, index) => {
    const name = ['Aster', 'Morrow'][index] + ' ' + suffix;
    const heading = index ? 'Discover ' + concept : concept[0].toUpperCase() + concept.slice(1);
    const commerce = ['fashion','jewelry','retail'].includes(industry);
    const booking = ['beauty','restaurant','fitness','education','realestate','travel','creative','wellness','home'].includes(industry);
    const plan = { industry, features: { commerce, booking, menu: industry === 'restaurant', portfolio: industry === 'creative' },
      palette: { primaryColor, backgroundColor, textColor: '#242424', headingFont: index ? 'Arial' : 'Georgia', bodyFont: 'Arial' },
      design: { heroVariant: index ? b : a, sectionVariant: index ? 'centered' : 'offset', density: index ? 'compact' : 'airy', artDirection: index ? 'line' : 'illustration' },
      pages: {
        home: { heading, intro: 'Explore ' + concept + ' at ' + name + '. Find the information you need to get started.' },
        about: { heading: 'The approach', intro: name + ' focuses on ' + concept + '. Contact the team to discuss your needs.' },
        offering: { heading: concept + ' offerings', intro: 'Explore ' + concept + ' and contact us for details.', highlights: [{ name: concept[0].toUpperCase() + concept.slice(1), description: 'Discuss your requirements with the team.' }, { name: 'Getting started', description: 'Contact us to learn about the next steps.' }] },
        contact: { heading: 'Contact ' + name, intro: 'Send your questions about ' + concept + '.' },
        booking: { heading: 'Request a time', intro: 'Choose an available time once appointments are configured.' },
        menu: { heading: 'Explore the menu', intro: 'See the current menu when it is available.' },
        portfolio: { heading: 'Selected work', intro: 'Explore projects added to the portfolio.' }
      } };
    return { id: industry + '-' + (index + 1), industry, concept, model: buildAiWebsite(plan, name, concept).model };
  }));
fs.writeFileSync(path.join(__dirname, 'fixtures.generated.json'), JSON.stringify(sites));
console.log('Generated ' + sites.length + ' synthetic websites');
