import { ConflictException } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { DbService } from './database';

const WINDOW_MS = 5 * 60_000;
type Entry = { fingerprint: string; expires: number; result: Promise<unknown> };
const requests = new Map<string, Entry>();
const digest = (value: string) => createHash('sha256').update(value).digest('hex');

/** Suppress duplicate provider calls across tabs/replicas. Results stay in process only. */
export function guardedAiRequest<T>(
  db: DbService, owner: string, requestId: string | undefined, input: unknown, work: () => Promise<T>
): Promise<T> {
  if (!requestId) return work(); // Older editor clients remain supported.
  const now = Date.now();
  for (const [key, entry] of requests) if (entry.expires <= now) requests.delete(key);
  const key = digest('cyb-ai-request:' + owner + ':' + requestId);
  const fingerprint = digest(JSON.stringify(input));
  const prior = requests.get(key);
  if (prior) {
    if (prior.fingerprint !== fingerprint) return Promise.reject(new ConflictException('This request ID was used for a different edit.'));
    return prior.result as Promise<T>;
  }
  // Bound the in-memory result cache. The database claim remains authoritative.
  if (requests.size >= 500) requests.delete(requests.keys().next().value!);
  const result = (async () => {
    const claim = await db.$queryRaw<{id:string}[]>`
      INSERT INTO "ApiThrottleBucket" ("id", "totalHits", "expiresAt", "blockedUntil", "updatedAt")
      VALUES (${key}, 1, ${new Date(now + WINDOW_MS)}, NULL, clock_timestamp())
      ON CONFLICT ("id") DO UPDATE SET "expiresAt" = EXCLUDED."expiresAt", "updatedAt" = clock_timestamp()
      WHERE "ApiThrottleBucket"."expiresAt" <= clock_timestamp()
      RETURNING "id"
    `;
    if (!claim.length) throw new ConflictException('This AI request was already submitted. Wait a few minutes before starting a new request.');
    try { return await work(); }
    catch (error: any) {
      // A provider rate-limit rejection did not generate output. Allow a deliberate retry.
      if (error?.getStatus?.() === 429) {
        await db.apiThrottleBucket.deleteMany({ where: { id: key } }).catch(() => undefined);
        requests.delete(key);
      }
      throw error;
    }
  })();
  requests.set(key, { fingerprint, expires: now + WINDOW_MS, result });
  return result;
}
