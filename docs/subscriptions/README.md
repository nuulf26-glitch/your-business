# CYB subscription security review

Development branch only. Base application 4821014 and staging evidence 5fc9235 remain unchanged. Do not merge into the accepted candidate, deploy, or enable billing or SMTP from these instructions.

## Access policy

| CYB_ACCESS_MODE | Result |
| --- | --- |
| PAID_ONLY | Verified owners with active lifetime or unexpired monthly access only |
| LAUNCH | Paid access plus a shared promotion when both dates validate |
| Absent, invalid, or missing dates in launch mode | Paid access only, with a startup warning |
| STAGING_TEST | Only outside production, the pre-existing restricted staging exception can allow publishing. No commerce grant |

Set CYB_LAUNCH_START and CYB_LAUNCH_END on all API instances in Asia/Dubai ISO seconds with the +04:00 offset. The end must equal one calendar month after the start at the same wall time, clamped to the last valid day. The start is inclusive and the end exclusive. Removing configuration never grants access. A configuration mistake can deny the promotion. Monitor the warning, verify the time on each instance and retain deployment configuration history for derived transitions.

The session guard requires a confirmed account. Public actions resolve the published site's database owner. The subscription owner key was already unique in the release candidate. Migration 002 checks the live index, and the commerce check rejects ambiguous results. Paid ONE_TIME wins, followed by active MONTHLY before its boundary, then promotional access. No individual trial, automatic enrollment, sales commission, Stripe enablement or AI expansion.

Publishing and republishing, CMS publication, checkout, pickup, manual orders and public and manual appointments require access. Checkout and booking transactions recheck before creating records, including after inventory or slot waits. An identical checkout replay returns its existing result. Draft restoration does not publish. Closed bookings, pickups and orders require access to reopen. Expiration leaves the site visible, including dynamic content. Existing commitments, fulfillment, eligible refunds, rescheduling, records and dashboard access remain available.

## Data protection and rollout

Apply the three additive migrations in order using Prisma migrate deploy before starting new application code. Generate the matching client during the build.

1. 202612190001_launch_access adds cancellation state and before/after subscription audit logging.
2. 202612190002_subscription_controls verifies uniqueness, revokes public audit privileges and creates the persistent notice queue.
3. 202612190003_entitlement_source adds a nullable unique payment reference for refund attribution. Existing purchases retain null and remain valid.

Rehearsed both a clean install and upgrade from 4821014 with a synthetic lifetime owner and published site. Verified unchanged entitlement, website data, no fabricated historical audit events and a legacy-column update that wrote an audit record. If the uniqueness check fails, stop and investigate duplicates without choosing or deleting a subscription. Before a future rollout, back up and test restore. Prefer PAID_ONLY to disable the promotion. Preserve all additive tables and columns on application rollback. Old code cannot enforce monthly restrictions, so suspend new commerce writes before reverting and reconcile new billing data before reopening. Never revert to the earlier fail-open revision as a security fix.

Export uses the selected owner and business in a repeatable-read transaction. It projects approved fields, excludes raw provider configuration, legacy paths and token hashes, and returns a JSON summary. Limit 2,000 rows and 4 MiB with a preflight size check, ten-second transaction and three requests per minute. The download contains customer information. Merchants must store it securely. Free text remains user-authored and should never contain credentials. Larger exports require individual reports or support.

No audit API exists. The trigger records database changes, not a per-account row for elapsed time. Use a separate migration owner. Give the runtime only required table permissions, audit insert and sequence use for the trigger, no audit update, delete or read. Restrict read access to authorized reviewers. Verify actual role grants before release. Decide retention and legal holds for audit records, receipts, notice history and backups before enabling any purge. No automatic audit purge was added.

## Mock provider and notifications

BillingProvider defines consent, creation, signed webhook verification, reconciliation, cancellation and refunds. MockBilling only runs in tests and has no public activation endpoint. It checks USD 20 monthly or USD 246 lifetime, consent, tenant, verification, signed timestamp and server-created references. Serial transactions retry conflicts. Unique captures and a previous-payment check protect against repeat and superseded settlements. A failed reference cannot later grant access. A new attempt requires a new intent. Stale signatures over five minutes or intents older than 24 hours are rejected. These are simulator policies. Cancellations preserve the paid period. A refund of an earlier payment cannot revoke a newer grant.

The review screen takes no payments. History shows up to 50 completed or refunded references. No hosted receipt provider is connected. Before billing, approve the provider, terms version, mandate, taxes, renewal anchor, grace periods, disputes, cancellation, refund and delayed-payment rules. Implement provider-specific raw signature verification and key rotation, environment/account checks, independent settlement retrieval, durable webhook inbox, idempotent outbound operations, provider cancellation and refund sync, receipts and reconciliation alerts. Test concurrent settlements and reversals in the approved sandbox. Never expose the simulator.

LaunchNotice uses an owner, deadline and day key. A worker tick backfills eligible 7, 3 and 1 day reminders, checks paid status again, claims up to 100 due rows, and records mock delivery atomically. Five attempts maximum with exponential backoff, within the 24-hour window and before expiry. UTC conversion is explicit even on a Dubai database host. Run a test tick with NODE_ENV=test and a loopback cyb_e2e database using node scripts/mock-launch-notices.cjs from backend after building. No scheduler or SMTP service is deployed. Approve copy, SMTP and schedule. Add monitoring, provider-level idempotency, throughput validation and dead-letter review before real delivery.

## Isolated verification

- Frontend and backend builds, 336 Jest tests with PostgreSQL and 62 Node tests using node --test --test-force-exit tests/*.test.*. The Node flag closes a retained website API test handle.
- From backend after building and migrating a disposable local cluster, run NODE_ENV=test DATABASE_URL=postgresql://localuser@127.0.0.1:55432/postgres node test/launch.integration.cjs. The script also permits the repository's disposable GitHub Actions database. It covers signup, publishing, COD, bookings, blocked alternate paths, exports, isolation, concurrent settlement, refund attribution, renewal, cancellation, shared boundaries, reactivation and notification retries.
- Isolated Playwright real-backend.spec.js exercised authentication, editor persistence, catalog, bookings, CRM, COD checkout, fulfillment and mobile views with synthetic merchants. Browser subscription screenshots use mocked API responses. Run Vite on loopback port 5173 and node scripts/subscription-screens.mjs with CHROMIUM_PATH pointing to Chromium.
- [Desktop launch](1440.png) · [Tablet monthly](820.png) · [Cancellation](cancel.png) · [Mobile expiration](390.png)

Ready for development review only. Live provider behavior, email delivery, production grants, live load and production infrastructure remain unverified. Confirm the launch window, public site policy, commercial and retention decisions, and approve separate staging and production gates.
