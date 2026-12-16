import { ForbiddenException, HttpException, HttpStatus } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { DbService } from './database';

// QA reservations use integer microdollars and never refund failures or timeouts.
// The full serialized request is bounded at 32 KB, with up to 5,500 output tokens.
// Allow margin for provider framing overhead; estimates are not invoice guarantees.
export const QA_RESERVATION_MICRO_USD = 10_000;
export const QA_STRONG_RESERVATION_MICRO_USD = 55_000;
const prices = {
  'gpt-4o-mini': { input: 0.15, output: 0.60, reserve: QA_RESERVATION_MICRO_USD, maxCap: 1_000_000 },
  'gpt-5.4-mini-2026-03-17': { input: 0.75, output: 4.50, reserve: QA_STRONG_RESERVATION_MICRO_USD, maxCap: 3_300_000 }
} as const;
type QaModel = keyof typeof prices;
function priceFor(model: string) { return Object.hasOwn(prices, model) ? prices[model as QaModel] : undefined; }

// Only an explicitly configured, authenticated QA run can use the candidate; ordinary traffic
// continues to receive the unchanged OPENAI_MODEL. The budget guard rejects mismatches.
export function qaModelName(run: string | undefined, env: NodeJS.ProcessEnv = process.env) {
  return run && env.CYB_AI_QA_MODEL ? env.CYB_AI_QA_MODEL : env.OPENAI_MODEL || 'gpt-4o-mini';
}

export function qaUsage(usage: any, elapsedMs: number, model = 'gpt-4o-mini') {
  const price = priceFor(model);
  if (!price) throw new Error('Unknown QA model price');
  const inputTokens = Number(usage?.input_tokens) || 0;
  const outputTokens = Number(usage?.output_tokens) || 0;
  return { model, inputTokens, outputTokens, elapsedMs,
    estimatedUsd: (inputTokens * price.input + outputTokens * price.output) / 1_000_000 };
}

export async function reserveQaCall(db: DbService, run: string | undefined, email: string,
  model: string, input: string, env: NodeJS.ProcessEnv = process.env) {
  if (!run) return false;
  const cap = Number(env.CYB_AI_QA_MAX_MICRO_USD);
  const price = priceFor(model);
  const expectedModel = env.CYB_AI_QA_MODEL || 'gpt-4o-mini';
  const expires = Date.parse(env.CYB_AI_QA_EXPIRES_AT || "");
  if (!Number.isFinite(expires) || expires <= Date.now() || expires > Date.now() + 86_400_000 ||
      env.CYB_AI_QA_ENVIRONMENT !== 'staging' || !env.RENDER_SERVICE_ID ||
      env.RENDER_SERVICE_ID !== env.CYB_AI_QA_STAGING_SERVICE_ID ||
      !env.CYB_AI_QA_RUN_ID || run !== env.CYB_AI_QA_RUN_ID ||
      !env.CYB_AI_QA_EMAIL || email.toLowerCase() !== env.CYB_AI_QA_EMAIL.toLowerCase() ||
      !price || model !== expectedModel || !Number.isSafeInteger(cap) || cap < price.reserve || cap > price.maxCap ||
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
  return true;
}
