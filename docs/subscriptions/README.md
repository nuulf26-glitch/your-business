# CYB launch access

Development only. The branch includes accepted application 4821014 and evidence commit 5fc9235 unchanged. Keep this change separate from the accepted staging environment. Nothing here authorizes deployment, payment traffic or email delivery.

## Release controls

Apply backend/prisma/migrations/202612190001_launch_access/migration.sql with Prisma migrate deploy before the new application starts. Regenerate the Prisma client. This adds a cancellation flag with a false default and a PostgreSQL trigger logging subscription inserts and updates with before and after values. It does not rewrite paid plans. Derived launch access and time-based expiry do not mutate account rows. Retain deployment configuration history for those transitions. Restrict audit table privileges and decide retention before release. Roll back application code first and retain additive schema and history.

Set CYB_LAUNCH_START and optionally CYB_LAUNCH_END on every API instance. Use ISO local seconds with the Asia/Dubai offset, in the form YYYY-MM-DDTHH:mm:ss+04:00. The end must equal the same wall time one calendar month later, clamped to the final valid day. Start is inclusive and end exclusive. Invalid configuration rejects startup. Both unset preserve pre-rollout commerce behavior and grant no promotion. **Never remove these values after launch** because unconfigured installations skip the new commerce gate. Require configuration validation and monitoring in release automation before enabling the promotion. Confirm the launch instant and end-of-month policy with the owner.

With launch configured, access checks use the session owner or published site's database owner. No client controls the date, plan, or payment amount. Verified active ONE_TIME takes precedence, followed by active MONTHLY through its exclusive period end, then the shared offer. Publishing, CMS publication, checkout, pickup and appointments require access. An identical order replay can still retrieve the existing result. Published sites remain visible, including dynamic content. Drafts, fulfillment, cancellations, exports and existing payment obligations remain accessible. The JSON export covers the selected site's current website, products, customers, orders and selected business records. It excludes provider configuration and internal token hashes. Plan streaming and size limits for very large merchants.

## Payment and messaging boundaries

USD 20 monthly and USD 246 lifetime are review choices. No checkout or automatic enrollment occurs. Cancellation records a local end-of-period flag. Payment history shows the latest 50 completed or refunded references. No hosted receipt provider is connected. Stripe remains disabled. Merchant gateways, COD, zero commission and AI restrictions are unchanged.

The test-only mock accepts signed raw bytes for server-created pending references. It checks timestamp, amount, currency, consent, verified ownership and renewal boundary in a serializable transaction. Unique order and capture IDs prevent duplicate credit. No HTTP activation endpoint exists. Before enabling billing, approve a provider, consent language, recurring mandate, tax, refund and failed-payment rules. Implement provider-specific signature verification, environment and account binding, independent settlement lookup, durable event deduplication, retry and reconciliation, provider cancellation sync, disputes and receipts. Test delayed and out-of-order events and concurrent upgrades in a sandbox. Never expose the mock adapter.

Mock delivery takes a supplied in-memory outbox with per-user and per-deadline keys at 7, 3 and 1 days. Approve SMTP, message copy and scheduling before connecting a durable notification worker. No scheduled or outgoing mail runs here.

## Isolated verification

- Frontend and backend production builds passed locally.
- All 330 Jest tests passed with the two database switches CYB_TEST_BYOG_DB and CYB_TEST_THROTTLE_DB set to 1 on local cyb_e2e.
- All 62 Node tests passed with node --test --test-force-exit tests/*.test.*. The website API test otherwise held the process open after its assertions.
- After building backend and migrating a disposable local PostgreSQL database, run NODE_ENV=test DATABASE_URL=postgresql://localuser@127.0.0.1:55432/postgres node test/launch.integration.cjs from backend. It writes synthetic records only on that exact local URL. Passed signup in three periods, publish and republish, checkout and COD, public booking, shared expiry, cross-owner denial, export preservation, monthly renewal and cancellation, lifetime restoration, audit, duplicate capture and signed replay checks.
- Run Vite locally on port 5173 and node scripts/subscription-screens.mjs with CHROMIUM_PATH pointing to Chromium. Browser fixtures mock the subscription API. These are UI checks, separate from database controller tests.

[Desktop launch](1440.png) · [Tablet monthly](820.png) · [Mobile expired](390.png)

## Readiness

Ready for development review. Production remains blocked pending owner decisions, release controls, approved provider integration, notification scheduling, legal review of revised terms and isolated end-to-end QA. Estimate 5–10 engineering days for one provider and 2–4 for notifications, rollout checks and QA, excluding approvals and provider onboarding. Re-estimate after provider selection.
