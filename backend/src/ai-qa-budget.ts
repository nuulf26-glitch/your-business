import { ForbiddenException, HttpException, HttpStatus, ServiceUnavailableException } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { DbService } from './database';

// QA reservations use integer microdollars and never refund failures or timeouts.
// The full serialized request is bounded at 32 KB, with up to 5,500 output tokens.
// Allow margin for provider framing overhead; estimates are not invoice guarantees.
export const CYB_AI_MODEL = 'gpt-5.4-mini-2026-03-17';
export const CYB_QA_DESIGN_MODEL = 'gpt-5.4-2026-03-05';
export const QA_STRONG_RESERVATION_MICRO_USD = 55_000;
export const QA_MAX_MICRO_USD = 3_300_000;
const prices = { input: 0.75, output: 4.50, reserve: QA_STRONG_RESERVATION_MICRO_USD, maxCap: QA_MAX_MICRO_USD };

// Pin the supported snapshot. Translate stale deployment overrides for the retiring
// aliases, but reject unknown models rather than silently changing provider costs.
export function launchAiModel(env: NodeJS.ProcessEnv = process.env): string {
  const configured = env.OPENAI_MODEL?.trim();
  if (!configured || [CYB_AI_MODEL, 'gpt-5.4-mini', 'gpt-4o-mini', 'gpt-4o-mini-2024-07-18'].includes(configured))
    return CYB_AI_MODEL;
  throw new ServiceUnavailableException('CYB AI model configuration needs attention. Please contact support.');
}

export function qaModelName(run: string | undefined, env: NodeJS.ProcessEnv = process.env, design = false): string {
  if(design&&['final-20261224-e','final-20261224-f','final-20261224-g'].includes(run||'')&&env.NODE_ENV==='test'&&env.CYB_LOCAL_LIVE_QA==='true'&&
    env.CYB_LOCAL_QA_DESIGN_MODEL===CYB_QA_DESIGN_MODEL)return CYB_QA_DESIGN_MODEL;
  if (run && env.CYB_AI_QA_MODEL !== CYB_AI_MODEL)
    throw new ForbiddenException('Staging AI quality testing is not authorized.');
  return launchAiModel(env);
}

export function qaUsage(usage: any, elapsedMs: number, model = CYB_AI_MODEL) {
  if (![CYB_AI_MODEL,CYB_QA_DESIGN_MODEL].includes(model)) throw new Error('Unknown QA model price');
  const price=model===CYB_QA_DESIGN_MODEL?{input:2.5,output:15}:prices;
  const inputTokens = Number(usage?.input_tokens) || 0;
  const outputTokens = Number(usage?.output_tokens) || 0;
  return { model, inputTokens, outputTokens, elapsedMs,
    estimatedUsd: (inputTokens * price.input + outputTokens * price.output) / 1_000_000 };
}

export async function reserveQaCall(db: DbService, run: string | undefined, email: string,
  model: string, input: string, env: NodeJS.ProcessEnv = process.env, kind?:'draft'|'layout'|'edit') {
  if (!run) return false;
  let localDatabase: URL | undefined;
  try { localDatabase=new URL(env.DATABASE_URL||''); } catch { /* not a local QA database */ }
  const localLive=env.NODE_ENV==='test' && env.CYB_LOCAL_LIVE_QA==='true' &&
    !env.RENDER_SERVICE_ID && env.OPENAI_API_KEY==='staging-bridge-only' &&
    !!localDatabase && ['127.0.0.1','localhost'].includes(localDatabase.hostname) &&
    localDatabase.pathname==='/cyb_live_qa';
  if(localLive) {
    // The local bridge additionally reserves each exact provider request
    // against the cumulative ledger before dispatch. Only synthetic QA owners
    // and this explicitly authorized run may use the flexible path.
    const approved=(run==='authorized-20261226-v2'&&!!env.CYB_LOCAL_QA_AUTHORIZED_RUN&&
      /^cyb-acceptance-v2-[a-f0-9]{8}@example\.test$/i.test(email))||
      (run==='final-20261224-b'&&/^final-20261224-b-(technology|fashion|jewelry|restaurant)@example\.test$/i.test(email))||
      (run==='final-20261224-c'&&email.toLowerCase()==='final-20261224-c-restaurant@example.test')||
      (run==='final-20261224-d'&&/^final-20261224-d-(technology|fashion)@example\.test$/i.test(email))||
      (run==='final-20261224-e'&&/^final-20261224-e-(technology|fashion|jewelry|restaurant)@example\.test$/i.test(email))||
      (run==='final-20261224-f'&&/^final-20261224-f-(technology|restaurant|fashion|jewelry)@example\.test$/i.test(email))||
      (run==='final-20261224-g'&&/^final-20261224-g-(technology|restaurant|fashion|jewelry)@example\.test$/i.test(email));
    const expected=['final-20261224-e','final-20261224-f','final-20261224-g'].includes(run||'')&&kind!=='edit'&&env.CYB_LOCAL_QA_DESIGN_MODEL===CYB_QA_DESIGN_MODEL
      ?CYB_QA_DESIGN_MODEL:CYB_AI_MODEL;
    if(!approved ||
      model!==expected || env.CYB_AI_QA_MODEL!==CYB_AI_MODEL || !kind ||
      Buffer.byteLength(input,'utf8')>128_000)
      throw new ForbiddenException('Local live AI validation is not authorized.');
    return true;
  }
  const flexiblePilot=env.CYB_AI_QA_PROFILE==='flexible-4';
  if(flexiblePilot && (env.CYB_AI_QA_MAX_MICRO_USD!=='660000' || !kind ||
      env.RENDER_SERVICE_ID!=='srv-dbf7a6u7bikc73cevhjg' || !/^cyb-ai-quality-flex-[a-z0-9-]+@example\.test$/.test(email)))
    throw new ForbiddenException('Flexible pilot is not authorized.');
  const cap = Number(env.CYB_AI_QA_MAX_MICRO_USD);
  const price = prices;
  const expectedModel = env.CYB_AI_QA_MODEL;
  const expires = Date.parse(env.CYB_AI_QA_EXPIRES_AT || "");
  if (!Number.isFinite(expires) || expires <= Date.now() || expires > Date.now() + 86_400_000 ||
      env.CYB_AI_QA_ENVIRONMENT !== 'staging' || !env.RENDER_SERVICE_ID ||
      env.RENDER_SERVICE_ID !== env.CYB_AI_QA_STAGING_SERVICE_ID ||
      !env.CYB_AI_QA_RUN_ID || run !== env.CYB_AI_QA_RUN_ID ||
      !env.CYB_AI_QA_EMAIL || email.toLowerCase() !== env.CYB_AI_QA_EMAIL.toLowerCase() ||
      model !== CYB_AI_MODEL || model !== expectedModel || !Number.isSafeInteger(cap) || cap < price.reserve || cap > price.maxCap ||
      Buffer.byteLength(input, 'utf8') > 32_000)
    throw new ForbiddenException('Staging AI quality testing is not authorized.');
  const id = createHash('sha256').update('cyb-ai-qa:' + run).digest('hex');
  const rows = await db.$queryRaw<{totalHits:number}[]>`
    INSERT INTO "ApiThrottleBucket" ("id", "totalHits", "expiresAt", "blockedUntil", "updatedAt")
    VALUES (${id}, ${price.reserve}, ${new Date(expires + 86_400_000)}, NULL, clock_timestamp())
    ON CONFLICT ("id") DO UPDATE SET
      "totalHits" = "ApiThrottleBucket"."totalHits" + ${price.reserve},
      "updatedAt" = clock_timestamp()
    WHERE "ApiThrottleBucket"."totalHits" + ${price.reserve} <= ${cap}
    RETURNING "totalHits"
  `;
  if (!rows.length) throw new HttpException('The staging AI test budget is exhausted.', HttpStatus.TOO_MANY_REQUESTS);
  if(flexiblePilot){
    const kindId=createHash('sha256').update('cyb-ai-qa-kind:'+run+':'+kind).digest('hex');
    const counts=await db.$queryRaw<{totalHits:number}[]>`
      INSERT INTO "ApiThrottleBucket" ("id", "totalHits", "expiresAt", "blockedUntil", "updatedAt")
      VALUES (${kindId},1,${new Date(expires+86_400_000)},NULL,clock_timestamp())
      ON CONFLICT ("id") DO UPDATE SET "totalHits"="ApiThrottleBucket"."totalHits"+1,"updatedAt"=clock_timestamp()
      WHERE "ApiThrottleBucket"."totalHits" < 4 RETURNING "totalHits"
    `;
    if(!counts.length)throw new HttpException('Flexible pilot call limit reached.',HttpStatus.TOO_MANY_REQUESTS);
  }
  return true;
}
