# CYB V1 production approval packet

**Decision pending.** The commercial candidate builds on Stripe staging verification at `8da7e98` and includes the completed onboarding walkthrough and billing consent clarification. This packet records the remaining gates before a production approval request can be granted.

## Acceptance evidence

- The [visual and screen-reader packet](staging-independent-review.md) contains the repaired restaurant menu, 12 automated views and interactive review instructions. Remaining visual observations include spacing and hierarchy. The automatic correction was rejected after regressions. An independent reviewer must record at least 9.5/10 per complete site, verify keyboard and screen-reader behavior and record any remaining reproducible defects.
- The fresh encrypted production backup and isolated recovery from private R2 passed, including all 11 migrations, database integrity and three media checksums. A one-shot macOS launchd run passed the same full workflow. Seven-day retention and current-period headroom were verified. The owner deferred offline envelope verification and recurring activation. See [production backup readiness](production-r2-backup-readiness.md).
- The [Stripe staging lifecycle](staging-stripe-platform-verification.md) verified monthly and lifetime checkout, declines, cancellation and signed replay. Production runtime has billing disabled and no platform Stripe API key. Staging credentials are test-only.
- Production health and database connectivity passed. Runtime production mode, origins, SMTP credential presence, port 465 and sender alignment passed. Existing records show production SMTP authentication and staging inbox delivery. One authorized synthetic production SMTP message was subsequently delivered to the approved inbox.
- The subscription suite passed all nine checks. Both frontend build configurations and the backend build passed. The promotion preview confirmed the Dubai calendar-month boundary. Production promotion is disabled. Enter the actual commercial launch timestamp only once confirmed.
- AI ledger exposure remains $24.303591 against $27, with $2.696409 remaining and all historical holds preserved. No additional paid AI validation was performed.

- The completed onboarding walkthrough passed its isolated browser test. The commercial build passed, and the existing walkthrough remains available locally at `http://127.0.0.1:4391/login`. The demo can be restarted with `bash scripts/demo-setup-guide.sh` using PostgreSQL 16 client tools.
- See the [production commercial configuration](cyb-v1-commercial-configuration.md) for inactive billing settings, consent and promotion preparation.

## Production compatibility and rollback

Production is healthy on `4d7cd58`. Read-only database history shows 11 finished migrations and zero rolled-back entries. The candidate adds seven migrations. All 18 migration SQL files applied in order to a disposable PostgreSQL 16 database, with the production migration boundary checked after the first 11. This exercise used an empty schema. The archived production copy was subsequently brought to the 11-migration production baseline and upgraded with the seven pending migrations. The candidate and the previous release build both started and passed database health checks on the resulting schema. This is startup and database connectivity evidence. The existing staging restore proves recoverability of the staging schema.

The production Dockerfile defaults to the restricted start command. The commercial release requires the existing expressly gated commercial entry point and the commercial frontend build flag. Confirm these settings and the pending migration plan before handoff. Prepare a fresh approved pre-release backup.

| Component | Verified current rollback target |
| --- | --- |
| API | `dep-dcjshhjncjis73b27lu0` at `4d7cd58` |
| Web | `dep-dcjsjravcj2c73f1jpfg` at `4d7cd58` |
| Media | `dep-dbpm75d6e07s73de0qc0` |

After any approved rollout, verify health, sign-in, subscription access, storefront, publishing, mail and media. On regression, stop rollout and use the pinned application artifacts after confirming schema compatibility. Database or media restoration is a separate recovery decision. Render rollback reuses the artifact and selected configuration. Review saved settings before the next deploy. See [Render rollback behavior](https://render.com/docs/rollbacks).

## Approval request

- Assign an independent reviewer for visual scoring and screen-reader verification.
- Track offline envelope verification and recurring backup activation as deferred owner decisions. The one-shot recovery evidence is complete.
- Supply the actual launch timestamp when known. Production SMTP delivery is verified.
- After independent acceptance and agreement on the deferred backup items, issue explicit approval for the exact candidate, seven pending migrations, commercial API and web deployment, and rollback plan. Live payments and promotion activation require their own explicit decisions.
