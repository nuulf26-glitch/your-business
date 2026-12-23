#!/usr/bin/env bash
# Disposable local database only. Run from the repository root.
set -euo pipefail
if [[ "${CYB_SPRINT_CHILD:-}" != 1 ]]; then
  exec env -i PATH="$PATH" HOME="$HOME" TMPDIR="${TMPDIR:-/tmp}" CHROMIUM_PATH="${CHROMIUM_PATH:-}" CYB_SPRINT_COMMERCIAL_ONLY="${CYB_SPRINT_COMMERCIAL_ONLY:-0}" CYB_SPRINT_QUICK="${CYB_SPRINT_QUICK:-0}" LC_ALL=C CYB_SPRINT_CHILD=1 bash "$0" "$@"
fi
work=$(mktemp -d /tmp/cyb-sprint.XXXXXX)
api_pid=''
renderer_pid=''
started=0
cleanup() {
  if [[ -n "$renderer_pid" ]]; then kill "$renderer_pid" 2>/dev/null || true; wait "$renderer_pid" 2>/dev/null || true; fi
  if [[ -n "$api_pid" ]]; then kill "$api_pid" 2>/dev/null || true; wait "$api_pid" 2>/dev/null || true; fi
  if [[ "$started" == 1 ]]; then
    pg_ctl -D "$work/pg" -m fast -w stop >/dev/null 2>&1 || { echo "Could not stop disposable PostgreSQL. Preserved $work" >&2; return; }
  fi
  rm -rf "$work"
}
trap cleanup EXIT
node - <<'JS'
const net=require('node:net');
async function available(port) {
  await new Promise((resolve,reject)=>{
    const server=net.createServer();
    server.once('error',()=>reject(Error('Local E2E port already in use: '+port)));
    server.listen(port,'127.0.0.1',()=>server.close(resolve));
  });
}
(async()=>{for(const port of [3001,4173,55439]) await available(port);})().catch(error=>{console.error(error.message);process.exitCode=1;});
JS
initdb -D "$work/pg" -U cyb_e2e --auth=trust --no-locale -E UTF8 >"$work/init.log"
pg_ctl -D "$work/pg" -l "$work/postgres.log" -o "-h 127.0.0.1 -p 55439 -k $work" -w start >/dev/null || { cat "$work/postgres.log"; exit 1; }
started=1
createdb -U cyb_e2e -h 127.0.0.1 -p 55439 cyb_e2e
export DATABASE_URL='postgresql://cyb_e2e@127.0.0.1:55439/cyb_e2e?schema=public'
export NODE_ENV=test PORT=3001 FRONTEND_ORIGIN=http://127.0.0.1:4173 PUBLIC_APP_URL=http://127.0.0.1:4173
mode="${1:-mock}"
[[ "$mode" == mock || "$mode" == live || "$mode" == recover || "$mode" == replay || "$mode" == premium || "$mode" == premium-replay || "$mode" == visual-jobs ]] || exit 1
export CYB_RICH_MODE="$mode"
if [[ "$mode" == premium ]]; then export CYB_RICH_MODE=live CYB_RICH_PREMIUM=true; fi
if [[ "$mode" == premium-replay ]]; then export CYB_RICH_MODE=replay CYB_RICH_PREMIUM=true; fi
if [[ "$mode" == recover ]]; then export CYB_RICH_MODE=live CYB_RICH_RECOVER=true; fi
if [[ "$mode" == live || "$mode" == recover || "$mode" == replay || "$mode" == premium || "$mode" == premium-replay ]]; then
  if [[ "$mode" == premium || "$mode" == premium-replay ]]; then export CYB_RICH_RUN="$(cat artifacts/visual-builder/premium-live/current-run)"; else export CYB_RICH_RUN="$(cat artifacts/visual-builder/rich-live/current-run)"; fi
  [[ "$CYB_RICH_RUN" =~ ^[a-f0-9]{32}$ ]] || exit 1
fi
export COOKIE_SAME_SITE=lax COOKIE_DOMAIN='' CYB_TEST_THROTTLE_DB=1 CYB_ACCESS_MODE=PAID_ONLY
export CYB_LOCAL_QA=true CYB_FLEX_BUILDER_ENABLED=true CYB_FLEX_PROVIDER_MODE=mock
if [[ "$mode" == visual-jobs ]]; then
  export CYB_VISUAL_CORRECTION_ENABLED=true CYB_VISUAL_REVIEW_MOCK=true
  export CYB_VISUAL_RENDERER_TOKEN="$(node -p "require('crypto').randomBytes(32).toString('hex')")"
  export CYB_VISUAL_RENDERER_URL=http://127.0.0.1:4781/render
  export CYB_VISUAL_PRIOR_EXPOSURE_MICROS=14498618 CYB_VISUAL_BUDGET_MICROS=27000000 CYB_VISUAL_OWNER_BUDGET_MICROS=5000000
  export CYB_CHROMIUM_PATH="${CHROMIUM_PATH:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
  node scripts/visual-builder/render-service.cjs >"$work/renderer.log" 2>&1 &
  renderer_pid=$!
  sleep 2
  kill -0 "$renderer_pid" || { cat "$work/renderer.log"; exit 1; }
fi
export OPENAI_API_KEY=isolated-ai-fixture OPENAI_MODEL=gpt-5.4-mini-2026-03-17
export CYB_PLATFORM_BILLING_ENABLED=true CYB_PLATFORM_BILLING_MODE=test
export CYB_PLATFORM_STRIPE_SECRET_KEY=sk_test_fixture CYB_PLATFORM_STRIPE_WEBHOOK_SECRET=whsec_fixture
export E2E_TEST_EMAIL=cyb-sprint-a@example.test E2E_SECOND_TEST_EMAIL=cyb-sprint-b@example.test E2E_STORE_SLUG=cyb-sprint
export E2E_TEST_PASSWORD="$(node -e "process.stdout.write(require('crypto').randomBytes(24).toString('base64url'))")"
export E2E_SECOND_TEST_PASSWORD="$(node -e "process.stdout.write(require('crypto').randomBytes(24).toString('base64url'))")"
export SESSION_SECRET="$(node -e "process.stdout.write(require('crypto').randomBytes(32).toString('hex'))")"
if [[ -z "$CHROMIUM_PATH" && -x '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' ]]; then
  export CHROMIUM_PATH='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
fi
cat > "$work/deny-network.cjs" <<'JS'
const original=global.fetch;
global.fetch=(url,...args)=>{
  const target=new URL(String(url));
  if(!['127.0.0.1','localhost'].includes(target.hostname)) throw Error('External fetch disabled for local sprint');
  return original(url,...args);
};
JS
(cd backend && ./node_modules/.bin/prisma migrate deploy) >"$work/migrate.log" 2>&1 || { cat "$work/migrate.log"; exit 1; }
node tests/isolated-backend/seed-rich-commercial.cjs
provider=(--require ./tests/isolated-backend/platform-stripe-fixture.cjs)
if [[ "$mode" == live || "$mode" == recover || "$mode" == premium ]]; then provider+=(--require ./tests/isolated-backend/rich-live-provider.cjs); fi
node --require "$work/deny-network.cjs" "${provider[@]}" -e \
  "require('./backend/dist/main').createApp().then(app=>app.listen(3001,'127.0.0.1')).catch(error=>{console.error(error.message);process.exit(1)})" >"$work/api.log" 2>&1 &
api_pid=$!
for attempt in {1..40}; do
  if curl --fail --silent http://127.0.0.1:3001/api/v1/health >/dev/null; then break; fi
  sleep 1
done
if ! curl --fail --silent http://127.0.0.1:3001/api/v1/health >/dev/null; then cat "$work/api.log"; exit 1; fi
if [[ "$mode" == visual-jobs ]]; then
  ./node_modules/.bin/playwright test --config=playwright.isolated-backend.config.js visual-jobs.spec.js
elif [[ "$mode" == recover ]]; then
  ./node_modules/.bin/playwright test --config=playwright.isolated-backend.config.js rich-commercial.spec.js --grep 'restaurant|technology'
elif [[ ( "$mode" == replay || "$mode" == premium-replay || "$mode" == premium ) && -n "${2:-}" ]]; then
  [[ "$2" =~ ^(fashion|jewelry|restaurant|technology)$ ]] || exit 1
  ./node_modules/.bin/playwright test --config=playwright.isolated-backend.config.js rich-commercial.spec.js --grep "rich commercial $2"
else
  ./node_modules/.bin/playwright test --config=playwright.isolated-backend.config.js rich-commercial.spec.js
fi
