// Run from the approved staging Render shell. Never accepts a provider key.
const { randomBytes } = require('node:crypto');
const env = process.env;
const origin = 'https://getcyb-staging-web.onrender.com';
const expiry = Date.parse(env.CYB_AI_QA_EXPIRES_AT || '');
if (env.CYB_AI_QA_ENVIRONMENT !== 'staging' ||
    env.RENDER_SERVICE_ID !== 'srv-dbf7a6u7bikc73cevhjg' ||
    env.CYB_AI_QA_STAGING_SERVICE_ID !== env.RENDER_SERVICE_ID ||
    env.PUBLIC_APP_URL?.replace(/\/$/, '') !== origin ||
    env.CYB_AI_QA_MAX_MICRO_USD !== '3300000' ||
    !env.CYB_AI_QA_RUN_ID || !/^cyb-ai-quality-[a-z0-9-]+@example\.test$/.test(env.CYB_AI_QA_EMAIL || '') ||
    !Number.isFinite(expiry) || expiry <= Date.now() || expiry > Date.now() + 86_400_000 ||
    env.OPENAI_MODEL !== 'gpt-5.4-mini-2026-03-17' ||
    env.CYB_AI_QA_MODEL !== 'gpt-5.4-mini-2026-03-17' ||
    !process.argv.includes('--approved-paid-run'))
  throw new Error('Refusing to run outside the approved, expiring staging budget.');
const base = 'http://127.0.0.1:' + (env.PORT || 10000) + '/api/v1';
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
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
let cookie = '', calls = 0, retries = 0, successes = 0, totalInput = 0, totalOutput = 0, totalUsd = 0;
const results = [];
async function request(path, method, body, qa = false) {
  for (let attempt = 0; ; attempt++) {
    if (qa && calls >= 60) throw Object.assign(new Error('Request ceiling reached.'), { fatal: true });
    if (qa) ++calls;
    const response = await fetch(base + path, {
      method, headers: { origin, 'content-type': 'application/json',
        ...(cookie ? { cookie } : {}), ...(qa ? { 'x-cyb-qa-run': env.CYB_AI_QA_RUN_ID } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(65000)
    });
    const set = response.headers.getSetCookie();
    const session = set.find(value => value.startsWith('getcyb_session='));
    if (session) cookie = session.split(';')[0];
    const data = await response.json().catch(() => ({}));
    if (qa && ((data.qa && data.qa.model !== env.CYB_AI_QA_MODEL) || /unexpected model/i.test(String(data.message || '')))) {
      throw Object.assign(new Error('Unexpected provider model; stopping the entire QA run.'), { fatal: true });
    }
    if (qa && response.ok && !data.qa) throw Object.assign(new Error('Missing QA usage; stopping the entire QA run.'), { fatal: true });
    if (qa && data.qa) {
      totalInput += data.qa.inputTokens; totalOutput += data.qa.outputTokens; totalUsd += data.qa.estimatedUsd;
    }
    if (response.status === 429 && attempt < 1 && retries < 8) {
      retries++;
      await sleep(65_000);
      continue;
    }
    if (!response.ok) throw new Error(path + ' HTTP ' + response.status + ' ' + JSON.stringify(data.message || data.error || 'request failed').slice(0, 350));
    return data;
  }
}
async function main() {
  const password = randomBytes(48).toString('base64url');
  const signup = await request('/auth/signup', 'POST', { email: env.CYB_AI_QA_EMAIL, password,
    fullName: 'Synthetic AI Quality Owner', businessName: 'Synthetic AI Quality', acceptedTerms: true });
  if (!signup.id || !cookie) throw new Error('Synthetic signup failed.');
  cookie = '';
  await request('/auth/login', 'POST', { email: env.CYB_AI_QA_EMAIL, password });
  if (!cookie) throw new Error('Synthetic login failed.');
  console.log('Synthetic signup and login passed. Email delivery is not verified by this flow.');
  for (const [industry, ...descriptions] of (process.argv.includes('--probe') ? cases.slice(0, 1) : cases)) for (const [index, description] of (process.argv.includes('--probe') ? descriptions.slice(0, 1) : descriptions).entries()) {
    const start = Date.now();
    const row = { industry, variant: index + 1 };
    try {
      const generated = await request('/websites/ai/design', 'POST', {
        mode: 'builder', businessName: 'Synthetic ' + industry + ' ' + (index + 1),
        prompt: 'Synthetic quality test. The business is ' + description + '.'
      }, true);
      if (!generated.qa || !generated.model?.pages?.length) throw new Error('Incomplete generation.');
      const model = generated.model;
      row.pages = model.pages.map(p => p.title);
      row.heroVariant = model.pages[0]?.sections?.[0]?.variant;
      row.image = model.pages[0]?.sections?.[0]?.image;
      row.heading = model.pages[0]?.sections?.[0]?.title;
      row.generation = generated.qa;
      successes++;

      const edited = await request('/websites/ai/design', 'POST', { mode: 'modify', model,
        prompt: 'Change the primary color to navy. Preserve all other content.' }, true);
      if (!edited.qa || !edited.model) throw new Error('Incomplete edit.');
      row.edit = edited.qa;
      successes++;

      await request('/websites/draft', 'PUT', { model: edited.model });
      const draft = await request('/websites/draft', 'GET');
      if (!draft?.draft) throw new Error('Draft did not reopen.');
      const published = await request('/websites/publish', 'POST', { model: edited.model });
      if (!published.published) throw new Error('Publish failed.');
      row.journey = 'draft reopened and published';
    } catch (error) { if (error.fatal) throw error; row.error = error.message; }
    row.elapsedMs = Date.now() - start;
    results.push(row);
    console.log('QA_ROW ' + JSON.stringify(row));
    if (Date.now() >= expiry) break;
  }
  console.log('QA_SUMMARY ' + JSON.stringify({ calls, retries, successes, totalInput, totalOutput, totalUsd,
    cases: results.length, failed: results.filter(row => row.error).length }));
}
main().catch(error => { console.error('QA_ABORT ' + error.message); process.exitCode = 1; });
