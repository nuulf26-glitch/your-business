'use strict';
// The renderer and API share a loopback-only credential for this process lifetime.
const { spawn, spawnSync } = require('node:child_process');
const { randomBytes } = require('node:crypto');

function assertStaging(env) {
  let db;
  try { db = new URL(env.DATABASE_URL || ''); } catch { throw Error('Invalid staging database.'); }
  const host = db.hostname.toLowerCase();
  const expected = 'dpg-dbf77fgm7kps7381440g-a';
  if (env.RENDER_SERVICE_ID !== 'srv-dbf7a6u7bikc73cevhjg' ||
      env.PUBLIC_APP_URL !== 'https://getcyb-staging-web.onrender.com' ||
      !['postgres:', 'postgresql:'].includes(db.protocol) ||
      !(host === expected || (host.startsWith(expected + '.') && host.endsWith('.render.com'))) ||
      db.pathname !== '/getcyb_staging_db') throw Error('Staging renderer target rejected.');
}

if (require.main === module) {
  try {
    assertStaging(process.env);
    const token = randomBytes(32).toString('hex');
    // Do not pass API, database, SMTP or storage credentials to the browser process.
    const rendererEnv = { PATH: '/usr/local/bin:/usr/bin:/bin', HOME: '/tmp',
      CYB_CHROMIUM_PATH: '/usr/bin/chromium', CYB_VISUAL_RENDERER_TOKEN: token };
    const probe = spawnSync(process.execPath, ['-e',
      "require('/opt/cyb-visual/node_modules/playwright').chromium.launch({headless:true,chromiumSandbox:true,executablePath:'/usr/bin/chromium'}).then(b=>b.close()).catch(()=>process.exit(1))"],
      { env: rendererEnv, uid: 1000, gid: 1000, timeout: 30000, stdio: 'ignore' });
    if (probe.status !== 0) throw Error('Staging Chromium sandbox probe failed.');
    const renderer = spawn(process.execPath, ['/opt/cyb-visual/scripts/visual-builder/render-service.cjs'],
      { env: rendererEnv, uid: 1000, gid: 1000, stdio: 'inherit' });
    let api, stopping = false;
    const stop = code => {
      if (stopping) return;
      stopping = true;
      renderer.kill('SIGTERM');
      if (api) api.kill('SIGTERM');
      setTimeout(() => process.exit(code), 1000).unref();
    };
    renderer.on('error', () => stop(1));
    renderer.on('exit', () => stop(1));
    process.on('SIGTERM', () => stop(0));
    process.on('SIGINT', () => stop(0));
    api = spawn(process.execPath, ['scripts/start-prod.cjs'], { stdio: 'inherit',
      env: { ...process.env, CYB_VISUAL_CORRECTION_ENABLED: 'true',
        CYB_VISUAL_RENDERER_URL: 'http://127.0.0.1:4781/render', CYB_VISUAL_RENDERER_TOKEN: token } });
    api.on('error', () => stop(1));
    api.on('exit', code => stop(code ?? 1));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
module.exports = { assertStaging };
