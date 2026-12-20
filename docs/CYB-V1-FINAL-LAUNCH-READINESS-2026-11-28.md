# CYB V1 staging acceptance and historical evidence

**Owner accepted staging.** Use the [December 20 production checklist and release sequence](CYB-2026-12-20-RELEASE.md) for all current decisions. The earlier holds and deployment proposals below describe prior revisions only.

## PR #120 corrective staging rollout · 18 December 2026 UTC

**Email verification passed on staging. Launch remains on hold.** Both services now run 4821014 after removing temporary diagnostics. Earlier runs below are historical. No production changes.

- [x] Diagnostic deployment c1cbbc8 recorded the controlled invalid callback and unverified logins. The inbox holder reported success for both 11:38 UTC messages. Neither real callback appeared in the service logs. No evidence of a failed database commit was observed.
- [x] The new staging flow looks up a digest through the login proxy and requires a matching pending record on the direct API. The API consumes the original token in a transaction, then checks the normalized email and owner ID after commit. Verification secrets stay in the browser fragment until consumed and are omitted from diagnostics.
- [x] GitHub Actions passed on 1b9d6ed. Local backend tests 328/328, Node tests 49/49, four focused browser tests, builds and lint passed. Two isolated browser sessions completed verification, database readback, login and dashboard ownership checks. The isolated merchant journey also passed.
- [x] All 11 migrations current. Staging rejected both invalid controls. All 78 storefront home loads and 24 anonymous access checks passed.
- [x] The staging mail server accepted both new submissions at 11:51 UTC.
- [x] Both messages reached their intended recipients. H completed at 11:55 UTC. A’s message was still unused and completed at 12:00 UTC. Each produced a matched lookup, commit, readback, session cookie and authenticated owner. Direct and proxied identities matched. Earlier missing callbacks cannot be attributed to a specific client or provider.
- [x] Both directions passed all 24 foreign-selector read checks and denied foreign product updates. Booking creation, Dubai timezone conversion, rescheduling, cancellation and slot reuse passed. CRM conversion, deduplication, tags, filtering, deal persistence and task history passed.
- [x] H loaded nine private screens at three viewport sizes. All 27 checks passed. The CMS entry was saved and published.
- [x] The owner authorized H alone for up to 30 minutes. H published, edited and republished. A remained denied. Public CMS, storefront, product, cart, checkout and COD confirmation passed at 1440 × 900, 768 × 1024 and 390 × 844 in Chromium. All three retries returned the original order. Each order reduced stock once and produced the expected customer.
- [x] A could neither read nor change H’s three orders. The order list for A remained empty. A synthetic COD payment recorded twice counted once. Shipment, refund and zero net revenue were verified. No live payment provider was used.
- [x] Public booking, rescheduling, cancellation and slot availability passed. A synthetic inquiry reached H. The three owner-created bookings were confirmed cancelled after reload at the expected Dubai-adjusted time. The desktop cancellation required a follow-up check.
- [x] The test storefront was unpublished and confirmed private. Publishing access was disabled at 21:06 UTC within six minutes of enabling it. Both accounts then received 403. No subscription or DNS changes were made.
- [x] Removed temporary staging traces and replaced their tests with a mail privacy regression. All 327 backend tests passed locally.
- [x] All four CI workflows passed. Render API dep-dciq05avcj2c73c6irf0 and web dep-dcipv4k9v7es73c5iau0 reported the same 4821014 revision. The API found all 11 migrations current. Direct and proxied health checks passed. The external database allowlist remains closed.
- [x] Both synthetic accounts completed password recovery by email after the temporary workspace sessions expired. Both returned verified, distinct owner records with Secure, HttpOnly cookies on the final deployment. All 48 bidirectional selector checks passed again. Cross-merchant lead and product modifications were denied.
- [x] Both accounts passed nine authenticated page checks at three viewport sizes each (54/54). No horizontal overflow or uncaught page exceptions were observed. Logout removed each cookie, the previous sessions received 401 from identity and private product reads, and both owners signed in again.

These results cover staging only. Production migration inspection, real payment providers and production release approval remain outside the scope of this run.

---

**Historical record begins here.** Superseded items below are retained for traceability.

## PR #120 diagnostic retest · 18 December 2026, 11:26 UTC

**NO-GO.** Staging remains on f8b68eb. Diagnostic revision c1cbbc8 passed all four GitHub checks and remains undeployed pending a confirmed cause. Fixed-label staging diagnostics expire on 20 December 2026 at 00:00 UTC.

- [x] Staging frontend to API CORS and proxied health passed. The callback forwarded a synthetic invalid input unchanged and received the expected rejection without a redirect or session.
- [x] Local backend 328/328 and Node 49/49 passed. Isolated browser tests passed through email confirmation, cookie ownership, publishing, checkout, COD, bookings, CRM and merchant separation.
- [x] Staging public storefronts 78/78 and anonymous access denials 24/24 passed.
- [x] The owner confirmed both 11:18 UTC messages arrived, matched the staging hostname and callback path, and displayed “Email verified.”
- [ ] At 11:33 UTC both new browser sessions received no cookies. Uncached direct and proxied login requests agreed on each distinct account ID and email, and both returned unverified without redirects. Render provided no matching events, including for a known test callback. Log absence is inconclusive.
- [ ] Correlate callback execution and database state before deployment. Keep authenticated staging checks open.

## PR #120 verification retest · 18 December 2026, 11:03 UTC

**NO-GO.** Both staging services report `f8b68eb605aa8d091219ea508cdc263805d2e2e7` live. The owner reported success on both new confirmation links. The API still returned emailVerified false for each alias with no session cookie. No corresponding email_verification_committed or email_verification_readback_failed event was observed in the staging API logs. Confirmation on this database remains unproven.

- [x] GitHub Actions passed backend CI (50279983282), frontend visual QA (50279983250), isolated AI QA (50279983256) and backup regression (50279983288).
- [x] Local backend 326/326, Node 49/49, targeted Chromium 22/22. The Node runner used --test-force-exit because an open handle remained after assertions.
- [x] Local isolated PostgreSQL and captured mail confirmed distinct aliases, persisted verification, protected the other owner, rejected replay and checked HttpOnly session ownership. Browser confirmation reached the right dashboard at 768 and 390 pixels.
- [x] Local real API and Chromium covered editor and publishing, bookings, CRM, merchant isolation, checkout retries, inventory and COD. Synthetic paid-plan fixtures were confined to the disposable local database.
- [x] API dep-dcih3sjl550s738uao40 and web dep-dcih4gnlot8c73ap3jd0 passed direct and proxied health checks. Startup found 11 migrations current. Served frontend chunks contain both new checks. Anonymous dashboard redirects and invalid link rejection passed at 390, 768 and 1440 pixels.
- [ ] Trace the newest A and H emails to the staging API and match confirmation with a fresh cookie-backed login. Preserve the verification requirement.
- [ ] Inspect staging metadata from an existing authorized internal shell using a read-only transaction. External database access remains closed. The local metadata rehearsal matched all 11 checksums and three expected indexes.
- [ ] Complete both authenticated staging journeys, including every outstanding gate below. Isolated tests cannot substitute for staging.

## Earlier staging run on 2b51174

## PR #120 staging observations · 18 December 2026 UTC

**NO-GO.** Both services are live. Email confirmation and the login API disagree. The owner saw “Email verified” on staging for both Gmail aliases after resending. Fresh Chromium logins through the web proxy and direct staging API logins still returned HTTP 201 with emailVerified false for both accounts. Neither browser received a cookie. Both landed on /verify-email. The cause remains unknown.

- [x] Render reported commit `2b511744a18feb5055da071e57d8e901f393df5e` live on getcyb-staging-api (`dep-dcigqqbncjis73b62c1g`) and getcyb-staging-web (`dep-dcigrrmk1f9s73avhf30`).
- [x] Direct and frontend-proxied /api/v1/health returned status and database ok. API startup reported 11 migrations current and no migration changes. Registration and inquiry writes succeeded.
- [ ] Independently compare migration checksums, checkoutKey and throttle table indexes against the release. The existing database allowlist blocks the read-only SQL connector. Networking unchanged.
- [x] Registered A on desktop and H on mobile. Distinct account IDs, both verification sends acknowledged. Owner confirmed receipt and staging confirmation screens. Resend accepted for both.
- [ ] Require a verified login, session cookie, dashboard access and correct business ownership for each alias. Trace confirmation and login against the same staging database and user IDs before repeating. Keep tokens and credentials private.
- [x] Chromium at 1440×900, 768×1024 and 390×844 loaded the 26 existing synthetic storefronts cyb-qa-145a299b-01 through -26 at every size. All 78 home loads returned HTTP 200 with rendered content, zero horizontal overflow and no uncaught page errors. All product lists were empty.
- [x] At each size, opened About on fixture 01 and submitted a synthetic inquiry with HTTP 201 and a visible receipt. Checked empty checkout, protected dashboard redirect and invalid verification link handling.
- [x] All 24 private read paths in src/stagingIsolationMatrix.js returned 401 for an anonymous browser. Six local checkout-provider and isolation helper tests passed.
- [ ] Test authorized draft editing, publish, CMS, public rendering and republish under a valid existing entitlement.
- [ ] Test populated cart, checkout, COD confirmation, retries, inventory and order visibility. Keep Stripe disabled.
- [ ] Check booking creation, Dubai time, rescheduling, cancellation and slot reuse.
- [ ] Verify CRM lead conversion, inquiry visibility and persistence. Test private reads and writes in both directions between A and H.
- [ ] Repeat authenticated journeys on desktop, tablet and mobile. Public tests alone cannot clear these gates.

No merge, production deployment, DNS change, Stripe activation or new infrastructure. No paid tests initiated.

## Historical PR #112 review

**Candidate:** `codex/cyb-v1-final-rc-20261128`  
**Reviewed candidate code commit:** `9558fd0b09376c969ef4f7343cb2f6aa97adc689` on Draft PR #112. The PR remains open, draft, and unmerged.  
**Status:** Not launch-ready. Authenticated release checks and several provider/operations gates remain.

## Candidate contents

This branch is based on the integrated V1 candidate and includes the accepted V1 areas: authentication, AI website creation and editing, templates and publishing, uploads, e-commerce, CRM, essential analytics, dashboard, merchant isolation, CMS/blogs, and bookings. Marketing automation, advanced inbox, courses, advanced AI automation, advanced reporting, community, and memberships remain out of scope.

The latest code fixes booking validation and timezone handling, the PostgreSQL advisory-lock result that caused reschedule failures, CRM async form feedback, cancelled-order analytics, and AI-generated placeholder copy. It adds booking lifecycle and cross-feature/API-browser regression coverage, restores the complete API routes source, and masks randomly generated ephemeral test credentials in CI.

## Verification evidence

### Automated

- PR #111 backend CI: success; 248 passed, 1 suite and 1 test skipped; backend build passed.
- PR #111 isolated API E2E: success against disposable PostgreSQL; included booking create/reschedule/cancel, publishing and public rendering, public CMS, COD checkout/refund/cancel analytics, CRM, and bidirectional merchant access tests.
- PR #111 Chromium QA: success; 115/115 checks across four viewport sizes. Frontend build, lint, and website setup regressions passed.
- Local verification on this candidate: frontend build and ESLint passed after stabilizing checkout shipping-zone memoization; targeted checkout/payment Node tests passed 3/3; Prisma schema validation passed; backend build passed; 247 backend tests passed and 2 suites were skipped because no database test URL was configured. `git diff --check` passed.
- Full dependency audits reported zero vulnerabilities for both the frontend and backend dependency trees.
- Synthetic encrypted PostgreSQL backup/restore, integrity, tamper, and truncation tests passed in the inherited recovery workflow. These do not prove recoverability of existing customer data or provider-managed backups.

### Staging and production observations

- Render read-only deploy history shows staging API live at `6c0bdc5dcbf7d835bfb5543405a03eb8e802f094` and staging web live at `689db1e13a70659506556704531df8c3ee019bd1`. Auto-deploy is disabled. The reviewed candidate updates through `9558fd0b09376c969ef4f7343cb2f6aa97adc689` are not deployed to staging.
- Staging API health returned `status: ok` and `database: ok`; the MinIO liveness endpoint returned HTTP 200.
- Authenticated staging UI checks used two separate disposable merchants. Merchant A's published storefront rendered publicly without authentication, including synthetic images and video fixtures. Its `Blog Posts` collection and a published synthetic article also rendered publicly, with metadata and canonical URL visible.
- Merchant H's session remained valid after a full page reload. H's CRM showed one synthetic lead, one follow-up task, and a $50 open deal; its analytics showed 0 orders, 0 collected revenue, 0 refunds, and 0 net revenue. Merchant A showed 3 synthetic orders (2 cancelled, 1 unpaid), 0 paid orders, and $0 collected/refunds/net revenue. These dashboard figures matched the visible synthetic records.
- H's configured active service and assigned active staff with Dubai hours were visible. Three manual booking attempts on future Monday/Tuesday dates returned `No staff member is available`. H showed no bookings in the upcoming dashboard. The appointment calendar also stayed on November while its start-date input showed December 8, 2026. Booking remains a staging FAIL; the root cause of the available-slot rejection is not yet confirmed.
- H and A list views showed separate scoped records. Authenticated direct cross-owner API attempts for every resource were not completed, so merchant isolation remains a release gate.
- The production homepage rendered, and the production API health endpoint returned `status: ok` and `database: ok`. No production settings, data, DNS, or deployment were changed.
- No staging or production migration was run. PR #111 adds no migration on top of its base, but this integrated branch contains seven Prisma migration files relative to `main` (media, terms consent, Google identity, trial previews, checkout key, and throttle storage, plus subscription-default changes). Compare their IDs against the target database's actual `_prisma_migrations` state; do not run them against an existing database without separate approval.
- The earlier staging report's reschedule failure was on a prior deployment. The current candidate's reschedule fix has not been deployed to staging; authenticated browser verification on this candidate has not been performed.

## V1 status

| Area | Status | Evidence and remaining gap |
|---|---|---|
| Authentication | PARTIAL | Merchant H signed in and its session survived page reload. Logout, password-reset email delivery, expiration/revocation, and Safari/mobile authentication remain unverified. |
| AI Website Builder and Editor | PARTIAL | Editor undo/redo, draft save/reload, and responsive preview passed previously; generated copy requires human review; one owner-authorized paid live staging generation on the disposable H account completed successfully and was applied to a saved draft. |
| Templates, Drafts, and Publishing | PARTIAL | Draft persistence was previously verified. A published A storefront currently renders publicly, but this pass did not re-run the publish/update/unpublish workflow; latest candidate is not deployed. |
| Media Uploads | PARTIAL | Synthetic images and videos rendered on A's public storefront; persistence after refresh was verified earlier. Cross-merchant media access checks remain outstanding. |
| E-commerce | PARTIAL | Automated synthetic COD, inventory, cancellation/refund, analytics, and idempotency coverage passed; authenticated store checkout and provider sandbox payment were not completed here. |
| CRM | PARTIAL | H showed its synthetic lead, task, and deal; A's CRM records were separately visible. Search, notes, activity history, and cross-merchant API access remain unverified. |
| Essential Analytics | PARTIAL | A and H dashboard totals were consistent with the visible synthetic order and CRM records. Refund accounting, full-range reconciliation, and all analytics events remain unverified. |
| Dashboard | PARTIAL | Staging login/dashboard passed previously; complete current-candidate functional review remains. |
| Security and Merchant Isolation | PARTIAL | H session persistence and separate merchant list views were observed; automated ownership tests pass. Authenticated direct API IDOR checks across the required resource types remain a release gate. |
| CMS and Blogs | PASS for public rendering; PARTIAL for full lifecycle | On staging, a synthetic collection and published article rendered publicly without authentication, including title, description, and canonical metadata. Update/unpublish, mobile, and ownership checks remain. |
| Bookings | FAIL | Three authenticated staging create attempts failed with `No staff member is available` despite visible active service/staff assignment and Dubai hours. Calendar month mismatch is also visible. Create/reschedule/cancel and timezone behaviors have not passed on the currently deployed code. |

## Payment readiness

- Architecture remains BYOG: 0% CYB commission, merchant-owned processing accounts, and no CYB custody of merchant funds. COD remains available. The $246 lifetime access price is unchanged.
- Stripe is implemented as a UAE-only restricted test-key integration. Credentials are AES-256-GCM encrypted and never returned. PaymentIntents use server-calculated order amounts, signed webhooks, provider verification, idempotency, and test-mode guards. Live processing is disabled.
- Store checkout supports Stripe Payment Element for cards and Stripe Express Checkout for Apple Pay/Google Pay only when Stripe has the method enabled and the customer’s browser, device, wallet, country, account, and currency are eligible. AED is listed as a Stripe card presentment currency, but this does not by itself establish wallet availability for a merchant or buyer. Neither wallet was tested with a connected merchant test account.
- For this Stripe Elements integration, verify each storefront domain in Stripe’s payment-method domain settings in both test and live mode. Stripe’s integration performs provider-side wallet handling; do not assume merchants must separately configure Apple certificates for this Elements path. Google Pay’s production release requires Google’s integration review and production access; the merchant’s PSP must process funds. Actual button availability must be detected at runtime, and browser support varies; do not promise universal wallet availability.
- Apple’s regional guidance says UAE-based merchants accepting domestic debit/prepaid transactions should support Jaywan; the PSP must confirm Jaywan support or some UAE-issued Apple Pay cards may fail. Stripe account eligibility and support for the required merchant countries, currencies, and UAE payment networks remain unverified for each merchant. Apple Pay availability depends on the PSP and supported card issuer; Google Pay user-country availability does not imply merchant-side processor eligibility.
- Wallet readiness remains blocked on merchant/provider eligibility, domain registration, Google production review, UAE Jaywan confirmation where applicable, and successful test-wallet transactions. Live processing is disabled; do not enable it without separate approval.
- Research references: [Stripe Express Checkout browser/domain rules](https://docs.stripe.com/elements/express-checkout-element), [Stripe availability in the UAE](https://stripe.com/ae/global), [Stripe supported currencies](https://docs.stripe.com/currencies), [Apple Pay merchant/PSP eligibility](https://developer.apple.com/apple-pay/planning/), [Apple’s UAE Jaywan requirement](https://developer.apple.com/documentation/PassKit/complying-with-regional-regulations), [Google Pay API production access](https://support.google.com/console/answer/10914884?hl=en), and [Google Pay online countries](https://support.google.com/googlepay/answer/12429287?hl=en).

## Backup, infrastructure, and release gates

- Backup implementation uses encrypted PostgreSQL custom-format dumps, integrity checks, strict empty-target restore safeguards, version checks, and no automatic migrations. CI recovery evidence is synthetic only.
- Provider retention, point-in-time recovery, encryption-key custody and rotation, media backups, failure alerts, and a provider-level restore drill remain unverified. Any restore drill must use an empty disposable database and must never restore over staging or production.
- Staging and production API/database health checks returned OK at observation time. Production Render services still reference the older Render branch; production frontend behavior was only checked read-only. Environment variable values, retention settings, and full service-level monitoring were not inspected.
- Direct read-only SQL queries for staging and production migration state were blocked because both database IP allowlists are empty. No allowlist changes were made. A locally connected Render MCP session or separately approved read-only access route is needed to confirm each target's `_prisma_migrations` state.
- Do not merge or deploy this candidate to production from this runbook. Preserve the staging/production migration guards and obtain explicit approval for merge, production deployment, live payment activation, configuration changes, and any provider-level recovery drill that requires existing service/data access.

## Historical PR #112 actions

1. Although the owner approved one short-lived exact-email staging entitlement, it has not been applied. The authorized browser does not expose the exact login email or an entitlement control; identify the disposable H account's exact email through a secure path, then configure only the staging entitlement with a short expiry and remove it after verification. Do not change production billing or any production entitlement.
2. Provide a safe authenticated API test harness/session for Merchant A and H to complete bidirectional IDOR checks across the required resource types. Do not send passwords in chat.
3. One owner-authorized paid live staging AI generation has completed and its saved draft persisted after reload. No further AI credits are needed for this gate.
4. Supply a merchant-owned restricted Stripe test key, publishable key, and webhook signing secret through the secure settings UI if provider sandbox checkout/webhook verification is required. Do not provide them in chat.
5. Complete merchant eligibility and provider setup for live Visa/Mastercard and wallet payments; verify each merchant storefront domain and applicable country/currency/device combinations. Do not enable production credentials without separate approval.
6. Confirm provider backup/retention and encryption-key custody, then schedule an empty disposable-target restore drill if the provider-level recovery gate is required.
7. After all release gates pass, explicitly approve PR merge order and production deployment. This branch/PR must remain unmerged until then.

## Superseded PR #112 deployment proposal

1. Review PR ancestry and CI; keep PR #111 and its inherited backup/startup-safety changes in the approved merge order. Do not deploy an ancestor that omits the migrations-startup guard or recovery safeguards.
2. Before merge, take a provider-supported production backup and retain its integrity result; confirm a restorable point and the key custodian. Compare all seven migration IDs against production's actual `_prisma_migrations` state using a read-only check. If any are pending, stop and prepare a separately reviewed, approved migration plan; do not auto-run migrations during service startup.
3. Merge only after explicit approval. Deploy the compatible API first, verify `/api/v1/health` and database connectivity, then deploy the frontend. Keep live merchant processing disabled until separately approved.
4. Smoke-test signup/login/logout, dashboard, draft editing, public publishing with an entitled test owner, published navigation/mobile rendering, COD checkout/order management, CRM, CMS public rendering, bookings, analytics, and resource isolation.
5. Monitor health, error rates, payment/webhook reconciliation, booking failures, upload errors, and database connectivity. If a smoke test fails, stop rollout and redeploy the previous known-good frontend/API commits; do not reverse migrations or restore over the database without a separately approved recovery procedure.



### 2026-11-29 follow-up

- Fixed a confirmed booking-status propagation defect: availability checks received each booking's JSON data but dropped its database status. Cancelled bookings could therefore keep their former slots blocked. The create, public availability, public create, and reschedule paths now pass the persisted status into the allocator.
- Added regression coverage for manual creation into a cancelled slot, public visibility of cancelled slots, and rescheduling into a cancelled slot. On commit `9558fd0b09376c969ef4f7343cb2f6aa97adc689`, backend CI passed (251 passed, 1 skipped; backend build and Prisma validation passed), PostgreSQL recovery regression passed on a disposable database, SEO readiness passed, and functional responsive visual QA passed. This fix is not deployed to staging and does not yet explain the observed H availability rejection.
- The seven migrations relative to `main` were inspected as SQL. They create new tables/indexes, alter subscription defaults, or add a nullable unique order key; no drop or destructive table rewrite was found. Production `_prisma_migrations` history remains unverified because the database's network allowlist is empty and changing it is outside this approval. No migrations were run.
- Synthetic backup/restore, integrity, corruption, and empty-target safeguard tests passed in GitHub Actions. Render identifies the existing database compute plan as `0.1c-256mb` (`basic-256mb`); its official docs state that paid Postgres databases have PITR backups, with a 3-day Hobby or 7-day Pro recovery window. The read-only service response does not expose the workspace plan or actual recoverable point, so the exact window and database PITR state still need verification. See [Render Postgres recovery docs](https://render.com/docs/postgresql-backups) and [compute plan mapping](https://render.com/docs/compute-plans). Media backup, encryption-key custody/rotation, failure alerts, and provider-level restore remain unverified; the recovery runbook requires a provider drill and protected key inventory.
- Staging API request logs did not expose request entries for the manual booking failures; available logs showed service startup only. A new staging deployment of the updated PR #112 code is required to verify the booking-status fix, and remains an approval-controlled action.

**Decision:** NO-GO until authenticated staging release gates, public publishing/CMS rendering, successful booking creation, rescheduling, cancellation, and timezone verification, full merchant isolation, wallet/provider readiness, and operational recovery evidence are closed.


- On 2026-11-29, one approved live AI generation for synthetic `CYB AI QA Studio` on Merchant H succeeded. The returned website contained hero, story, services, team, booking, FAQ, contact, and footer sections; applying it and refreshing the editor preserved the saved draft. No additional generation was run. Publishing the draft returned `Activate CYB Lifetime Access before publishing your website`; the disposable account therefore remains blocked at the $246 entitlement gate. No billing state or production entitlement was changed.
- The owner had approved an exact-email staging-only entitlement, but it was not activated: the authorized dashboard exposed no entitlement control and the exact login email was not available. A secure account-identification/entitlement path is required before applying the temporary grant.
