#!/bin/bash
# Loopback-only demonstration using synthetic merchants and a disposable PostgreSQL cluster.
set -euo pipefail
if [[ "${CYB_SETUP_DEMO_CHILD:-}" != 1 ]]; then
  exec env -i PATH="$PATH" TMPDIR="${TMPDIR:-/tmp}" LC_ALL=C CYB_SETUP_DEMO_CHILD=1 CHROMIUM_PATH="${CHROMIUM_PATH:-}" bash "$0" "$@"
fi
cd "$(dirname "$0")/.."
for port in 4391 4392 55447; do
  if nc -z 127.0.0.1 "$port"; then
    printf 'Demo port %s is already in use.
' "$port" >&2
    exit 1
  fi
done
work=$(mktemp -d /tmp/cyb-setup-demo.XXXXXX)
api_pid=''
web_pid=''
cleanup() {
  if [[ -n "$web_pid" ]]; then kill "$web_pid" 2>/dev/null || true; fi
  if [[ -n "$api_pid" ]]; then kill "$api_pid" 2>/dev/null || true; fi
  pg_ctl -D "$work/pg" -m fast -w stop >/dev/null 2>&1 || true
}
trap cleanup EXIT
export DATABASE_URL='postgresql://cyb_demo@127.0.0.1:55447/cyb_demo?schema=public'
export NODE_ENV=test PORT=4392 FRONTEND_ORIGIN=http://127.0.0.1:4391 PUBLIC_APP_URL=http://127.0.0.1:4391
export CYB_ACCESS_MODE=PAID_ONLY CYB_LOCAL_QA=true COOKIE_SAME_SITE=lax
export E2E_TEST_EMAIL=guide-demo@example.test E2E_TEST_PASSWORD=Local-CYB-Guide-2026 E2E_STORE_SLUG=atelier-guide
export E2E_SECOND_TEST_EMAIL=guide-existing@example.test E2E_SECOND_TEST_PASSWORD=Local-CYB-Guide-2026
export VITE_CUSTOM_BACKEND_URL=http://127.0.0.1:4392
initdb -D "$work/pg" -U cyb_demo --auth=trust --no-locale -E UTF8 >"$work/init.log"
pg_ctl -D "$work/pg" -l "$work/postgres.log" -o "-h 127.0.0.1 -p 55447 -k $work" -w start
createdb -U cyb_demo -h 127.0.0.1 -p 55447 cyb_demo
(cd backend && ./node_modules/.bin/prisma migrate deploy && ./node_modules/.bin/nest build) >"$work/build.log" 2>&1 || { cat "$work/build.log"; exit 1; }
node tests/isolated-backend/seed.cjs
node <<'JS'
const { PrismaClient } = require('./backend/node_modules/@prisma/client');
const db = new PrismaClient();
(async () => {
  const user = await db.user.update({where:{email:process.env.E2E_TEST_EMAIL}, data:{fullName:'Samira'},include:{businesses:true}});
  const store = user.businesses[0];
  await db.business.update({where:{id:store.id},data:{name:'Atelier Noor',category:'store',settings:{businessEmail:'hello@example.test',currency:'USD'}}});
  await db.businessRecord.create({data:{id:`setup-eligible:${user.id}`,businessId:store.id,type:'setup-guide',data:{status:'eligible'}}});
  await db.business.create({data:{ownerId:user.id,name:'Studio Noor',slug:'studio-noor-guide',category:'salon',website:{create:{}}}});
})().finally(() => db.$disconnect());
JS
cat > "$work/deny-network.cjs" <<'JS'
const original = global.fetch;
global.fetch = (url, ...args) => {
  const target = new URL(String(url));
  if (!['127.0.0.1', 'localhost'].includes(target.hostname)) throw Error('External fetch disabled for onboarding demo');
  return original(url, ...args);
};
JS
node --require "$work/deny-network.cjs" -e "require('./backend/dist/main').createApp().then(app=>app.listen(4392,'127.0.0.1')).catch(error=>{console.error(error.message);process.exit(1)})" >"$work/api.log" 2>&1 &
api_pid=$!
./node_modules/.bin/vite --host 127.0.0.1 --port 4391 --strictPort >"$work/web.log" 2>&1 &
web_pid=$!
printf 'Open http://127.0.0.1:4391/login when the server is ready.
'
printf 'Synthetic account: %s / %s
' "$E2E_TEST_EMAIL" "$E2E_TEST_PASSWORD"
printf 'Local onboarding demo logs: %s
' "$work"
for attempt in {1..30}; do
  if curl -fsS http://127.0.0.1:4392/api/v1/health >/dev/null 2>&1 &&
     curl -fsS http://127.0.0.1:4391/ >/dev/null 2>&1; then break; fi
  sleep 1
done
curl -fsS http://127.0.0.1:4392/api/v1/health >/dev/null
curl -fsS http://127.0.0.1:4391/ >/dev/null

if [[ "${1:-}" == "--verify" ]]; then
  export CYB_ONBOARDING_E2E=1 CYB_ONBOARDING_API="$VITE_CUSTOM_BACKEND_URL" CYB_DEMO_TEST_DIR="$PWD/tests/isolated-backend"
  if [[ -z "$CHROMIUM_PATH" && -x '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' ]]; then
    export CHROMIUM_PATH='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  fi
  cat > "$work/playwright.config.mjs" <<'JS'
export default {
  testDir: process.env.CYB_DEMO_TEST_DIR,
  testMatch: 'setup-guide.spec.js',
  timeout: 65000,
  use: {
    baseURL: process.env.FRONTEND_ORIGIN,
    browserName: 'chromium',
    launchOptions: process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
    reducedMotion: 'reduce',
  },
};
JS
  ./node_modules/.bin/playwright test --config="$work/playwright.config.mjs"
else
  wait "$api_pid"
fi
