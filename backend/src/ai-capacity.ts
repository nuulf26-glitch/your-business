import { createHash, randomInt } from 'node:crypto';
import { ForbiddenException, HttpException, HttpStatus, ServiceUnavailableException } from '@nestjs/common';
import type { DbService } from './database';
import { access } from './subscriptions';

const DAY = 86_400_000;
export const MAX_AI_REQUEST_BYTES = 128_000;
// Conservative reservation at the pinned model's standard text rates.
// 128k input tokens at $0.75/M plus 5,500 output at $4.50/M, with margin.
export const RESERVATION_MICRO_USD = 150_000;
const key = (value: string) => createHash('sha256').update('cyb-capacity:' + value).digest('hex');
function integer(value: string | undefined, fallback: number, min: number, max: number) {
  if (!value) return fallback;
  const n = Number(value);
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new ServiceUnavailableException('AI capacity configuration needs attention. Please contact support.');
  return n;
}
export function aiCapacityPolicy(env: NodeJS.ProcessEnv = process.env) {
  return {
    dailyMicros: integer(env.CYB_AI_DAILY_MICRO_USD, 20_000_000, RESERVATION_MICRO_USD, 2_000_000_000),
    monthlyMicros: integer(env.CYB_AI_MONTHLY_MICRO_USD, 300_000_000, RESERVATION_MICRO_USD, 2_000_000_000),
    ownerDaily: integer(env.CYB_AI_OWNER_DAILY_REQUESTS, 60, 1, 100_000),
    enabled: env.CYB_AI_DISABLED !== 'true',
  };
}
export function assertAiAccess(subscription: Parameters<typeof access>[0], now = new Date()) {
  if (access(subscription, now).plan === 'None')
    throw new ForbiddenException('AI access requires an active plan or eligible launch access. Your draft is preserved.');
}
function busy(seconds: number) {
  return new HttpException({ message: 'AI usage capacity is temporarily reached. Your draft and prompt are preserved.', retryAfterSeconds: Math.max(1, seconds) }, HttpStatus.TOO_MANY_REQUESTS);
}
/** Reserve before contacting the provider. Failed calls retain their reservation.
 * Buckets are shared across replicas. A lease bounds concurrent work per owner.
 */
export async function withAiCapacity<T>(db: DbService, owner: string, serialized: string, work: () => Promise<T>, env: NodeJS.ProcessEnv = process.env, reservation = RESERVATION_MICRO_USD): Promise<T> {
  const policy = aiCapacityPolicy(env);
  if (!Number.isSafeInteger(reservation) || reservation < RESERVATION_MICRO_USD || reservation > 1_000_000) throw new ServiceUnavailableException('Invalid AI reservation.');
  if (reservation > policy.dailyMicros || reservation > policy.monthlyMicros) throw new ServiceUnavailableException('AI capacity is unavailable for this request. Please contact support.');
  if (!policy.enabled) throw new ServiceUnavailableException('AI is temporarily unavailable. Please retry later. Your draft is preserved.');
  if (Buffer.byteLength(serialized, 'utf8') > MAX_AI_REQUEST_BYTES)
    throw new ServiceUnavailableException('This website is too large for one AI edit. Select a smaller change.');
  const now = Date.now(), dayStart = Math.floor(now / DAY) * DAY;
  const date = new Date(now);
  const monthStart = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1);
  const nextMonth = Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1);
  const lease = key('lease:' + owner);
  const ownerDay = key('owner:' + owner + ':' + dayStart);
  const globalDay = key('day:' + dayStart);
  const globalMonth = key('month:' + monthStart);
  const claim = randomInt(1, 2147483647);
  await db.$transaction(async tx => {
    const leaseRows = await tx.$queryRaw<{id:string}[]>`
      INSERT INTO "ApiThrottleBucket" ("id","totalHits","expiresAt","blockedUntil","updatedAt")
      VALUES (${lease},${claim},${new Date(now + 180_000)}::timestamptz AT TIME ZONE 'UTC',NULL,clock_timestamp() AT TIME ZONE 'UTC')
      ON CONFLICT ("id") DO UPDATE SET "totalHits"=EXCLUDED."totalHits","expiresAt"=EXCLUDED."expiresAt","updatedAt"=clock_timestamp() AT TIME ZONE 'UTC'
      WHERE "ApiThrottleBucket"."expiresAt" <= (clock_timestamp() AT TIME ZONE 'UTC')
      RETURNING "id"`;
    if (!leaseRows.length) throw busy(180);
    for (const [id, increment, cap, end] of [
      [ownerDay, 1, policy.ownerDaily, dayStart + DAY],
      [globalDay, reservation, policy.dailyMicros, dayStart + DAY],
      [globalMonth, reservation, policy.monthlyMicros, nextMonth],
    ] as const) {
      const rows = await tx.$queryRaw<{id:string}[]>`
        INSERT INTO "ApiThrottleBucket" ("id","totalHits","expiresAt","blockedUntil","updatedAt")
        VALUES (${id},${increment},${new Date(end + DAY)}::timestamptz AT TIME ZONE 'UTC',NULL,clock_timestamp() AT TIME ZONE 'UTC')
        ON CONFLICT ("id") DO UPDATE SET "totalHits"="ApiThrottleBucket"."totalHits"+EXCLUDED."totalHits","updatedAt"=clock_timestamp() AT TIME ZONE 'UTC'
        WHERE "ApiThrottleBucket"."totalHits" <= ${cap - increment}
        RETURNING "id"`;
      if (!rows.length) throw busy(Math.ceil((end - now) / 1000));
    }
  });
  try { return await work(); }
  finally {
    // Match the lease token so a delayed request cannot delete a newer lease.
    await db.apiThrottleBucket.deleteMany({where:{id:lease,totalHits:claim}}).catch(() => undefined);
  }
}
