# CYB database gate for PR 120

## Internal verification only

Use the existing production API service's authenticated Render Shell if available to the authorized operator. Confirm the intended service, environment and database binding in Render first. Do not launch a job, deploy this branch, change networking or copy a database URL. The deployed image contains Node, the generated Prisma client and its own migration tree. Run this reviewed block in /app. It reads the existing connection in process, fails closed and returns migration metadata and catalog information only. Do not log connection details or paste credentials. Keep full results private.

```sh
node <<'NODE'
const { PrismaClient } = require('@prisma/client')
const db = new PrismaClient({ log: [] })
async function inspect() {
  const result = await db.$transaction(async tx => {
    await tx.$executeRaw`SET TRANSACTION READ ONLY`
    await tx.$executeRaw`SET LOCAL statement_timeout = '4s'`
    await tx.$executeRaw`SET LOCAL lock_timeout = '1s'`
    const [state] = await tx.$queryRaw`
      SELECT current_setting('transaction_read_only') AS mode, pg_is_in_recovery() AS replica,
             CURRENT_TIMESTAMP AS checked_at, current_schema() AS schema`
    if (state.mode !== 'on' || state.replica || state.schema !== 'public') throw Error()
    const ledger = await tx.$queryRaw`
      SELECT migration_name, checksum, finished_at, rolled_back_at, applied_steps_count
      FROM public."_prisma_migrations" ORDER BY started_at, migration_name`
    const columns = await tx.$queryRaw`
      SELECT table_name, column_name, data_type, is_nullable
      FROM information_schema.columns WHERE table_schema='public'
      AND ((table_name='Order' AND column_name='checkoutKey') OR table_name='ApiThrottleBucket')
      ORDER BY table_name, ordinal_position`
    const indexes = await tx.$queryRaw`
      SELECT c.relname, i.indisvalid, i.indisready, pg_get_indexdef(i.indexrelid) AS definition
      FROM pg_index i JOIN pg_class c ON c.oid=i.indexrelid
      WHERE i.indrelid=to_regclass('public."ApiThrottleBucket"')
         OR i.indexrelid=to_regclass('public."Order_checkoutKey_key"')`
    const [size] = await tx.$queryRaw`
      SELECT pg_total_relation_size('public."Order"')::text AS order_bytes`
    return { state, ledger, columns, indexes, size }
  }, { timeout: 15000 })
  console.log(JSON.stringify(result))
}
inspect().catch(() => {
  console.error('Verification incomplete. Stop release and review internally.')
  process.exitCode = 1
}).finally(() => db.$disconnect())
NODE
```

From the pinned release checkout, compare each ledger checksum to the exact Git blob. This command prints migration names and digests without contacting a database.

```sh
git ls-tree -r --name-only HEAD -- backend/prisma/migrations | grep '/migration.sql$' |
while read -r path; do
  printf '%s ' "$path"
  git show "HEAD:$path" | sha256sum
done
```

Require one successful row per applied migration, matching checksum, completion time, positive step count and no unresolved failure. Investigate any rollback, missing middle entry, unexpected row, invalid index, or mismatch between ledger and objects. Only a missing suffix is potentially pending. The live image has nine files. Its own status cannot check the two newer files.

## Before any change

1. Verify a recent encrypted database backup and paired media manifest. Match exact object identity, UTC source time, length, SHA-256, lifecycle scope and expiry, retention protection, successful job and separate key custody. Establish accepted recovery point and recovery time targets. Confirm the native Recovery panel's earliest and latest restorable UTC times and export inventory. Stop if coverage is insufficient.
2. Rehearse with the exact release and rollback builds in isolated staging. Check available storage, largest tables, long transactions, lock budgets and write interruption. The checkout migration adds nullable unique text, which allows multiple nulls. The ALTER and nonconcurrent index can block writes. Do not rewrite the migration. Prisma tracks the field but excludes it from the client. Checkout retries use a merchant-specific order ID. The throttle table and both secondary indexes must exist before the new API starts.
3. Pin both release and fallback SHAs. Verify auto-deploy off, no pre-deploy migration command or Docker command override, and no concurrent rollout. The old production command runs migrate deploy before Node. Do not restart, redeploy or select it as a blind rollback. Prevalidate a compatible fallback with status-only startup, the complete approved migration tree, required email confirmation and Stripe disabled. If none is available, hold.

## Only after explicit approval

1. Confirm the reviewed ledger again under the change window. If already current, skip migration. For approved pending entries use one operator, direct connection and locked dependencies from the pinned backend. Run npm run prisma:migrate once through the approved migration process. Never run it on API startup. Stop on any error. Do not reset, push the schema, resolve by force, or retry automatically.
2. Recheck all digests, physical objects, Prisma status and compatibility. Deploy the approved API first, check health and previous frontend compatibility, then the approved web build. Check login, tenant separation, publish, checkout retries, inventory, COD and throttling. Monitor errors, lock waits, latency and orders.
3. On failure stop rollout. With rollback approval revert the changed web build first and then the tested compatible API. Retain additive schema, verify status and reconcile orders. If schema or data is compromised, preserve writes and seek approval for separate-target recovery and a controlled switch. Never restore over production.
