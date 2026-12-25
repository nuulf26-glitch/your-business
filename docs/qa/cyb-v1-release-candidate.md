# CYB V1 release candidate acceptance

## Decision

**NO-GO for production.** Feature development remains frozen. This candidate contains a bounded correction to the existing visual review path and staging operations preparation. No production deployment, merge, provider charge, promotion activation or infrastructure change is authorized by this document.

The candidate continues from `0fa1bbe`. Preserve the existing design, merchant records, spending cap and 9.5/10 acceptance threshold. The earlier live review scored 7–9 on the criteria it could score, with missing evidence. A new independent score has not been established.

## Visual correction evidence

The saved synthetic guided and direct examples were replayed locally without a provider request. Adjacent sections in the guided examples accumulated 128 px of desktop padding. The correction uses browser measurements to reduce excessive padding on larger screens while retaining the phone value. It preserves copy, images, section order and merchant records. The direct example had no qualifying spacing changes.

Six corrections across three guided pages were checked at 1440, 768 and 390 px. The affected desktop and tablet sections changed from 64 to 48 px per side. Phone sections remained at 24 px. Nine affected views had zero automated axe violations and no incomplete axe checks. Skip-link focus and mobile menu Escape behavior passed. Chromium accessibility trees exposed headings, navigation, main content and form controls. These checks do not certify screen-reader usability or 9.5 quality.

The comparison gate only accepts an unchanged-score spacing improvement when every applied change has measured evidence, rendered output changes, protected content is preserved and there are no scored or batch regressions or lost evidence. Other changes still require a scored improvement. The original is retained on uncertainty.

Build and lint passed. Focused visual, billing, subscription and mail tests passed. The prior V1 report records the three separately verified database suites and the earlier complete browser and lifecycle checks. No database test was silently treated as passed by a skip.

## Staging acceptance

1. Review this candidate and the matching frontend, API and isolated renderer revisions. Confirm the renderer is built from the same revision. The staging API's most recent observed deploy failed and its previous version remained live. Diagnose that failure before attempting an authorized staging rollout. Do not change the production service.
2. Run the existing migration and restore rehearsals against a disposable database. Verify staging health, version and renderer connectivity. Keep all staging credentials separate from production.
3. Reuse saved synthetic examples for guided and direct flows. Verify optional skips, product image ownership and prices, confirmation, draft reopen, editing, saving and publishing. Compare merchant records before and after, including prices, currency and inventory. Check white/black defaults, custom palettes and English/Arabic typography and direction.
4. With separate explicit authorization for paid generation, run the smallest bounded live review needed to close the outstanding quality gate. Reconcile the existing ledger and reservations first. The owner paused paid generation. The last recorded conservative exposure was USD 24.231914 against the USD 27 cap, including historical holds. These are estimates, not an invoice. Do not reset holds or increase the cap. Stop if the authorized balance is insufficient.
5. Collect page and viewport evidence for all 13 criteria, including the weakest page. Score each required site at least 9.5/10 with no material defects. Record missing evidence as unscored. A model score alone cannot establish acceptance. Reject regressions and preserve both candidates.
6. Have an independent reviewer complete the screen-reader and visual checks below. Record results and any defects before a launch decision.

## Independent human review

Use VoiceOver with Safari and, where available, NVDA with Firefox or Chrome. Test English and Arabic with the correct language and direction. Use keyboard navigation without a mouse.

- Navigate landmarks and headings in reading order. Confirm the skip link reaches main content and focus stays visible.
- Open and close the mobile menu, dialogs and editor controls. Check focus restoration, no keyboard traps and meaningful control names.
- Complete guided questions, upload and edit a product, skip optional fields, confirm generation, reopen a draft, edit and publish. Listen for validation, upload, save and generation status announcements.
- Read contact and checkout forms, including error messages, prices, currency and confirmation. Check Arabic reading order and mixed-direction numbers.
- Review desktop, tablet and phone layouts at normal and enlarged text sizes. Confirm contrast, meaningful images and no clipped content. Score the complete site against the 13 existing criteria.

Record reviewer, assistive technology and version, site, viewport, steps, result and evidence. Record defects with reproduction steps. Independent review remains outstanding.

## Commercial staging checklist

| Area | Existing capability | Remaining verification |
| --- | --- | --- |
| Subscriptions | Monthly USD 20 and lifetime USD 246, server-side entitlement and signed webhook verification | Configure isolated Stripe test keys and webhook secret, verify successful, failed, duplicate, cancelled and refunded events against provider records. Never use live keys for staging. |
| First month free | Shared Dubai calendar-month launch window, verified accounts, no automatic charge | Confirm the intended launch dates and shared-window policy. It does not grant each signup an individual month. Verify start/end boundaries, paid precedence and expiry. Invalid configuration falls back to paid-only. |
| Email | SMTP verification, email verification and password reset delivery | Configure staging SMTP and sender, verify authentication and deliver to an approved test mailbox. Check links and expiry. Launch reminders currently use a mock delivery worker and are not scheduled for real delivery. |
| Storage | S3-compatible signed uploads, ownership and checksum checks | Verify staging bucket permissions, HTTPS, CORS, upload and readback of approved synthetic images, cross-merchant rejection and object retention. Confirm separate recovery coverage for media. |
| Database backups | Encrypted PostgreSQL backup and isolated restore tooling, provider-managed backup eligibility on paid Render Postgres | Confirm actual PITR retention and restoration with the provider. Verify the scheduled staging backup, key custody, retention and an isolated restore before launch. |

The read-only configuration check runs after the backend build using `node backend/scripts/commercial-staging-preflight.mjs` in an approved staging environment. It reports missing setting names without printing values. It does not contact providers or prove delivery, payment or storage behavior.

## Scheduled staging backups

The `cyb-staging-backup.yml` workflow is disabled unless the repository variable `CYB_STAGING_BACKUP_ENABLED` is explicitly set to `true`. It runs only on the default branch, in the protected `staging-backups` environment. The guard pins the existing staging database host and name, requires TLS and a 32-byte encryption key, and rejects other targets. The workflow creates and verifies an AES-GCM encrypted archive and retains it as a private repository artifact for 30 days. It does not restore or modify the source database.

Before activation, an authorized owner must configure `CYB_STAGING_BACKUP_DATABASE_URL` and `CYB_STAGING_BACKUP_ENCRYPTION_KEY` as environment secrets, restrict access, approve retention and storage costs, and keep a separately controlled copy of the key. Verify actual access controls and alert ownership. Keep a second approved copy independently of GitHub and test restore into a new empty isolated database using the existing recovery runbook. No schedule is active from this preparation alone. GitHub schedules run from the default branch after an approved merge.

## Release controls

Confirm payment, mail, storage, backup and human-review evidence before marking the candidate ready. Staging configuration and provider verification remain open. Production changes, promotion dates, commercial terms, spending changes, merging and deployment require separate owner approval. Keep rollback and existing verified functionality intact.
