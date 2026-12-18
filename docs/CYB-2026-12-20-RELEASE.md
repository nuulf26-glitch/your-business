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
