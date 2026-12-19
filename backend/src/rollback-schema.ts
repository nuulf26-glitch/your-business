import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { DbService } from './database';

// Prisma status alone can report success with a different migration history.
export async function verifyRollbackSchema(db: DbService) {
  const root = join(__dirname, '../prisma/migrations');
  const names = readdirSync(root, { withFileTypes: true })
    .filter(entry => entry.isDirectory()).map(entry => entry.name).sort();
  const rows = await db.$queryRaw<Array<{name:string; checksum:string; clean:boolean}>>`
    SELECT migration_name AS name, checksum,
      (finished_at IS NOT NULL AND rolled_back_at IS NULL AND applied_steps_count > 0) AS clean
    FROM public."_prisma_migrations" ORDER BY migration_name`;
  if (names.length !== 11 || rows.length !== names.length || rows.some((row, i) =>
    !row.clean || row.name !== names[i] || row.checksum !== createHash('sha256')
      .update(readFileSync(join(root, names[i], 'migration.sql'))).digest('hex'))) {
    throw new Error('Rollback requires the exact eleven completed V1 migrations');
  }
  const indexes = await db.$queryRaw<Array<{name:string}>>`
    SELECT i.relname AS name FROM pg_index x JOIN pg_class i ON i.oid=x.indexrelid
    WHERE x.indisvalid AND x.indisready AND (
      (x.indrelid='public."Order"'::regclass AND i.relname='Order_checkoutKey_key' AND x.indisunique)
      OR (x.indrelid='public."ApiThrottleBucket"'::regclass AND i.relname IN
        ('ApiThrottleBucket_pkey','ApiThrottleBucket_expiresAt_idx','ApiThrottleBucket_blockedUntil_idx')))`;
  if (indexes.length !== 4) throw new Error('Rollback indexes missing or invalid');
}
