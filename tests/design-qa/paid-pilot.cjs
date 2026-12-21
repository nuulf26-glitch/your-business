// Standalone staging-shell runner. Built with the current development compiler.
// The remote process receives code over SSH and never writes credentials.
const fs = require('node:fs');
const service = 'srv-dbf7a6u7bikc73cevhjg';
const model = 'gpt-5.4-mini-2026-03-17';
const cap = 1210000, reservation = 55000;
if (process.env.RENDER_SERVICE_ID !== service ||
    process.env.PUBLIC_APP_URL?.replace(/\/$/,'') !== 'https://getcyb-staging-web.onrender.com' ||
    !process.env.OPENAI_API_KEY) throw new Error('Approved AI staging environment required.');
// An interrupted run must be reconciled before any further paid calls.
fs.closeSync(fs.openSync('/tmp/cyb-pr124-gpt54mini-20261220-v1.lock','wx',0o600));
const cases = [
  ['jewelry','Pearl Thread Studio','A jewelry studio restoring vintage pearl strands. Explain restringing and assessment without promising results.'],
  ['jewelry','Northline Metal Studio','A contemporary jewelry maker offering sculptural silver cuff commissions. Emphasize the commission conversation.'],
  ['fashion','Mendline Atelier','An adaptive clothing repair atelier focused on sleeve and closure alterations. Explain the repair inquiry journey.'],
  ['fashion','Little Layer Studio','A children’s outerwear boutique selling ready-to-wear rain layers. Present browsing and sizing inquiries.'],
  ['restaurant','Green Counter','A plant-based lunch counter with a rotating takeaway menu. Help visitors understand ordering and menu inquiries.'],
  ['restaurant','Morning Courtyard','An Arabic website for a regional breakfast café offering dine-in table reservations. اكتب الموقع باللغة العربية.'],
  ['beauty','Quiet Skin Studio','A fragrance-free skincare consultation studio. Explain the consultation and appointment inquiry without medical claims.'],
  ['beauty','Stage Color Studio','A mobile theatrical makeup artist offering stage makeup appointments. Emphasize preparation inquiries without invented credentials.'],
  ['technology','Access Signal','A SaaS accessibility audit dashboard for product teams. Explain the reporting workflow without compliance guarantees.'],
  ['technology','Stock Pulse','An Arabic website for warehouse monitoring software for operations teams. اكتب الموقع باللغة العربية.']
];
let reserved=0, measured=0, attempts=0, retries=0, generations=0, edits=0;
const emit = data => process.stdout.write('CYB_PILOT_EVENT '+JSON.stringify(data)+'\n');
const editInstructions = 'Edit the existing CYB website through structured operations. Return JSON only: {"operations":[...]}. '+
  'Allowed operations include {"type":"update_section","pageId":"home","sectionId":"exact ID","fields":{"title":"...","body":"..."}}. '+
  'Use exact existing IDs. Preserve unrelated content and all business facts. Do not invent claims, reviews, prices or availability.';
async function request(body, kind) {
  const serialized=JSON.stringify(body);
  if (Buffer.byteLength(serialized,'utf8')>32000) throw new Error('Request exceeds approved size bound.');
  for (;;) {
    if (reserved+reservation>cap || attempts>=22) throw new Error('Budget reservation ceiling reached.');
    reserved+=reservation; attempts++;
    let response;
    try {
      response=await fetch('https://api.openai.com/v1/responses',{
        method:'POST',headers:{Authorization:'Bearer '+process.env.OPENAI_API_KEY,'Content-Type':'application/json'},
        body:serialized,signal:AbortSignal.timeout(90000)
      });
    } catch { throw new Error('Provider connection failed; reservation retained.'); }
    if (response.status===429 && retries<2) {
      retries++; emit({event:'rate_limit',attempts,retries,reservedMicroUsd:reserved});
      await new Promise(resolve=>setTimeout(resolve,65000)); continue;
    }
    if (!response.ok) throw new Error('Provider HTTP '+response.status+'; stopped.');
    const data=await response.json();
    if (data.model!==model || data.status!=='completed' || !data.usage ||
        !Number.isSafeInteger(data.usage.input_tokens) || !Number.isSafeInteger(data.usage.output_tokens))
      throw new Error('Unexpected model, status or usage; stopped.');
    const cost=(data.usage.input_tokens*.75+data.usage.output_tokens*4.5)/1000000;
    if (cost>.055) throw new Error('Per-request estimate exceeds reservation; stopped.');
    measured+=cost;
    if(kind==='generation') generations++; else edits++;
    emit({event:'usage',kind,attempts,generations,edits,retries,reservedMicroUsd:reserved,estimatedUsd:measured});
    return data;
  }
}
function parse(data) {
  const value=data.output_text || data.output?.flatMap(item=>item.content||[]).find(item=>item.type==='output_text')?.text;
  return JSON.parse(value);
}
async function main() {
  for (let index=0;index<cases.length;index++) {
    const [industry,name,brief]=cases[index];
    const row={index:index+1,industry,name,brief};
    const generated=await request({model,max_output_tokens:5500,instructions:BUILDER_INSTRUCTIONS,
      input:'Business name supplied by merchant: '+name+'\nBusiness description: '+brief+'\nReturn JSON.',
      text:{format:{type:'json_schema',name:'cyb_website_plan',strict:true,schema:AI_BUILDER_SCHEMA}},reasoning:{effort:'none'}},'generation');
    row.model=buildAiWebsite(parse(generated),name,brief).model;
    emit({event:'generated',row});
    const prompts=[
      'Make the hero explain that strand assessment comes before a restringing discussion. Preserve other pages.',
      'Rewrite the contact section to invite a conversation about a sculptural cuff commission. Preserve other content.',
      'Clarify the services heading around sleeve and closure alterations. Preserve other content.',
      'Update the hero body to invite sizing questions about children’s rain layers. Preserve other content.',
      'Rewrite the menu introduction to explain that takeaway options rotate. Preserve other content.',
      'حسّن عنوان الصفحة الرئيسية لدعوة الزوار للاستفسار عن حجز طاولة. حافظ على بقية الموقع.',
      'Clarify the booking section body for a fragrance-free skincare consultation without medical claims.',
      'Make the contact section ask about the stage production and makeup preparation. Preserve other content.',
      'Rewrite the hero body to explain the accessibility reporting workflow without compliance guarantees.',
      'وضّح في مقدمة الصفحة كيفية الاستفسار عن تقارير مراقبة المستودع. حافظ على بقية الموقع.'
    ];
    const prompt=prompts[index];
    const edit=await request({model,max_output_tokens:2400,instructions:editInstructions,
      input:'Existing editable website JSON:\n'+JSON.stringify(row.model)+'\nUser request: '+prompt+'\nReturn JSON operations only.',
      text:{format:{type:'json_object'}},reasoning:{effort:'none'}},'edit');
    row.editPrompt=prompt;
    row.edited=applyAiWebsiteOperations(row.model,parse(edit),prompt).model;
    emit({event:'complete',row});
  }
  emit({event:'finished',generations,edits,retries,reservedMicroUsd:reserved,estimatedUsd:measured});
}
main().catch(error=>{
  emit({event:'stopped',reason:error?.message || 'Unknown failure',generations,edits,retries,
    attempts,reservedMicroUsd:reserved,estimatedUsd:measured});
  process.exitCode=1;
});
