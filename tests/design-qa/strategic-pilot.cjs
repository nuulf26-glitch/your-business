// Standalone staging runner. All provider calls require an atomic database reservation.
const { Client } = require('pg');
const { createHash } = require('node:crypto');
const { buildAiWebsite } = require('../../backend/dist/ai-website-builder');
const { AI_BUILDER_SCHEMA } = require('../../backend/dist/ai-builder-schema');
const { BUILDER_INSTRUCTIONS } = require('../../backend/dist/ai-website-builder');
const { applyAiWebsiteOperations } = require('../../backend/dist/ai-website');
const { runCompositionExperiment } = require('../../backend/dist/website-composition');

const RUN = 'pr124-strategic-20261221-v1';
const CAP = 1250000;
const phaseTwo = typeof __CYB_PHASE_TWO__ !== 'undefined' && __CYB_PHASE_TWO__;
const resumeRow = typeof __CYB_RESUME_ROW__ !== 'undefined' ? __CYB_RESUME_ROW__ : null;
const object = properties => ({type:'object',properties,required:Object.keys(properties),additionalProperties:false});
const editSchema = field => object({operations:{type:'array',items:object({
  type:{type:'string',enum:['update_section']},pageId:{type:'string'},sectionId:{type:'string'},
  fields:object({[field]:{type:'string'}})
})}});
const models = [
  { id: 'gpt-5.4-mini-2026-03-17', input: 0.75, output: 4.5, effort: 'none' },
  { id: 'gpt-6.2-sol', input: 2, output: 10, effort: 'low' }
];
const briefs = [
  { name: 'Form Study', description: 'Create an English website for an independent sculptural silver jewelry designer. Visitors should understand the design approach and inquire about a commission. Use a restrained graphite and pale blue identity. Do not invent inventory, prices or testimonials.' },
  { name: 'فناء المائدة', description: 'Create an Arabic website for a neighborhood restaurant focused on shared mezze lunches. Help visitors browse the menu and ask about ingredients. Use warm terracotta and cream. Do not invent dishes, prices, hours or booking availability.' }
];
const emit = event => process.stdout.write('CYB_STRATEGIC_EVENT ' + JSON.stringify(event) + '\n');
const parse = data => JSON.parse(data.output_text || data.output?.flatMap(x => x.content || []).find(x => x.type === 'output_text')?.text);
const sha = value => createHash('sha256').update(value).digest('hex');
const cost = (input, output, model) => Math.ceil(input * model.input + output * model.output);
function reservation(body, model) {
  const bytes = Buffer.byteLength(JSON.stringify(body), 'utf8');
  if (bytes > 32000) throw Error('Request size exceeds the approved bound.');
  // UTF-8 bytes bound text tokens conservatively. Allow framing overhead.
  return cost(bytes + 4096, body.max_output_tokens, model);
}

async function main() {
  if (process.env.RENDER_SERVICE_ID !== 'srv-dbf7a6u7bikc73cevhjg' ||
      process.env.PUBLIC_APP_URL?.replace(/\/$/, '') !== 'https://getcyb-staging-web.onrender.com' ||
      !process.env.OPENAI_API_KEY || !process.env.DATABASE_URL ||
      decodeURIComponent(new URL(process.env.DATABASE_URL).pathname) !== '/getcyb_staging_db')
    throw Error('Isolated staging configuration required.');
  const db = new Client({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 10000 });
  await db.connect();
  const ledger = sha('cyb-strategic-budget:' + RUN);
  let retries = 0, calls = 0, estimated = 0;
  const counts = { generation: 0, layout: 0, edit: 0 };
  try {
    const identity = await db.query('SELECT current_database() AS name');
    if (identity.rows[0]?.name !== 'getcyb_staging_db') throw Error('Unexpected database.');
    if (process.argv.includes('--inspect-ledger')) {
      const result = await db.query('SELECT "totalHits" FROM "ApiThrottleBucket" WHERE "id"=$1', [ledger]);
      emit({event:'ledger',reservedMicroUsd:result.rows[0]?.totalHits ?? null});
      return;
    }
    if (process.argv.includes('--preflight')) {
      const table = await db.query('SELECT "id" FROM "ApiThrottleBucket" LIMIT 0');
      for (const model of models) {
        const response = await fetch('https://api.openai.com/v1/models/' + model.id, {
          headers: { Authorization: 'Bearer ' + process.env.OPENAI_API_KEY },
          signal: AbortSignal.timeout(20000)
        });
        const data = await response.json();
        if (!response.ok || data.id !== model.id) throw Error('Approved model unavailable.');
      }
      emit({ event: 'preflight', database: true, models: models.map(m=>m.id), capMicroUsd: CAP });
      return;
    }
    // A permanent run marker prevents duplicate execution after interruption.
    if (phaseTwo || resumeRow) {
      const existing=await db.query('SELECT "totalHits" FROM "ApiThrottleBucket" WHERE "id"=$1',[ledger]);
      if(existing.rows[0]?.totalHits!==(phaseTwo?31405:21598)) throw Error('Unexpected ledger balance. Reconcile before resuming.');
    }
    const marker=phaseTwo?sha('cyb-strategic-resume-2:' + RUN):resumeRow?sha('cyb-strategic-resume:' + RUN):ledger;
    const start = await db.query(
      'INSERT INTO "ApiThrottleBucket" ("id","totalHits","expiresAt","updatedAt") VALUES ($1,0,now()+interval \'365 days\',now()) ON CONFLICT ("id") DO NOTHING RETURNING "id"',
      [marker]);
    if (!start.rowCount) throw Error('Run already started. Reconcile its ledger before further calls.');
    if(phaseTwo){counts.generation=2;counts.layout=1;counts.edit=1;calls=5;retries=1;estimated=14388;}
    else if(resumeRow){counts.generation=1;calls=2;retries=1;estimated=4581;}
    emit({ event: resumeRow?'resumed':'started', run: RUN, capMicroUsd: CAP });
    async function request(kind, model, payload) {
      if (++counts[kind] > ({generation:8,layout:4,edit:8})[kind]) throw Error('Scope exceeded.');
      const body = { ...payload, model: model.id, reasoning: { effort: model.effort }, store: false };
      const serialized = JSON.stringify(body);
      const reserve = reservation(body, model);
      for (;;) {
        if (++calls > 22) throw Error('Call limit exceeded.');
        const held = await db.query(
          'UPDATE "ApiThrottleBucket" SET "totalHits"="totalHits"+$2, "updatedAt"=now() WHERE "id"=$1 AND "totalHits"+$2 <= $3 RETURNING "totalHits"',
          [ledger, reserve, CAP]);
        if (!held.rowCount) throw Error('Budget cap reached.');
        const started = Date.now();
        let response;
        try {
          response = await fetch('https://api.openai.com/v1/responses', {
            method: 'POST', headers: { Authorization: 'Bearer ' + process.env.OPENAI_API_KEY, 'Content-Type': 'application/json' },
            body: serialized, signal: AbortSignal.timeout(180000)
          });
        } catch { throw Error('Provider connection failed. Reservation retained.'); }
        if (response.status === 429 && retries < 2) {
          retries++;
          emit({ event: 'retry', kind, calls, retries, reservationMicroUsd: reserve });
          await new Promise(resolve => setTimeout(resolve, 65000));
          continue;
        }
        if (!response.ok) {
          const error=await response.json().catch(()=>({}));
          emit({event:'provider_error',status:response.status,code:String(error.error?.code||error.error?.type||'unknown').slice(0,80)});
          throw Error('Provider HTTP ' + response.status + '. Reservation retained.');
        }
        const data = await response.json();
        const usage = data.usage;
        const modelMatches = data.model === model.id ||
          (model.id === 'gpt-6.2-sol' && /^gpt-6\.2-sol-\d{4}-\d{2}-\d{2}$/.test(data.model));
        if (!modelMatches || !usage || !Number.isSafeInteger(usage.input_tokens) ||
            !Number.isSafeInteger(usage.output_tokens) || usage.input_tokens < 0 || usage.output_tokens < 0)
          throw Error('Unexpected model or usage. Reservation retained.');
        const actual = cost(usage.input_tokens, usage.output_tokens, model);
        if (actual > reserve) throw Error('Usage exceeds reservation. Stop and reconcile.');
        await db.query('UPDATE "ApiThrottleBucket" SET "totalHits"="totalHits"-$2, "updatedAt"=now() WHERE "id"=$1', [ledger, reserve-actual]);
        estimated += actual;
        emit({ event: 'usage', kind, model: data.model, calls, retries, inputTokens: usage.input_tokens,
          outputTokens: usage.output_tokens, estimatedMicroUsd: actual, elapsedMs: Date.now()-started });
        if (data.status !== 'completed') throw Error('Provider response incomplete. Stop for review.');
        return data;
      }
    }
    for (let briefIndex=0; briefIndex<briefs.length; briefIndex++) {
      const brief=briefs[briefIndex];
      for (const model of models) for (const architecture of ['current','composition']) {
        if(phaseTwo && briefIndex===0 && model===models[0]) continue;
        const startTime=Date.now();
        let website;
        const isResumed=!!resumeRow && briefIndex===0 && model===models[0] && architecture==='current';
        if(isResumed) website=resumeRow.website;
        else if (architecture === 'current') {
          const data=await request('generation',model,{
            max_output_tokens:5500, instructions:BUILDER_INSTRUCTIONS,
            input:'Business name supplied by merchant: '+brief.name+'\nBusiness description: '+brief.description+'\nReturn JSON.',
            text:{format:{type:'json_schema',name:'cyb_website_plan',strict:true,schema:AI_BUILDER_SCHEMA}}
          });
          const plan=parse(data);
          plan.industry=briefIndex===0?'jewelry':'restaurant';
          website=buildAiWebsite(plan,brief.name,brief.description).model;
        } else {
          const result=await runCompositionExperiment(brief,async(stage,input)=>{
            const data=await request(stage==='direction'?'generation':'layout',model,{
              max_output_tokens:stage==='direction'?5500:1800, instructions:input.instructions,
              input:JSON.stringify(stage==='direction'?input.brief:{direction:input.direction,understanding:input.understanding,inventory:input.inventory}),
              text:{format:{type:'json_schema',name:'cyb_'+stage,strict:true,schema:input.schema}}
            });
            const parsed=parse(data);
            if(stage==='direction') parsed.website.industry=briefIndex===0?'jewelry':'restaurant';
            emit({event:'stage',briefIndex,model:model.id,architecture,stage,value:parsed});
            if(stage==='layout') {
              const inventory=input.inventory;
              for(const page of parsed.pages||[]) {
                const source=inventory.find(p=>p.pageId===page.pageId);
                for(const block of page.blocks||[]) {
                  if(block.layout!=='stack' && block.sectionIds?.some(id=>source?.sections.find(s=>s.id===id)?.groupable===false)) {
                    block.layout='stack';
                    emit({event:'layout_correction',briefIndex,model:model.id,pageId:page.pageId});
                  }
                }
              }
            }
            return parsed;
          });
          website=result.model;
        }
        const generationMs=isResumed?resumeRow.generationMs:Date.now()-startTime;
        const row=isResumed?resumeRow:{briefIndex,model:model.id,architecture,brief,generationMs,website};
        if(!isResumed) emit({event:'generated',row});
        const prompt=briefIndex===0?'Change the About heading to Design approach.':
          'غيّر مقدمة صفحة التواصل لتدعو الزائر إلى السؤال عن المكونات.';
        const inventory=website.pages.map(p=>({id:p.id,title:p.title,sections:p.sections.map(s=>({
          id:s.id,type:s.type,title:s.title,body:s.body,
          children:s.children?.map(c=>({id:c.id,type:c.type,title:c.title,body:c.body}))
        }))}));
        const edit=await request('edit',model,{
          max_output_tokens:2400,
          instructions:'Return a JSON operation for the requested edit. Use exact page and section IDs. Preserve unrelated content and supplied facts.',
          input:JSON.stringify({inventory,request:prompt}),text:{format:{type:'json_schema',name:'cyb_edit',strict:true,schema:editSchema(briefIndex===0?'title':'body')}}
        });
        row.edited=applyAiWebsiteOperations(website,parse(edit),prompt).model;
        row.editPrompt=prompt;
        emit({event:'complete',row});
      }
    }
    emit({event:'finished',counts,calls,retries,estimatedMicroUsd:estimated,incompleteArms:phaseTwo?1:0});
  } finally { await db.end(); }
}
main().catch(error=>{emit({event:'stopped',reason:String(error.message).slice(0,200)});process.exitCode=1;});
