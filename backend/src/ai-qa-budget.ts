import { ForbiddenException, HttpException, HttpStatus } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { DbService } from './database';

// QA reservations use integer microdollars and never refund failures or timeouts.
// The reservation bounds a 32 KB input and 5,500 output tokens at the mini rates.
export const QA_RESERVATION_MICRO_USD = 10_000;
export function qaUsage(usage: any, elapsedMs: number) {
  const inputTokens = Number(usage?.input_tokens) || 0;
  const outputTokens = Number(usage?.output_tokens) || 0;
  return { model: 'gpt-4o-mini', inputTokens, outputTokens, elapsedMs,
    estimatedUsd: (inputTokens * 0.15 + outputTokens * 0.60) / 1_000_000 };
}

export async function reserveQaCall(db: DbService, run: string | undefined, email: string,
  model: string, input: string, env: NodeJS.ProcessEnv = process.env) {
  if (!run) return false;
  const cap = Number(env.CYB_AI_QA_MAX_MICRO_USD);
  const expires = Date.parse(env.CYB_AI_QA_EXPIRES_AT || "");
  if (!Number.isFinite(expires) || expires <= Date.now() || expires > Date.now() + 86_400_000 ||
      env.CYB_AI_QA_ENVIRONMENT !== 'staging' || !env.RENDER_SERVICE_ID ||
      env.RENDER_SERVICE_ID !== env.CYB_AI_QA_STAGING_SERVICE_ID ||
      !env.CYB_AI_QA_RUN_ID || run !== env.CYB_AI_QA_RUN_ID ||
      !env.CYB_AI_QA_EMAIL || email.toLowerCase() !== env.CYB_AI_QA_EMAIL.toLowerCase() ||
      !Number.isSafeInteger(cap) || cap < QA_RESERVATION_MICRO_USD || cap > 1_000_000 ||
      model !== 'gpt-4o-mini' || Buffer.byteLength(input, 'utf8') > 32_000)
    throw new ForbiddenException('Staging AI quality testing is not authorized.');
  const id = createHash('sha256').update('cyb-ai-qa:' + run).digest('hex');
  const rows = await db.$queryRaw<{totalHits:number}[]>`
    INSERT INTO "ApiThrottleBucket" ("id", "totalHits", "expiresAt", "blockedUntil", "updatedAt")
    VALUES (${id}, ${QA_RESERVATION_MICRO_USD}, ${new Date(expires + 86_400_000)}, NULL, clock_timestamp())
    ON CONFLICT ("id") DO UPDATE SET
      "totalHits" = "ApiThrottleBucket"."totalHits" + ${QA_RESERVATION_MICRO_USD},
      "updatedAt" = clock_timestamp()
    WHERE "ApiThrottleBucket"."totalHits" + ${QA_RESERVATION_MICRO_USD} <= ${cap}
    RETURNING "totalHits"
  `;
  if (!rows.length) throw new HttpException('The staging AI test budget is exhausted.', HttpStatus.TOO_MANY_REQUESTS);
  return true;
}
