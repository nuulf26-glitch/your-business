// Replay a published synthetic QA version for visual review. No AI calls.
const { PrismaClient } = require('@prisma/client');
const { randomBytes, createHash } = require('node:crypto');
const env = process.env;
const origin = 'https://getcyb-staging-web.onrender.com';
const expiry = Date.parse(env.CYB_AI_QA_EXPIRES_AT || '');
if (env.RENDER_SERVICE_ID !== 'srv-dbf7a6u7bikc73cevhjg' ||
    env.CYB_AI_QA_STAGING_SERVICE_ID !== env.RENDER_SERVICE_ID ||
    env.CYB_AI_QA_ENVIRONMENT !== 'staging' || env.PUBLIC_APP_URL?.replace(/\/$/, '') !== origin ||
    !/^cyb-ai-quality-[a-z0-9-]+@example\.test$/.test(env.CYB_AI_QA_EMAIL || '') ||
    !Number.isFinite(expiry) || expiry <= Date.now() || expiry > Date.now() + 86_400_000)
  throw new Error('Staging QA preview is not authorized.');
const recover = process.argv[2] === '--recover';
const index = recover ? 0 : Number(process.argv[2]);
if (!Number.isInteger(index) || index < 0 || index > 25) throw new Error('Choose a version from 0 to 25.');
async function main() {
  const db = new PrismaClient();
  let session;
  try {
    const user = await db.user.findUnique({ where: { email: env.CYB_AI_QA_EMAIL }, include: { businesses: { include: { website: true } } } });
    if (!user || user.businesses.length !== 1 || user.businesses[0].name !== 'Synthetic AI Quality') throw new Error('Synthetic account mismatch.');
    const business = user.businesses[0];
    const versions = await db.websiteVersion.findMany({ where: { websiteId: business.website.id }, orderBy: { createdAt: 'asc' } });
    if (!recover && !versions[index]) throw new Error('Version not found.');
    const token = randomBytes(32).toString('base64url');
    const tokenHash = createHash('sha256').update(token).digest('hex');
    session = await db.session.create({ data: { userId: user.id, tokenHash, expiresAt: new Date(Date.now() + 60_000) } });
    const base = 'http://127.0.0.1:' + (env.PORT || 10000) + '/api/v1';
    let model = versions[index]?.snapshot;
    if (recover) {
      const cases = [
        ['technology', 1, 'a cloud consulting company'],
        ['creative', 1, 'a brand identity design studio with a portfolio'],
        ['home', 2, 'a home maintenance company taking appointments']
      ];
      for (const [industry, variant, description] of cases) {
        const headers = { origin, 'content-type': 'application/json', cookie: 'getcyb_session=' + token,
          'x-cyb-qa-run': env.CYB_AI_QA_RUN_ID };
        const generated = await fetch(base + '/websites/ai/design', {
          method: 'POST', headers, body: JSON.stringify({ mode: 'builder',
            businessName: 'Synthetic ' + industry + ' ' + variant,
            prompt: 'Synthetic quality test. The business is ' + description + '.' }),
          signal: AbortSignal.timeout(65000)
        });
        const data = await generated.json();
        if (!generated.ok || !data.model || !data.qa) throw new Error('Recovery generation failed: ' + generated.status);
        const edited = await fetch(base + '/websites/ai/design', {
          method: 'POST', headers, body: JSON.stringify({ mode: 'modify', model: data.model,
            prompt: 'Change the primary color to navy. Preserve all other content.' }),
          signal: AbortSignal.timeout(65000)
        });
        const edit = await edited.json();
        if (!edited.ok || !edit.model || !edit.qa) throw new Error('Recovery edit failed: ' + edited.status);
        const published = await fetch(base + '/websites/publish', {
          method: 'POST', headers: { origin, 'content-type': 'application/json', cookie: 'getcyb_session=' + token },
          body: JSON.stringify({ model: edit.model }), signal: AbortSignal.timeout(15000)
        });
        if (!published.ok) throw new Error('Recovery publish failed: ' + published.status);
        console.log('QA_RECOVERY ' + JSON.stringify({ industry, variant, generation: data.qa, edit: edit.qa }));
      }
      return;
    }
    const response = await fetch(base + '/websites/publish', {
      method: 'POST', headers: { origin, 'content-type': 'application/json', cookie: 'getcyb_session=' + token },
      body: JSON.stringify({ model }), signal: AbortSignal.timeout(15000)
    });
    if (!response.ok) throw new Error('Synthetic preview publish failed: ' + response.status);
    console.log('QA_PREVIEW ' + index + ' ' + origin + '/store/' + business.slug);
  } finally {
    if (session) await db.session.delete({ where: { id: session.id } });
    await db.$disconnect();
  }
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
