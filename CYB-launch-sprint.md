# CYB commercial launch sprint

## Decision

Commercial launch remains blocked. The 9.5/10 requirement is unchanged.
The last live pilot reported 6.62–6.85/10 and one incomplete site. The
examples below are authored, offline reference plans compiled through the
native builder. They establish rendering capability and local functionality,
and provide no fresh live-AI quality score.

## Implemented

- Native generated heroes now retain an editable arrangement selected from
  the brief. Split, image-first, masthead and constrained overlay layouts
  have explicit responsive rules. Flexible-grid sites retain their own rules.
- Monthly checkout is blocked while shared free launch access is active.
  Lifetime remains an explicit separate purchase. No promotion was activated.
- Product-page cart writes happen immediately. The previous implementation
  waited for an unrelated website request and could lose the first click.
- Added a real WebP decoder fixture for FFmpeg installations without a WebP
  encoder, and a disposable local PostgreSQL acceptance runner with isolated
  synthetic identities, blocked external fetches, and mocked AI and Stripe.
- Generated commerce and restaurant homepages can feature actual merchant
  products or menu entries, with links to the full offering. Empty catalogs
  remain unpopulated until the merchant adds content.
- Reporting software briefs use a bundled reporting illustration. Its use is
  explicitly allowlisted for publication alongside the other bundled artwork.
- The storefront carries the published language through product selection,
  cart and checkout. The server resolves the order language from the published
  website. Arabic checkout has RTL layout and localized controls.
- Added a branch-only CI workflow for offline builds, regression tests,
  rendered examples and Arabic checkout checks. It has no deployment step.

## Working examples

Run the instructions in [the demo README](tests/launch-demo/README.md).
The local selector opens Vale Gold Studio, Fieldline Atelier, Morning Terrace
and Relay Metrics. Navigation, menu display and mock contact submissions work.
The examples are fictional and do not submit to a live business.

## Verification

- Backend regression suite passed 437 tests, with 3 skipped.
- Frontend Node suite passed 69 tests. Frontend lint and both builds passed.
- Four authored examples passed 12 desktop, tablet and mobile browser checks
  for image loading, horizontal overflow, headings, navigation, mock contact
  submission and automated WCAG-tagged axe checks.
- Two Arabic synthetic sites passed six responsive checks. Keyboard checks
  covered skip links, menu opening and dismissal, focus restoration, unique
  navigation labels and contact navigation in English and Arabic.
- The isolated browser suite exercises authenticated generation, editing,
  undo/redo, persistence, preview, publishing, checkout and mobile views.
  The commercial lifecycle checks mock monthly/lifetime settlement and
  webhook replay, merchant isolation, upload authorization, orders and bookings.
- All three authenticated browser tests passed in the final combined local
  run. The subsequent mock commercial lifecycle passed, including signed
  webhook replay, upload ownership, checkout idempotency and bookings. The
  runner waits for the rate window before commercial checks.
- GitHub's [launch candidate workflow](https://github.com/nuulf26-glitch/your-business/actions/runs/50918590304)
  passed for commit `c027e4a`. It covers builds, lint, regression tests and
  rendered examples. The authenticated end-to-end run was local.

Screenshots and machine-readable checks are in
[docs/qa/launch-sprint](docs/qa/launch-sprint). Files 0–3 correspond to the
examples above in order. Screenshots are local fixtures, including the
editorial imagery, and do not certify visual quality or merchant inventory.
The Arabic mobile checkout screenshot uses mocked storefront data.

## Release gates

- Design quality requires independently reviewed fresh generated output at
  9.5/10 for every accepted site. No additional paid calls were made. A new
  approved quality test is needed to measure this after any meaningful
  generation improvement. The current deadline cannot be guaranteed.
- Automated accessibility and keyboard tests do not establish VoiceOver
  listening quality. Human screen-reader review remains outstanding.
- Local mock payment tests do not establish live provider configuration,
  settlement or production readiness. Verify the intended provider and
  merchant isolation in authorized staging before release.
- The commercial promotion and live payment configuration require separate
  owner authorization. No production deployment, merge or activation occurred.
- Preserve production revision 4d7cd58 and rollback PR #123. PR #124 remains
  unmerged. Existing data and production resources were untouched.

## Timing

Allow roughly 2–5 engineering days for focused design iteration and independent
review after a suitable generation approach is chosen. Achieving 9.5 is
uncertain until fresh outputs are reviewed. Owner authorization and any required
hosted provider checks are additional release dependencies.
