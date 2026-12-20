# Restricted V1 emergency procedure

December 19, 2026 • Isolated verification only • No deployment authorization

## Immutable versions

| Purpose | API and frontend commit |
| --- | --- |
| Accepted application reference | `4821014636b2b1d2d380958b18528f46673f990a` |
| Original restricted candidate | `2e2bb826068d58d997f3b818ed8c25c71bcc2093` |
| [Draft PR 122](https://github.com/nuulf26-glitch/your-business/pull/122) | `f672d6ffeed95243612903562470a3138e2767d9` |
| Emergency API and web | `e90019749a246fd232ac711d20c75ffa2ad0a83e` |

Use the same exact SHA for both services in each row. The [candidate comparison](https://github.com/nuulf26-glitch/your-business/compare/2e2bb82...f672d6f) changes only two workflows. Verify with `git diff --exit-code 2e2bb82 f672d6f -- . ':(exclude).github/workflows/**'`. Record actual build and deployment IDs before switching traffic. A source match alone cannot verify the deployed image.

[Emergency source changes](https://github.com/nuulf26-glitch/your-business/compare/2e2bb82...e900197) retain the candidate’s identity, order, tenancy, publishing and database contracts. The emergency build removes the help widgets, blocks AI HTTP endpoints, denies staging startup, checks the migration ledger and indexes, and defaults to fresh server identity. It does not reverse shared application logic. Never restore the legacy 96cfcd5 API or web. That pair issued sessions and cached unverified accounts, and startup invoked migrate deploy.

## When to use this pair

Use only after incident lead authorization for a verified fault the emergency build addresses, such as a broken help widget, stale browser identity fallback or unexpected AI availability. If the issue affects shared code, infrastructure, data integrity, secrets or the database itself, contain affected writes and escalate. Do not cycle through images.

1. Record the incident, revisions, database binding, affected write window and last known good order IDs privately. Confirm recoverable paired media and database backups. Check free storage, locks and eleven clean checksum-matched migration rows using the [internal database runbook](../backend/docs/RELEASE-DATABASE-GATE.md). Inspect physical definitions independently. Startup checks four required index names and readiness, not every column or index expression.
2. Keep the production origin, cookie settings, database, secrets and media binding stable. Follow [restricted release configuration](RESTRICTED-V1.md). No staging overrides, AI credentials, Stripe keys or command overrides. Stop if Render cannot select the exact commits or automatic deployment is enabled. Never sync the blueprint. No down migrations, automatic schema repair or data restore.
3. For initial release, separately approve and complete the existing migration procedure before starting the release API, then the web. For emergency cutback on eleven migrations, deploy only the pinned emergency API first. Its Docker startup checks Prisma status and validates ledger and indexes before listening. Require direct and proxied health with status and database both ok. Stop if an unverified account gets a cookie, a verified session fails or a tenant boundary breaks.
4. Deploy the pinned emergency web. Confirm API rewrite priority, public canonical pages, private app shell and noindex, confirmed login, draft persistence, publishing denial, entitled merchant access, tenant separation and checkout replay. Use approved synthetic accounts only. Never initiate real payments, mail or paid AI for a smoke test. Reconcile inventory and order counts against the incident record.
5. Observe HTTP errors, authentication failures, response times, order duplicates, lock waits and disk use for the authorized observation period. Stop on any security or integrity failure, wrong SHA, failed startup or health regression. Keep writes contained if unsafe. For corruption, separately authorize isolated database and media restoration, replay or reconcile intervening writes, and obtain approval for cutback. No database recovery time or data loss objective was established by these tests.

## Rehearsal evidence

PostgreSQL 16 on loopback retained eleven completed migrations and 59 valid public indexes. The emergency startup command reached healthy status without migration writes. Disposable transactional fixtures with a changed digest, unfinished row and missing expiry index each failed the schema guard. The database was clean again after each transaction.

Build both backend trees with their locked dependencies and the same isolated environment. On an empty disposable database named cyb_rollback, apply all eleven migrations locally. From emergency backend run `node test/rollback-pair.cjs /absolute/path/to/candidate/backend/dist` with NODE_ENV=production, both origins set to https://getcyb.fit, only the local DATABASE_URL and no provider credentials. The harness starts two loopback apps, substitutes in-memory reset mail and writes synthetic records. Discard the local fixtures afterward. Never run it on shared data.

The two APIs recognized each other's verified sessions. Unverified login issued no session. Reset rejected replay, revoked both sessions and invalidated the old password. A checkout created on the candidate and retried on the emergency API produced one order and one inventory decrement. Inactive publishing returned 403 and AI design returned 503. The emergency suite passed 328 backend tests, 16 Node tests and five authentication and disabled-checkout browser tests. Browser checks verified seven public canonicals and seven private deep links. These checks do not establish production disk headroom, SMTP delivery, R2 restore readiness or real service routing.

The rollback frontend and API also passed the real-backend Playwright scenario with two synthetic merchants, cross-tenant denials, authenticated tabs, entitled publishing, editor persistence, catalog, mobile and cash-on-delivery flows on disposable PostgreSQL. The final rollback database check returned eleven migrations and 59 ready, valid public indexes.

## Hosted evidence on f672d6f

All six runs completed successfully. The isolated browser job ran on push and the other five ran on the draft PR. The original candidate had two successful checks and three superseded runs cancelled after the CI-only update. No hosted pass is claimed for the emergency branch itself.

- [Backend](https://github.com/nuulf26-glitch/your-business/actions/runs/50481988453)
- [SEO and restricted release checks](https://github.com/nuulf26-glitch/your-business/actions/runs/50481988421)
- [Functional visual QA](https://github.com/nuulf26-glitch/your-business/actions/runs/50481988469)
- [Encrypted backup regression](https://github.com/nuulf26-glitch/your-business/actions/runs/50481988516)
- [Synthetic AI builder](https://github.com/nuulf26-glitch/your-business/actions/runs/50481988484)
- [Isolated end to end](https://github.com/nuulf26-glitch/your-business/actions/runs/50481984499)
