#!/usr/bin/env bash
set -euo pipefail
case "${DATABASE_URL:-}" in
  postgresql://*@127.0.0.1:*/cyb_e2e\?*|postgresql://*@localhost:*/cyb_e2e\?*) ;;
  *) echo 'A disposable loopback cyb_e2e database is required.' >&2; exit 1 ;;
esac
# The staging server accepts a distinct database name. Create it separately in CI.
export DATABASE_URL="$(node -e 'const u=new URL(process.env.DATABASE_URL); u.pathname="/cyb_commercial_qa"; process.stdout.write(u.href)')"

export CYB_COMMERCIAL_QA=true CYB_LOCAL_QA=true CYB_QA_RUN_TESTS=true PORT=3089
export CYB_QA_ACCESS="$(node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))")"
node backend/scripts/commercial-qa.cjs > "${RUNNER_TEMP:-/tmp}/cyb-commercial-qa.log" 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
for attempt in {1..90}; do
  if grep -q 'Commercial QA acceptance:' "${RUNNER_TEMP:-/tmp}/cyb-commercial-qa.log"; then
    grep 'Commercial QA acceptance:' "${RUNNER_TEMP:-/tmp}/cyb-commercial-qa.log"
    exit 0
  fi
  if ! kill -0 "$pid" 2>/dev/null; then
    grep 'Commercial QA startup or acceptance failed' "${RUNNER_TEMP:-/tmp}/cyb-commercial-qa.log" || true
    exit 1
  fi
  sleep 2
done
echo 'Commercial QA acceptance timed out.' >&2
exit 1
