// Restrict the scheduled backup to the existing CYB staging database.
import process from 'node:process';
import { pathToFileURL } from 'node:url';

export function validateStagingBackup(env) {
  let url;
  try { url = new URL(env.DATABASE_URL || ''); }
  catch { throw new Error('A valid staging DATABASE_URL is required.'); }
  const stagingHost = 'dpg-dbf77fgm7kps7381440g-a';
  const host = url.hostname.toLowerCase();
  if (!['postgres:', 'postgresql:'].includes(url.protocol) ||
      !(host === stagingHost || (host.startsWith(stagingHost + '.') && host.endsWith('.render.com'))) ||
      url.pathname !== '/getcyb_staging_db' || !url.username || !url.password ||
      !['require', 'verify-ca', 'verify-full'].includes(url.searchParams.get('sslmode'))) {
    throw new Error('Backup target must be the TLS-enabled CYB staging database.');
  }
  const value = env.BACKUP_ENCRYPTION_KEY || '';
  const key = /^[a-f0-9]{64}$/i.test(value) ? Buffer.from(value, 'hex') : Buffer.from(value, 'base64');
  if (key.length !== 32) throw new Error('A 32-byte backup encryption key is required.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    validateStagingBackup(process.env);
    console.log('Staging backup target and encryption key verified.');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
