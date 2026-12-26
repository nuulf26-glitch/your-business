# Staging commercial operations

## Stripe test setup

The existing staging `STRIPE_SECRET_KEY` is a test key for the CYB-named Stripe account. The legacy platform checkout uses this key. A read-only Stripe balance and account check succeeded in test mode. The key was securely copied into the staging service's `CYB_PLATFORM_STRIPE_SECRET_KEY` setting and verified by comparison in memory. No secret was printed, no deployment was triggered, and billing remains disabled. The saved variable takes effect on a later staging deploy.

The same test account has one enabled webhook at `/api/v1/payments/providers/stripe/webhook`. It handles merchant payment events and is unsuitable for the platform billing route. Preserve it. The account has no webhook for `/api/v1/platform-billing/webhook`, and no platform signing secret is configured. The signing secret is specific to the destination.

For the outstanding platform test webhook, create a distinct destination in the existing test account at `https://getcyb-staging-api.onrender.com/api/v1/platform-billing/webhook` for `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `customer.subscription.updated` and `customer.subscription.deleted`. Save its signing secret directly to `CYB_PLATFORM_STRIPE_WEBHOOK_SECRET` in the staging Render service. Do not paste secrets into chat, logs or source control. Keep `CYB_PLATFORM_BILLING_MODE=test` and `CYB_PLATFORM_BILLING_ENABLED=false` until the authorized isolated test. No existing account, key or merchant endpoint needs replacement.

After secure configuration, the authorized test can temporarily enable only staging test mode, verify checkout, cancellation, signed delivery, duplicate handling and entitlement state, then disable billing again. Use a synthetic account and Stripe test payment details. No live key or real customer charge is authorized.

The configuration checker is `node scripts/platform-stripe-preparation.mjs` from `backend` with the staging environment securely supplied. It checks configuration only. The platform billing unit tests passed with mocks. The read-only Stripe test account check does not establish end-to-end platform webhook delivery. Refund reconciliation is not covered by this webhook implementation.

## Backup execution and cost

The prepared route uses the operator Mac over pinned SSH to the existing staging API and its private database, with PostgreSQL 16 clients. No public database access, new runner or paid resource was enabled. An encrypted archive was created and verified. An isolated restore passed with 18 migrations and core tables present. The temporary database was removed. The restore used a narrowly restricted compatibility option to omit Render-specific `pg_attver` column metadata on stock PostgreSQL.

The dedicated AES key is in the operator macOS Keychain under service `CYB staging daily backup v1`, account `cyb-staging-backup`. The local archive is private and ignored by Git. The key has not been placed in Git or with the archive.

Before activation, the owner must confirm a continuously available operator host, an independently controlled encrypted mounted volume and an approved separate recovery vault/custodian for the key. Confirm Render egress, storage, host and any vault costs against current account pricing. No new service or cost has been approved or activated. Render publishes public outbound overage at $0.15/GB after the workspace allowance, and private-link overage at $0.03/GB. The SSH route may incur public outbound traffic. The verified archive was approximately 263 KB, but archive size does not measure network transfer. Confirm actual workspace allowance, transfer volume and destination/vault pricing before approval. See [Render outbound bandwidth pricing](https://render.com/docs/outbound-bandwidth). A different filesystem alone does not prove independent custody.

`scripts/staging-daily-backup.cjs --daily` requires explicit approval via `CYB_STAGING_BACKUP_APPROVED=true` and a private mounted copy directory via `CYB_STAGING_BACKUP_COPY_DIR`. It verifies the encrypted archive and independent copy before pruning verified paired archives older than seven days. It will not prune unpaired archives. The launchd example in `ops/com.cyb.staging-backup.plist.example` is disabled and uninstalled. Set absolute paths, confirm the destination and Keychain access in the intended user session, and arrange failure alerts before any approved installation. No schedule is active. The public GitHub repository is unsuitable for backup artifacts; its workflow now performs synthetic guard checks only.

## Recovery and custody

Transfer the key through an approved secure vault mechanism to a separate custodian, record key version and access controls, and test retrieval without exposing the key in terminal output. Keep the vault and encrypted archive under separate access control. Record archive checksum, creation time, custodian and restore evidence in the private inventory.

For an isolated drill, run `node scripts/staging-restore-drill.cjs <absolute-local-archive-path>` on the existing QA host with its loopback PostgreSQL instance on port 55440. It creates a uniquely named empty database, verifies the restore and core tables, and deletes its own database after success. Failures leave the isolated target for inspection. Never restore over staging or production. This helper uses the local Keychain; an independent custodian must separately verify recovery from escrow and the independent copy before activation.

Media recovery remains separate from database recovery. Inventory authorized staging object keys, ownership references, content types, sizes and checksums with read-only access. Copy to an approved private independent destination without overwriting source objects. Verify checksums, read back a synthetic image, check cross-merchant denial, and reconcile references against an isolated database restore. Record missing objects and recovery time. Approve destination costs and retention before enabling replication.

## Shared first-month-free promotion

The window is shared and uses Asia/Dubai calendar arithmetic. No launch date was supplied and no promotion was activated. Preview the actual launch timestamp with `node scripts/preview-launch-window.mjs YYYY-MM-DDTHH:mm:ss+04:00` from `backend` after building it. The command does not change configuration. The end is one calendar month later, clamped to the last day when necessary. Paid entitlements take precedence. The promotion does not initiate customer charges. Approval of the launch time, terms and activation remains separate.
