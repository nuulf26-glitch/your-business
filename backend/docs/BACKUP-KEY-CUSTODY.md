# Backup encryption-key custody

## Scope and current format

The PostgreSQL recovery utility encrypts custom-format `pg_dump` archives with AES-256-GCM using a 32-byte `BACKUP_ENCRYPTION_KEY`. It does not include a key identifier in the archive header. The archive therefore cannot identify its key by itself; a protected inventory must map each archive checksum and creation date to a key version. Do not rotate or replace an existing key until every retained archive has a verified key mapping and the independent recovery copy has been tested.

This repository change prepares the operating procedure and synthetic rotation test only. It does not create a GitHub Environment, set a repository/environment secret, access production data, or replace an existing key.

## GitHub Actions controls to require before production use

Create a dedicated GitHub Actions environment named `production-backups` only after an authorized repository administrator verifies the repository settings:

1. Require approval from at least one designated backup/security reviewer before any job receives environment secrets. Enable prevention of self-review where the plan supports it.
2. Restrict deployment branches to the protected release branch used for an explicitly approved backup run. Do not allow feature branches, pull requests, or forked code to receive the environment secrets.
3. Keep environment secrets scoped to this environment. Store only the required key and database access value there; never store them as repository-wide secrets or print them in logs.
4. Review repository Actions permissions and workflow changes before setting secrets. Keep workflow token permissions to `contents: read`; do not grant write permissions or use `pull_request_target` for secret-bearing jobs.
5. Require an authorized operator to approve each production backup run. Keep the job separate from the synthetic recovery job, and do not expose environment secrets to the PR test job.

### Read-only settings check (2026-12-03)

The repository Environment list did not contain `production-backups`. The inspected existing environment `codex/cyb-render-integration-20261109 - cyb-production-api-uzsq` had Required reviewers disabled, deployment branches set to No restriction, administrator bypass enabled, and no environment secrets or variables. These settings belong to that existing environment only; they do not establish production backup-key custody or controls for a future `production-backups` environment. No settings were changed. The proposed owner’s eligibility as a required reviewer, self-review behavior, and any required organization policy remain unverified. Do not configure production secrets until an administrator creates and protects the dedicated environment and verifies reviewer eligibility.

## Independent recovery copy

Store a second copy of each key in an organization-approved password manager or operator vault that is independently access-controlled from GitHub. The vault should have named custodians, MFA, access logging, and a tested account-recovery path. Keep a sealed offline recovery copy under separate physical custody only if the organization already has an approved process for it. Do not put the key beside the encrypted backups, in the same GitHub account, in source control, in support chat, or in CI artifacts.

Verify recovery-copy custody without revealing the value: an authorized custodian retrieves it directly into a protected local environment, confirms the expected key version and 32-byte encoding, and completes an isolated backup-verification exercise. Record the custodian, date, key version, and result, never the key. Do not create a paid vault or cloud account for this procedure without separate cost approval.

## Inventory and rotation

Before any production key rotation, produce a protected inventory with one row per retained encrypted archive: opaque archive identifier, creation time, encrypted-file SHA-256, PostgreSQL major version, key-version identifier, retention/expiry date, and tested restore status. Keep the key-version-to-key mapping only in the access-controlled vault. Because the current encrypted format has no embedded key identifier, any archive without a verified mapping remains dependent on an unknown key; keep all candidate keys available and do not rotate or delete them until the archive is recovered or retention expires and deletion is explicitly approved.

For a planned rotation:
1. Generate a new random 32-byte key in the approved vault; do not paste it into chat, a command line, or a GitHub issue.
2. Record a new key version in the protected inventory and store the new key in both the approved GitHub Environment Secret and the independently protected vault only after protection rules pass review.
3. Create and verify a new encrypted backup. Restore it into a new empty isolated database with the new key, then validate migration history and approved synthetic/application checks.
4. Keep the old key available for every retained archive encrypted with it. Do not re-encrypt, delete, or retire old backups as part of key rotation. Retire an old key only after its complete archive set has expired or has been safely re-encrypted and a recovery copy has passed a restore drill.

## Synthetic verification and recovery procedure

The `CYB encrypted backup and key-rotation regression` workflow uses an ephemeral PostgreSQL service and synthetic `example.test` rows. The test creates two random, disposable keys in process memory, verifies that each key decrypts only its matching archive, restores both versions into separate empty databases, checks synthetic data and tenant-scoped queries, and rejects tampered, truncated, wrong-key, populated-target, and unconfirmed-target cases. It grants only `contents: read`, has no environment secrets, and does not publish a backup artifact. It is a CI proof of code behavior, not proof that an existing production backup can be restored.

For an authorized recovery drill, verify the encrypted archive and key mapping first, provision a new isolated empty database of matching PostgreSQL major version, restore with the mapped key and exact empty-database confirmation, validate data and migration history, then retain the source untouched. Keep production cutover separate and require its own approval. The detailed non-destructive command procedure remains in [POSTGRES-DISASTER-RECOVERY.md](./POSTGRES-DISASTER-RECOVERY.md).
