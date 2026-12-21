import { writeFileSync, mkdirSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { BUILDER_INSTRUCTIONS, buildAiWebsite } from '../../backend/src/ai-website-builder';
import { applyAiWebsiteOperations } from '../../backend/src/ai-website';
import { AI_BUILDER_SCHEMA } from '../../backend/src/ai-builder-schema';

// Standalone staging-shell pilot. No database, accounts, publication or payment access.
const env = process.env;
if (env.RENDER_SERVICE_ID !== 'srv-dbf7a6u7bikc73cevhjg' ||
    env.PUBLIC_APP_URL?.replace(/\/$/, '') !== 'https://getcyb-staging-web.onrender.com' ||
    !env.OPENAI_API_KEY || !process.argv.includes('--approved-23-dollar-pilot'))
  throw new Error('This pilot requires the designated staging service and explicit approval.');
const textModel = 'gpt-5.4-mini-2026-03-17';
const imageModel = 'gpt-image-2.6-sunburst';
const cases = [
 ['fashion','a bespoke eveningwear atelier offering alterations','a modest fashion boutique selling ready-to-wear'],
 ['jewelry','a luxury bespoke gold jewelry studio','a fine gemstone jewelry retailer'],
 ['beauty','a bridal makeup studio taking appointments','a skincare consultation salon'],
 ['restaurant','a neighborhood Italian restaurant with a menu and table reservations','a modern bakery café with a seasonal menu'],
 ['fitness','a strength coaching gym with class bookings','a mat Pilates studio with private sessions'],
 ['realestate','a residential property agency arranging viewings','a commercial real estate leasing consultancy'],
 ['education','an adult language tutoring center with lesson bookings','a children’s science workshop provider'],
 ['technology','a cloud consulting company','a workflow software consultancy'],
 ['retail','a stationery shop selling products online','a home accessories online store'],
 ['travel','a desert excursion company taking bookings','a city walking tour operator'],
 ['creative','a brand identity design studio with a portfolio','an architectural photography studio'],
 ['wellness','a guided meditation practice offering bookings','a breathwork studio'],
 ['home','an interior styling service','a home maintenance company taking appointments']
];
const editInstructions = 'Edit the existing CYB website through a small set of structured operations. Return JSON only: {operations:[...]}. Allowed operations include {type:"site_style",fields:{primaryColor?,backgroundColor?,textColor?,headingFont?,bodyFont?}} and {type:"update_section",pageId?,sectionId,fields:{title?,body?,buttonText?}}. Use exact existing page and section IDs. Preserve all other content. Do not invent claims, products, reviews or prices.';
const dir = '/tmp/cyb-commercial-pilot-' + randomBytes(6).toString('hex');
mkdirSync(dir, { mode: 0o700 });
const rows: any[] = [];
let textAttempts = 0, imageAttempts = 0, retriesText = 0, retriesImage = 0, reserved = 0;
let measured = 0;
function persist() {
  writeFileSync(dir + '/results.json', JSON.stringify({ textModel, imageModel, textAttempts, imageAttempts,
    retriesText, retriesImage, reservedMicroUsd: reserved, measuredUsd: measured, rows }), { mode: 0o600 });
}
async function call(kind: 'text'|'image', body: any) {
  for (let attempt = 0; ; attempt++) {
    if (attempt > 0) {
      if (kind === 'text' ? ++retriesText > 6 : ++retriesImage > 2) throw new Error('Retry ceiling reached');
    }
    const cost = kind === 'text' ? 150000 : 1000000;
    if ((kind === 'text' ? ++textAttempts > 58 : ++imageAttempts > 14) || reserved + cost > 23000000)
      throw new Error('Budget ceiling reached');
    reserved += cost;
    const response = await fetch('https://api.openai.com/v1/' + (kind === 'text' ? 'responses' : 'images/generations'), {
      method:'POST', headers:{ Authorization:'Bearer ' + env.OPENAI_API_KEY, 'Content-Type':'application/json' },
      body:JSON.stringify(body), signal:AbortSignal.timeout(90000)
    });
    if (response.status === 429 && attempt === 0) {
      await new Promise(resolve => setTimeout(resolve, 65000));
      continue;
    }
    if (!response.ok) throw new Error('Provider HTTP ' + response.status + '. Stopped.');
    const data: any = await response.json();
    if (kind === 'text') {
      if (data.model !== textModel || data.status === 'incomplete') throw new Error('Unexpected model or incomplete output. Stopped.');
      const usage = data.usage || {};
      measured += ((usage.input_tokens || 0)*.75 + (usage.output_tokens || 0)*4.5)/1000000;
    }
    return data;
  }
}
function parse(data: any) {
  const out = data.output_text || data.output?.flatMap((item:any) => item.content || []).find((item:any) => item.type === 'output_text')?.text;
  return JSON.parse(out);
}
async function main() {
  console.log('PILOT_DIRECTORY ' + dir);
  for (const [industry, ...descriptions] of cases) for (const description of descriptions) {
    const row:any = { industry, description };
    rows.push(row);
    try {
      const generated = await call('text', { model:textModel, max_output_tokens:5500, instructions:BUILDER_INSTRUCTIONS,
        input:'Business name supplied by merchant: Synthetic ' + industry + ' Studio\nBusiness description: ' + description + '\nReturn JSON.',
        text:{format:{type:'json_schema',name:'cyb_website_plan',strict:true,schema:AI_BUILDER_SCHEMA}}, reasoning:{effort:'none'} });
      const model:any = buildAiWebsite(parse(generated), 'Synthetic ' + industry + ' Studio', description);
      row.model = model;
      const edit = await call('text', { model:textModel, max_output_tokens:2400, instructions:editInstructions,
        input:'Existing editable website JSON:\n' + JSON.stringify(model) + '\nUser request: Change the primary color to navy. Preserve all other content.',
        text:{format:{type:'json_object'}},reasoning:{effort:'none'} });
      row.edited = applyAiWebsiteOperations(model, parse(edit), 'Change the primary color to navy. Preserve all other content.').model;
      row.usage = { generation:generated.usage, edit:edit.usage };
      if (rows.length <= 12) {
        const image:any = await call('image', { model:imageModel, prompt:'Create an original editorial website hero image based on this business brief. Avoid text, logos and watermarks. Brief: ' + description,
          n:1,size:'1024x1024',quality:'medium',output_format:'png' });
        const bytes = Buffer.from(image.data?.[0]?.b64_json || '', 'base64');
        if (bytes.length < 8 || !bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) throw new Error('Invalid image');
        const filename = 'hero-' + rows.length + '.png';
        writeFileSync(dir + '/' + filename, bytes, {mode:0o600});
        row.image = filename;
        row.imageUsage = image.usage;
        if (image.usage) measured += ((image.usage.input_tokens_details?.text_tokens || 0)*5 + (image.usage.output_tokens || 0)*30)/1000000;
      }
      row.status = 'complete';
    } catch (error) {
      row.status = 'stopped';
      row.error = error instanceof Error ? error.message : 'Unknown error';
      persist();
      throw error;
    }
    persist();
    console.log('PILOT_CASE_COMPLETE ' + rows.length + '/26');
  }
}
main().then(() => console.log('PILOT_COMPLETE ' + dir + ' estimated_usd=' + measured.toFixed(4)))
 .catch(error => { persist(); console.error('PILOT_STOPPED ' + error.message + ' ' + dir); process.exitCode=1; });
