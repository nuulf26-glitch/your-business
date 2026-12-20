# Historical email confirmation review

**Production hold.** Older password signup set the verification timestamp without proving mailbox ownership. The database cannot distinguish these timestamps from real confirmations. Reconcile affected cohorts against independent evidence before rollout. New signup and session enforcement alone cannot address these accounts.

The standalone script is outside automatic migrations. Run it only with explicit database authorization. No mail is sent. Affected owners lose every session and all pending confirmation links. After signing in they must request a new link and confirm it before dashboard access. Review stale password reset links separately. Never restore unsupported verification timestamps as a shortcut.

1. Verify real inbox delivery, HTTPS application URL, resend, successful sign-in after confirmation, a tested restore point and a separate emergency access path. Use an isolated staging rehearsal first. Approve customer support and notification arrangements before any revocation.
2. Review exact account IDs against legacy imports, Google identities, genuine confirmations, privileged accounts and any emergency access accounts. No emergency flag exists in the schema. Supply all protected IDs explicitly, including privileged users with the ordinary OWNER role. Keep these files outside the repository with restricted permissions. A sample scope follows.

```json
{
  "hostname": "localhost",
  "port": "5432",
  "database": "disposable",
  "createdBefore": "2026-12-01T00:00:00.000Z",
  "ownerIds": ["sample-owner"],
  "protectedIds": ["sample-emergency-owner"],
  "privilegedAccessReviewed": true
}
```

3. Set the UTC cutoff to the reviewed end of the affected period. Supply up to 250 unique owner IDs per batch. Confirm the direct DATABASE_URL independently, including server identity and public schema. From backend, run `node scripts/review-email-reverification.mjs /secure/scope.json --dry-run`. Inspect requested, eligible, excluded, sessions and pendingLinks. Only password OWNER accounts without Google linkage and with both creation and verification before the cutoff qualify. Resolve every exclusion separately.
4. Require separate approval for the exact environment, batch, counts, and fingerprint. After the corrected API and frontend are active behind a launch hold, run `node scripts/review-email-reverification.mjs /secure/scope.json --apply APPROVED_FINGERPRINT` with the approved digest. The fingerprint checks drift and does not constitute approval. The serializable transaction aborts on mismatch. A lost connection can leave commit status uncertain. Recheck state before any retry.
5. Repeat the dry run to verify zero remaining eligible accounts. Confirm session rejection, resend, one-time verification and renewed access. Stop on lock contention, delivery failures or elevated support volume. Keep the gate active. Use approved account recovery for false positives and a reviewed restore only for genuine data loss. Rolling back to an API that grants unverified sessions would reopen the exposure.
