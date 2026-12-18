# CYB production release — December 19 evidence update

**NO-GO for December 20 until recovery, configuration and owner approvals are complete.** This is a documentation-only update on a separate evidence branch. The accepted application is `4821014636b2b1d2d380958b18528f46673f990a`. PR #120 remains draft. Preserve the existing staging acceptance and CI results for that source. No production writes, migrations, deploys, DNS changes, payment activation or spending were authorized or performed.

## Evidence status

| Gate | Status | Evidence |
|---|---|---|
| Accepted source | Verified | The diff from 4821014 to the prior PR head 5fc9235 contained only two documentation files. Recheck the executable diff before release. |
| Production baseline | Verified | Render API and web remain at 96cfcd5, auto-deploy off. Public apex and www health both returned application and database OK. www redirected to apex. |
| Database | Verified for current baseline | Internal API Shell read-only inspection on December 18 UTC found 9 completed ledger entries with matching deployed migration file SHA-256 values and positive step counts. Deployed Prisma schema diff reported no difference. All 55 existing indexes were valid and ready. Checkout column and throttle table were absent. |
| Disk | Partial | PostgreSQL logical database size was 9,198,615 bytes at inspection, with 1 GB allocated. Render disk metrics had no data over 12 hours or 7 days. Physical free space, WAL and filesystem overhead remain unknown. Logical size is not free space. |
| Recovery | Blocked | Render Recovery showed a three-day PITR window and one December 15 12:43Z logical export. WAL archive-push success was observed in database logs. Exact earliest/latest restorable instants and a successful current restore remain unverified. No restore or export was started. |
| Historical R2 | Historical only | Owner terminal output showed upload of `database/2026-12-15T12-43Z.dir.tar.enc`, a passed R2 byte check, a verified local restore and passed media checksums. The Render export timestamp aligns with the object name. No independent current object digest or paired media manifest was available. |
| SMTP | Blocked | Production has a port and sender configured, but SMTP host, user and password are absent. No message was sent. |
| Media | Partial | A read-only HEAD of the existing production bucket succeeded. This does not prove upload, delivery or backup integrity. Auto-create is enabled, so startup can create a missing bucket. |
| Security configuration | Partial | Production mode, canonical HTTPS URL, expected origins and session configuration were present. Cookie setting is Lax, no SITE_NAME override was present, and staging publishing/AI QA flags were inactive. Full AI API key absent. These are configuration observations, not live authentication or isolation tests. |
| Rollback | Partial | The locally validated f8b68eb API/web pair uses status-only startup. It requires all 11 migrations, compatible production configuration and separate operational approval. SMTP remains missing. The old 96cfcd5 API runs migrate deploy at startup and must not be restarted as a blind rollback. |

## Email configuration and routing

The accepted API requires SMTP_HOST, SMTP_PORT, SMTP_USER and SMTP_PASSWORD. MAIL_FROM must be an authorized sender. PUBLIC_APP_URL must remain the canonical HTTPS origin. Password signup creates an unverified account and no session. Login and SessionGuard require verification. Verification consumes hashed, expiring tokens and revokes sessions. Password reset tokens expire after 30 minutes and successful reset revokes sessions. Resend and reset endpoints are throttled.

For the existing Gmail contact account, a possible low-volume option is Google SMTP with an eligible app password and two-step verification. Confirm account eligibility and ownership privately. Use smtp.gmail.com with port 465 for implicit TLS or 587 for STARTTLS. Prefer 465 with the existing transport configuration. Use the authenticated Gmail address as sender unless a verified authorized alias and domain authentication are established. A Gmail app password is a credential and must be entered directly into Render's secret configuration after approval. Never paste it into chat or Git. Gmail quotas and deliverability make this a limited-volume option. A dedicated transactional provider could improve delivery monitoring, but requires a separate decision and cost review.

The current production sender uses the getcyb.fit domain. Before choosing that sender, verify authorized sending, SPF, DKIM and DMARC alignment with the selected provider. No DNS records were changed or independently verified. Test inbox delivery, spam placement, verification and reset only after approval. SMTP transport verification alone does not prove inbox delivery.

The accepted production flow uses `/verify-email?token=...` and `/reset-password?token=...`, followed by same-origin API requests through the web rewrite. The staging-only fragment and binding check do not run on the production hostname. Query tokens can appear in edge, browser or analytics logs. Review URL redaction and referrer handling before sending real links. The deployed production revision still creates verified users on signup, so do not assume the candidate's protections are live. Review historical accounts separately without changing them.

References  
- [Google app passwords](https://support.google.com/mail/answer/185833)  
- [Google SMTP settings](https://support.google.com/mail/answer/7104828)  
- [Google sender authentication](https://support.google.com/mail/answer/81126)  
- [Render outbound SMTP limits](https://render.com/docs/outbound-connections)

## Database migration plan

Only after explicit approval and current recovery evidence, recheck the read-only ledger and catalog using the existing API Shell and the [database runbook](../backend/docs/RELEASE-DATABASE-GATE.md). Compare checksums with the accepted Git blobs. Stop on drift, failed or rolled-back entries, an unexpected prefix, invalid indexes, blocking transactions, insufficient disk or an unavailable recovery path. A clean nine-entry prefix leaves only the following suffix.

1. `202611130001_storefront_checkout_key` adds nullable text to Order and a nonconcurrent unique index. ALTER TABLE takes ACCESS EXCLUSIVE and can block reads and writes while held. CREATE INDEX takes a lock that blocks writes. Existing NULL values do not conflict with a standard unique index.
2. `202611220001_api_throttle_buckets` creates the throttle table, primary key and two indexes on the new table. It requires catalog locks and storage. The new API depends on this table for rate limiting and AI request deduplication.

The inspected Order relation was 65,536 bytes. DDL may take seconds on an idle small database, but production lock acquisition can dominate and no production duration was measured. Propose a short lock budget such as 2 seconds and a statement budget such as 60 seconds, subject to owner review and validation that the migration runner actually enforces them. Check concurrent transactions and locks immediately before execution. Do not rely on estimates as a guarantee.

Use the approved pinned checkout and direct connection in a protected runner. Only after the owner approves the exact suffix and window, validate Prisma and run `npm run prisma:migrate` from backend once. This applies every pending migration. On failure stop and inspect the ledger and physical objects privately. Do not retry, reset, push or force-resolve. Verify 11 matching completed checksums, the nullable checkout column, valid ready unique index, throttle columns and all three throttle indexes. Require clean Prisma status before API deployment. Keep the existing API running during compatible additive changes and avoid restarting it.

## Rollback compatibility and procedure

The pinned fallback is `f8b68eb605aa8d091219ea508cdc263805d2e2e7` for both API and web. Its Docker command runs `start-prod.cjs`, which checks migration status and refuses startup with pending work. It does not apply migrations. It therefore cannot start against the current nine-entry production ledger. After the approved eleven-entry state, validate exact schema and configuration compatibility before any cutback. Its email verification and reset use the production query-link flow and require SMTP. Session verification and owner-scoped business selection are present. The fallback has earlier email handling than 4821014, so preserve the accepted pair as the preferred release.

Stripe is disabled by the code constant and guarded endpoints in the candidate and fallback, even though the existing service has a Stripe key configured. Do not activate it. Verify the same code guard and absence of staging exceptions for both exact artifacts. The canonical production origin cannot satisfy the staging-only publishing guard. The current bucket HEAD succeeded, but auto-create is enabled. Review that startup risk before approval and separately approve any configuration change.

On an incident, stop rollout and preserve evidence. Leave the old web in place if web cutover has not occurred. If it has, revert web to the approved compatible f8b68eb build first, then deploy the matching f8b68eb API only after confirming the eleven-entry ledger and compatible configuration. Check health and authentication after each step. Retain additive schema and all writes. Never restart the old 96cfcd5 image as a blind rollback. If the fallback cannot safely start, hold and escalate. Data recovery requires an isolated target and separate approval, with reconciliation of writes since the recovery point.

## Subscription and launch scope

New signups receive INACTIVE ONE_TIME access. Draft saves are available to verified users. Publishing requires ACTIVE ONE_TIME access, except for a staging-only exception tied to the staging origin. Stripe is disabled in the candidate and the activation page directs users to support. An inquiry does not grant access. Existing active owners can publish. A stricter freeze on all new publishing, including existing entitled owners, would require an explicit server-side policy and separate acceptance.

The private free preview lasts seven days and uses deterministic generation. It can be claimed as a draft after signup. It is not a month-long paid entitlement. The accepted code has no monthly activation or renewal flow. The subscription model has a period-end field, but the publish gate accepts only ONE_TIME. A free first calendar month followed by $20 monthly or $246 lifetime would require agreed cohort dates, entitlement rules and expiry, monthly billing and cancellation handling, idempotent reconciliation, UI and tests. Obtain approval before implementation or pricing changes. Full AI design routes can call the provider when a key is configured. The current production key is absent. Preserve that restriction until separate quality and spend approval.

## Security and routing review

Session cookies are HttpOnly, Secure in production, host-only and Lax by default. The global origin guard checks state-changing requests and rejects cookie requests without an origin in production. CORS allows configured origins with credentials. The production API's allowed origins matched the expected CYB hosts, and SITE_NAME was absent. The source scopes selected businesses by owner ID, checks owned media and guards publishing. Existing staging acceptance covers isolated journeys. Live tenant and email delivery checks remain pending approval.

The actual web rewrite places `/api/*` before the catch-all and targets the existing production API. The current catch-all points to `/index.html`. Review the candidate build's `dist` and `app-shell.html` behavior against the live rule before cutover, especially deep links and SEO. Public apex and www health worked. Render displays getcyb.fit for the site. Do not sync render.yaml because its auto-deploy settings differ from the live services. No DNS changes are needed based on current health.

## Remaining owner evidence and approvals

- [ ] Supply the latest R2 database object identity, source and completion UTC timestamps, byte count, SHA-256, paired media manifest and checksum results, effective retention and key custody evidence. Supply a successful isolated restore tied to that exact set and measured duration. If none exists, separately authorize a protected isolated restore and any cost. Do not share keys or signed links.
- [ ] Accept recovery point and recovery time limits against measured recovery. Obtain provider free-space evidence if required for the migration window. Render metrics did not expose it.
- [ ] Select an eligible SMTP sender and securely configure the missing values after approval. Authorize controlled delivery and reset verification. Decide the restricted launch scope and how existing paid owners are handled.
- [ ] Approve the exact release SHA, fallback pair, operator, observation window, lock budget and stop conditions. Authorize merge, the named migrations, API deployment and web deployment separately. Keep payments, DNS, entitlements and paid AI outside this approval.

## Release sequence after approvals

1. Freeze the accepted source. Confirm the PR head differs from 4821014 only under docs. Confirm required checks and branch protections. Approve and merge the pinned PR head only when the evidence gates pass. Record the merge SHA and verify executable equivalence to 4821014.
2. Recheck current recovery, SMTP, production configuration, auto-deploy off, ledger, locks and disk. Confirm no concurrent deploy or pending payment settlement. If anything drifts, hold.
3. With separate approval apply only the reviewed migration suffix once. Verify the full ledger and physical schema before deploying. If already current, skip migration.
4. With separate approval deploy the pinned API SHA to the existing service. Check status-only startup, health and compatibility with the old web. Then separately approve and deploy the matching web SHA. Leave DNS and payment settings unchanged.
5. With approved synthetic accounts, check signup, real inbox confirmation, login, reset, session revocation, merchant isolation, draft saving, publishing restrictions, media read and public routes. Confirm Stripe remains disabled and no paid AI calls occur. Stop on any failure.
6. Observe for an owner-approved 30-minute window. Monitor API errors, mail failures, database locks, storage and latency. Use the rollback procedure if needed. Record deploy IDs, timestamps and final decision.

## Estimated remaining work

Allow 30–90 minutes for SMTP configuration and controlled delivery verification after access, 1–3 hours for current recovery evidence and review after the owner can access R2, and 2–4 hours for the approved migration, rollout and observation. These are planning estimates. Restore duration and provider delays remain unknown. Monthly billing and a timed free-month entitlement are separate development work and are outside this release plan.

---

## Earlier December 18 release assessment

The following records the earlier assessment. The December 19 findings above supersede its operational status.

# CYB · December 20, 2026 production decision

**HOLD for production. Staging accepted.** Prepared December 18 UTC for draft PR [#120](https://github.com/nuulf26-glitch/your-business/pull/120). December 20 is the target. No production action is authorized by this document. Complete evidence by December 19. If a required decision is missing at the change window, postpone. All times below are UTC.

## Single owner approval checklist

Record the reviewer, timestamp, decision and private evidence reference on each line in the change record. Keep sensitive evidence outside GitHub. Each approval applies only to the stated action, revision and window.

| Decision | Evidence and action required | Owner record |
|---|---|---|
| 1 · Recovery | Supply the latest successful encrypted PostgreSQL 16 backup and paired media manifest. Record source, UTC time, object versions, sizes, SHA-256, retention, independent key custody and restore verification. Capture Render’s earliest/latest recovery points and export inventory. Approve maximum data loss and downtime, and compare both with measured recovery results. No production recovery evidence was available to this review. | □ Evidence accepted · reference ___ · RPO ___ · RTO ___ |
| 2 · Database | Use the read-only procedure below. Record the exact ledger prefix, catalog checks, disk headroom, lock budget and migration operator. If fully current, skip writes. Otherwise separately approve only the named missing suffix after recovery and rollback sign-off. | □ Verified ___ of 11 · □ skip or □ authorize only ___ · window ___ |
| 3 · Subscription activation | Decide whether the release can serve existing entitled owners and new draft-only accounts. New registrations start inactive. Publishing needs active one-time access. Support contact is available, but the only activation write found is gated by disabled Stripe. Require a verified, authorized support process with payment evidence, duplicate prevention, revocation and refund handling before offering new paid activation. If self-service sales are required, hold. Never use the staging exception in production. | □ Accept restricted scope ___ or □ hold paid launch · support owner ___ |
| 4 · AI acceptance | The [14-site review](qa/ai-builder/review-20261217/review1.md) and [12-site review](qa/ai-builder/review-20261217/review2.md) both recommend hold. Generic branding and unavailable booking promises remain material risks. The pinned model is `gpt-5.4-mini-2026-03-17`. Synthetic CI passed. The [9.5/10 target](qa/ai-builder/acceptance.md) remains unverified for the pinned release. Accept documented limitations explicitly or defer. Any live evaluation or incremental usage budget requires separate approval. | □ Accept limits ___ or □ defer · permitted spend ___ |
| 5 · Rollback | Name the incident lead, approve stop conditions, and supply a rehearsed fallback API and web pair compatible with the resulting schema and mandatory verification. Include restore destination, recovery owner and cutback authority. Current live API startup runs migrations. No safe API rollback pair has been demonstrated. | □ Fallback pair ___ · evidence ___ · rollback authority ___ |
| 6 · Release | Sign off the production delta and configuration below. Specify target commit, maintenance window, operator, observer and escalation contact. Authorize PR merge and the two production deployments separately. Keep automatic deployment off. DNS, Stripe and spending remain outside this authorization. | □ Merge PR #120 ___ · □ deploy API then web ___ · UTC start/end ___ · operator ___ |

## Frozen evidence

| Item | Verified on December 18 UTC |
|---|---|
| Accepted source | `4821014636b2b1d2d380958b18528f46673f990a` · Git tree `6c40d828641d1b29a7f01bc926d4aba164ffe87f`. Subsequent release documentation must have zero differences outside `docs/`. |
| Production baseline | Both services live on `96cfcd5f7881208ec9870b21482e4bc93602bff4` from `codex/cyb-render-integration-20261109`. Auto-deploy off. Live API `dep-dbt1n2m7bikc73flct4g`, web `dep-dbt1n2m7bikc73flctgg`. Capture again at cutover. |
| Release delta | The observed main tip `439ee35bc298d14f48c011b83b9ddb4b53f17042` is an ancestor of the candidate. The live production commit is on a divergent branch. Review the production-to-candidate tree diff (334 files before final docs), especially authentication, media, SEO, activation and deployment configuration. A main merge alone will not update these services. |
| Existing checks | [Backend](https://github.com/nuulf26-glitch/your-business/actions/runs/50386313661), [browser](https://github.com/nuulf26-glitch/your-business/actions/runs/50386313644), [isolated AI](https://github.com/nuulf26-glitch/your-business/actions/runs/50386313675) and [synthetic recovery](https://github.com/nuulf26-glitch/your-business/actions/runs/50386313667) passed. [Staging evidence](CYB-V1-FINAL-LAUNCH-READINESS-2026-11-28.md) records final acceptance. No staging reruns are required for documentation alone. |
| Production observations | Existing public and Render web roots and media liveness returned HTTP 200. Direct and proxied API health both reported application and database OK. Render reported the Frankfurt PostgreSQL 16 instance available with a 1 GB disk. Free space and recovery coverage remain unknown. |
| Routing | The candidate web build produces `dist`. A local production-mode build generated an indexable homepage, sitemap, robots file and noindex app shell. Verify the live build inputs `CONTEXT=production`, `URL=https://getcyb.fit` if indexing is approved. Verify `VITE_CUSTOM_BACKEND_URL=/`, API rewrite before fallback, SPA deep links and correct public metadata. The blueprint fallback references `index.html` while the build also emits `app-shell.html`. Inspect the actual Render rules before approval. |
| API configuration | Confirm the existing production database binding, media endpoint and storage, canonical HTTPS app URL, frontend origin, secure cookie behavior, sender and SMTP configuration, approved AI model and budget. Verify QA and test publishing overrides are absent or disabled. Render exposes key names only. The production flow posts directly through the configured API base and uses the original query-based link. The digest check and fragment handling are specific to staging. Review redaction in production edge, browser analytics and application logs before sending any confirmation. Use a controlled production smoke account after approval. |

### Evidence to attach privately

Use one change record. Include the UTC window, operator, incident lead, owner signatures, approved commit and fallback pair, backup job and restore report references, paired media snapshot, migration comparison and timing estimate. Retain a before/after list of active entitlements by aggregate count only. Check for unverified legacy owners who may need the resend path. Keep personal records, credentials and confirmation URLs out of tickets and Git.

The production database connector exposes no internal shell or native recovery inventory here. The repository recovery workflow tests a disposable database. No production archive or recovery window was established by that workflow. If a restore rehearsal, extra storage or model evaluation would cost money, obtain specific approval first.

## Exact release sequence

1. **December 19 — freeze.** Record PR head and main SHA, required check results, production deploy IDs and the operator and observer. Review downstream merge triggers. Keep existing services and domains. Do not sync `render.yaml` because its auto-deploy settings differ from observed production. Resolve all six decisions above before executing changes.
2. **Verify recovery and database state.** Use the [recovery procedure](../backend/docs/POSTGRES-DISASTER-RECOVERY.md) and [key custody controls](../backend/docs/BACKUP-KEY-CUSTODY.md). Match the protected media copy to the same recovery point. A synthetic restore test cannot establish production recoverability. Obtain independent evidence of a successful restore to an isolated destination. Never restore over the live database.
3. **After merge approval**, mark the draft ready, satisfy repository reviews and checks, and merge only the approved head. Record the resulting full SHA. Prefer deploying the exact accepted SHA above from the linked repository. If policy requires a merge SHA, first prove equivalence and explicitly approve that SHA for both services. In a checkout containing both commits, run the following with RELEASE_SHA set to the proposed immutable revision.

    ```sh
    git diff --exit-code 4821014636b2b1d2d380958b18528f46673f990a "$RELEASE_SHA" -- . ':(exclude)docs/**'
    git diff --stat 96cfcd5f7881208ec9870b21482e4bc93602bff4 "$RELEASE_SHA"
    ```

    Stop on any executable difference, missing review, unapproved trigger or unavailable commit. Confirm Render can select that exact commit for both existing services before touching the database. Do not deploy the latest branch tip or force-push the production branch.
4. **December 20 — enter the approved window.** Confirm the freeze, baseline health and recovery freshness. Check for concurrent deploys, long transactions, blocking locks and free space. Repeat the read-only ledger comparison below. Check for in-flight platform payments and pending provider callbacks before replacing the live payment path with a Stripe-disabled build. Resolve or explicitly defer the release if any settlement is at risk. Use the agreed write pause if required. Stop on any unexpected drift.
5. **Only if separately authorized and pending**, use one operator, the pinned release checkout and locked backend dependencies with the approved direct production connection in a protected runner. From `backend/` run `npm ci` and `npm run prisma:validate`, then `npm run prisma:migrate` exactly once. The command applies every pending migration. Require an exact match with the approved suffix immediately beforehand. Stop on error without retry, reset, schema push or forced resolution. If already current, omit the migration command. In either case require all eleven matching entries, valid physical objects and clean `npx --no-install prisma migrate status` from the candidate checkout.
6. **Deploy the existing API first.** On `cyb-production-api-uzsq` use Render’s specific-commit deployment for the approved SHA. Confirm Docker context `backend`, no command override or pre-deploy migration, and status-only startup. Require the correct live SHA, clean migration log, and direct and proxied `/api/v1/health` responses with both fields OK. Check compatibility with the existing web client. Stop before web cutover on failure.
7. **Deploy the existing frontend.** On `cyb-production-web-uzsq` select the identical SHA. Verify the live API and web commit IDs, HTTPS, public pages, deep links, API proxy, cookie scope and metadata. Leave the existing media service, database, DNS and Stripe unchanged.
8. **Verify production before announcing.** Use approved synthetic records only. Verify confirmation, verified login, unverified denial, logout, owner isolation, entitlement enforcement and public rendering. Confirm no real payment or billable provider action is triggered. Observe errors, latency, locks, storage, mail failures and duplicate orders against the pre-release baseline. Proposed observation window is 30 minutes subject to owner approval. Record deployment IDs, UTC times and go/hold decision. Close the change only after sign-off.

## Database evidence and stop conditions

Render’s external SQL connector was blocked by the empty allowlist. Keep it closed. No alternate database connection, public allowlist exception or new job is needed. Use an authorized internal session on the existing production API with the [read-only inspection block](../backend/docs/RELEASE-DATABASE-GATE.md). Keep raw results private. Record only reviewed counts, drift, index validity and the evidence reference. Compare against this manifest from the accepted Git blobs, even if the running image reports clean status.

| Migration in order | SHA-256 of migration.sql |
|---|---|
| `202610250001_init` | `df20338482a26c8d9f3331a7abeeeb25fdddb32cdc2fc541559ae34a79b5a96c` |
| `202610260001_signup_profile` | `df5b0a517fe0e37bb3ebe7ac6e3c490c720d75021a9082328f4cbae6caaf494d` |
| `202610260002_business_records` | `a9b2b05bba61f08d87a810dccc14449d6af65d527c6df4ec74459daf66bd6407` |
| `202610260003_legacy_business_record_paths` | `9a77e368a5640afcfee852833c9d5d303f4d16615fb58d8a099025d5eac4489f` |
| `20261029110000_media_assets` | `571a64ec3c1fa85f939c09e98bd40b08ea01c6e58c9ac7b8ecd8b616020488c4` |
| `202610310001_terms_consent` | `0b0eec5786c54fee282dd47ec583b7829e48ef4b576320fa4fdd6d6c42e784e2` |
| `202610310002_google_identity` | `a10d0c850cbcd89019cfe0b041dd55c3a9cb518d0aee1ccc6c54c0c628e01459` |
| `202611010001_trial_previews` | `0334f31509c4f99b9bc02d8bc4525dd45f85cdd189149915502809c1a42ae112` |
| `202611020001_remove_subscription_trial_defaults` | `e451d0b52842ca3f65339d83cdc401593ef0d6b39a309e4e7f12d756b73171a4` |
| `202611130001_storefront_checkout_key` | `856e7448f116240be67b1fd614ab29b686952cd7f8bf27512d00f88ce02717da` |
| `202611220001_api_throttle_buckets` | `79c932ce494654943bce548a97f1890558daa1cb60903ed3b1940b56061335ae` |

The first nine migration files are identical in both images. Require one completed row per applied entry, positive step count, exact checksum and no unresolved failure. A clean nine-row prefix leaves checkout and throttling pending. A clean ten-row prefix leaves only throttling. Eleven clean rows require no migration. Stop for any other state, rollback history needing review, partial objects or mismatch.

The checkout migration adds nullable text `Order.checkoutKey` and unique index `Order_checkoutKey_key`. The nonconcurrent index and table change can block writes. The throttle migration adds `ApiThrottleBucket` with text primary key `id`, integer `totalHits`, required timestamps `expiresAt` and `updatedAt`, nullable timestamp `blockedUntil` and two secondary indexes on the expiry and blocking timestamps. Require valid, ready indexes and matching definitions. Inspect the actual schema even when the ledger matches.

## Failure and rollback

Stop the rollout immediately for a migration error, wrong commit, broken authentication, tenant data exposure, duplicate orders, lost writes, disabled security control or material health regression. Preserve evidence without secrets. Pause affected writes through approved operational controls. Escalate to the incident lead.

- Before web cutover, leave the old web deployment in place. After web cutover, revert the web first if the previous client is compatible. Verify health after each change.
- For an API failure use only the explicitly approved and rehearsed fallback. The pre-release production image invokes `prisma migrate deploy` before Node. Do not restart it as a blind rollback. Earlier diagnostic builds and the previously unverified authentication build are unsuitable defaults. Keep additive schema in place.
- If no safe fallback exists, hold the release. For suspected corruption obtain separate approval for isolated restoration, reconciliation of writes since the recovery point and a controlled switch. Never drop columns, reset production or silently replay orders. Recheck health, authentication and tenant isolation before reopening.
