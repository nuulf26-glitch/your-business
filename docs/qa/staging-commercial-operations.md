# Staging commercial operations

## Platform Stripe

The staging API has `CYB_PLATFORM_BILLING_MODE=test` and `CYB_PLATFORM_BILLING_ENABLED=false` saved in Render. Saved settings apply on the next deploy. Platform keys are separate from the existing merchant Stripe settings. No platform checkout, webhook delivery or charge was initiated.

An authorized owner can place `CYB_PLATFORM_STRIPE_SECRET_KEY` and `CYB_PLATFORM_STRIPE_WEBHOOK_SECRET` directly in the staging service secret settings. Use a Stripe test key and a signing secret for the staging endpoint `/api/v1/platform-billing/webhook`. Do not paste secrets into chat. Keep billing disabled until separately authorized for isolated provider verification. Confirm the endpoint path against the deployed API and configure only test events. No live keys or customer charges.

After secure injection, run `node scripts/platform-stripe-preparation.mjs` from the backend directory with the staging environment. It checks configuration only. A separately approved test can exercise checkout success, failure, cancellation, duplicate delivery, refund and entitlement reconciliation against Stripe test records. Disable billing afterward. No provider verification has yet been performed.

## Database schedule and key custody

The prepared `.github/workflows/cyb-staging-backup.yml` is manual-dispatch only and retains encrypted artifacts for 30 days. Its job is gated by the repository variable `CYB_STAGING_BACKUP_ENABLED` and the default branch. The proposed daily schedule is 02:00 UTC using `cron: 0 2 * * *`. Add a schedule only after explicit approval and runner verification. Do not enable the variable or run a scheduled job. The repository variable and protected environment lookups returned 404; their settings could not be independently verified. Verify GitHub environment protection and branch restrictions before any secret is supplied.

The existing guard pins the staging database host and name and requires TLS and a 32-byte key. The GitHub-hosted runner cannot reach the private Render database under the current network policy. Do not widen the database allowlist. Before scheduling, select an approved private runner or existing private execution environment with a verified route, matching PostgreSQL 16 clients, least-privilege credentials, restricted artifact access and failure alerts. Adapt and test the workflow for that runner before enabling it. A new paid runner or storage requires owner approval.

Use a dedicated staging encryption key in the approved vault and separately controlled recovery custody. Record archive checksum, date, PostgreSQL version, key version, retention and restore result in a protected inventory. The current local recovery key is in macOS Keychain under `cyb-staging-backup`; the encrypted archive is in the ignored local staging-recovery directory. This local copy is not independent offsite custody. Keep the source and key until a separately controlled copy passes an isolated restore. Never store the key with the archive or in logs.

Use [the recovery runbook](../../backend/docs/POSTGRES-DISASTER-RECOVERY.md) and [key custody procedure](../../backend/docs/BACKUP-KEY-CUSTODY.md). Verify the archive first, restore only to a new empty isolated PostgreSQL 16 database with exact target confirmation, then validate migrations and tenant-scoped records. Cutover is a separate approval. The prior local isolated restore is accepted evidence.

## Media recovery

1. Identify the staging bucket and endpoint from the authorized service configuration. Inventory object keys, sizes, version IDs if available, and checksums using read-only access. Avoid public access and do not log signed URLs.
2. Confirm whether versioning, independent backup and retention exist with the storage owner. The staging MinIO disk alone is not an independent copy. Any versioning, replication, paid destination or retention change requires approval.
3. For an approved drill, copy only authorized staging objects to an isolated private recovery bucket or location with separate credentials. Preserve object keys and content types, verify byte checksums and record the manifest separately from credentials. Include database-to-object references and ownership metadata.
4. Read back a representative synthetic image from the isolated destination, compare bytes, and verify cross-merchant access is denied. Validate references against an isolated database restore. Never overwrite the live staging bucket or delete source objects. Record recovery time and missing objects.
5. Assign failure alerts and custodians before scheduling. Keep the source and recovery copies until the owner approves retention and disposal.

## Promotion

The first-month-free implementation uses a shared Dubai calendar window. Keep launch dates unset and the promotion inactive until the owner approves the exact dates and terms. Verify boundary and paid-precedence behavior in isolation before activation.
