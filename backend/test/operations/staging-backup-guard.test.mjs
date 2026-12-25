import test from 'node:test';
import assert from 'node:assert/strict';
import { validateStagingBackup } from '../../scripts/staging-backup-guard.mjs';

const valid = {
  DATABASE_URL: 'postgresql://user:pass@dpg-dbf77fgm7kps7381440g-a.oregon-postgres.render.com/getcyb_staging_db?sslmode=require',
  BACKUP_ENCRYPTION_KEY: 'a'.repeat(64),
};
test('accepts the pinned staging database with TLS and a valid key', () => {
  assert.doesNotThrow(() => validateStagingBackup(valid));
});
test('rejects other hosts, databases, missing TLS and invalid keys', () => {
  for (const url of [
    valid.DATABASE_URL.replace('dbf77fgm7kps7381440g', 'production'),
    valid.DATABASE_URL.replace('render.com', 'render.com.example.org'),
    valid.DATABASE_URL.replace('getcyb_staging_db', 'getcyb_db'),
    valid.DATABASE_URL.replace('?sslmode=require', ''),
    'postgresql://user:pass@127.0.0.1/getcyb_staging_db?sslmode=require',
  ]) assert.throws(() => validateStagingBackup({ ...valid, DATABASE_URL: url }));
  assert.throws(() => validateStagingBackup({ ...valid, BACKUP_ENCRYPTION_KEY: 'short' }));
});
