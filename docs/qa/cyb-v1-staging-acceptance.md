# CYB V1 staging acceptance

## Decision

**Production NO-GO.** No production deploy, merge, payment activation, backup schedule or paid AI generation was performed. The 9.5/10 independent visual requirement and the existing spending holds remain in force.

## Staging recovery

The failed API deploy of `1955d275` built successfully. Its startup guard refused to start because the staging database had 11 applied migrations and the build required more. Render retained the previous live version.

An encrypted staging backup was verified, restored to a temporary isolated local PostgreSQL instance and rehearsed against all 18 candidate migrations. Historical migration checksums matched and protected user, business and subscription counts were unchanged in the rehearsal. The temporary database was removed after verification.

The same checksum-guarded additive migrations were applied to the staging database. Prisma status is clean with 18 completed migrations. The staging API is live at `3a5a85a` and staging web at `0910753`. The intervening commits change frontend accessibility only. Both staging services returned healthy responses. Production services were untouched.

The encrypted archive is in the ignored `.local-qa/staging-recovery` directory. Its key was moved to macOS Keychain under the `cyb-staging-backup` account, with the archive timestamp in the service name. Decryption and archive verification through Keychain passed. This is a local recovery copy, not an independently stored offsite backup. Keep the key available and arrange approved durable custody before removing the archive.

## Verified checks

- A disposable staging account exercised guided business entry, product name, price, stock and material, image upload, confirmation gating, direct-prompt entry, saved progress, editor saving and publication. No generation or payment requests were dispatched.
- A real staging image upload and byte-for-byte readback passed. Cross-owner completion and draft attachment were rejected. The test used synthetic records only. Test accounts and their media were removed afterward. Subscription audit records remain.
- A synthetic entitlement enabled publication without a payment. Platform billing remained disabled. The isolated PostgreSQL email lifecycle, merchant payment isolation and throttling suites passed. The existing mocked subscription settlement, refund, expiry and reactivation integration passed. No provider charges or live payment webhooks were exercised.
- Staging SMTP authentication passed. One non-sensitive test message was accepted by the existing SMTP account and observed in the connected inbox.
- The guided dialog initially had a contrast failure. The kicker contrast was corrected, named control groups were given appropriate roles, and media file controls received a visible keyboard focus outline. Subsequent axe scans found zero violations on desktop, tablet and mobile for the tested guided and published views. Dialog keyboard focus containment passed.
- Published synthetic views had no horizontal overflow or broken images. Guided scans still reported incomplete contrast and label-name checks for icons, gradients and file controls. These require manual review. Published sample scans had no incomplete checks.
- Frontend lint and build passed. Private synthetic screenshots are in `.local-qa/staging-recovery`. They document the tested screens and do not establish independent visual quality.

## Remaining technical work

- The staging environment lacks the platform Stripe test-mode configuration, launch-window configuration, backup encryption key and visual renderer configuration. The existing generic Stripe variables do not establish platform billing readiness. Keep payment activation, promotion activation, schedules and paid AI disabled pending approval.
- The staging image store passed real readback. Verify durable media recovery and independent backup retention before launch. The prepared backup workflow remains disabled.
- A staging visual renderer must be available through the existing trusted local interface before a separately authorized live correction run. Do not assume the local replay proves live reviewer behavior.

## Human review and approvals

- An independent reviewer must assess the complete generated sites against the 13 criteria and achieve at least 9.5/10. Review keyboard navigation, focus restoration, contrast over gradients, icon and file-control names, English and Arabic reading order, and screen-reader announcements with actual assistive technology.
- Paid AI validation requires explicit authorization and reconciliation of outstanding holds within the existing USD 27 cap. The previous conservative exposure was USD 24.231914, including unresolved holds. No holds were reset.
- Platform payment activation, promotion dates and shared-window policy, backup scheduling and durable key custody require owner decisions. Staging provider verification must precede any production decision. Production merge or deployment requires separate approval.
