# CYB commercial builder development report

## Status

**Development candidate. Commercial launch remains NO-GO.** The restricted production revision 4d7cd58 and rollback PR 123 were preserved. No production changes, live payments, paid model calls, promotion start or customer publication were performed.

## Implemented

- Reused PR 120's structured multi-page compiler, editor operations, responsive renderer, industry artwork, page metadata and isolated QA fixtures.
- Integrated the reviewed PR 121 entitlement, launch-window, export, cancellation and mock billing work into the restricted baseline. Three PR 121 migrations and one additional billing migration are present in the development tree only.
- Added owner-scoped AI access checks, request deduplication, shared daily and monthly reservations, per-owner limits, concurrency leases, an emergency switch and explicit failure recovery. Lifetime access has no AI expiry.
- Added optional, explicitly requested hero image generation with owner-scoped storage and a separate per-call reservation within the shared budget. The feature defaults off. Bundled illustrations remain available.
- Added Arabic language metadata, RTL direction, localized core navigation, form controls and catalog fallback messages, and logical spacing. Hosted booking and checkout localization remain open.
- Added a disabled-by-default platform Stripe checkout and signed webhook path for $20 monthly and $246 lifetime, with consent, server-owned prices, pending checkout reconciliation, event deduplication, owner locking and cancellation.
- Commercial onboarding, pricing and billing screens are selected only by the explicit `VITE_CYB_COMMERCIAL_ENABLED=true` build flag. Restricted defaults remain unchanged. Backend billing has independent server-side gates.
- Added a professional-services industry category with dedicated artwork and a synthetic responsive test.
- Added a separate commercial startup entry point. The existing restricted Docker startup remains the default. Selecting the commercial entry point and enabling capabilities require separate release approval.

## Verification

- API and frontend builds passed.
- All 47 backend test suites and 351 tests passed against disposable local PostgreSQL with database test flags enabled. Full FFmpeg supplied the required WebP encoder.
- A mocked Playwright editor journey passed across 13 industries. It covered generation, conversational edits, undo/redo, save/reopen, private drafts, explicit publish and mobile navigation.
- 14 synthetic sites, including Arabic jewelry, passed 195 page checks across desktop, tablet and mobile. Screenshots and preliminary scores are in [the evaluation](docs/qa/commercial-20261220/README.md).
- All five GitHub CI workflows passed at aeccafd, including backend, isolated builder, functional visual, SEO and encrypted backup checks.
- The live pilot at fb7167b rendered 191 page/viewport checks across 26 sites. It used a standalone staging-shell runner, with locally attached 256-pixel image derivatives. The current branch adds headline readability and localization improvements after that pilot. A synthetic professional-services design and Arabic catalog fallback passed three viewport checks each. All passed basic browser checks, while individual visual scores remain below 9.5.
- The prior browser run exposed a PostgreSQL timezone issue in lease release. The lease now uses a random ownership token and was verified in the browser rerun.

## Quality and remaining work

The screenshots show relevant illustrations, but several are simple symbols and layouts retain visible repetition. Individual provisional scores fall short of 9.5. Real provider output and photorealistic images remain untested. Full accessibility auditing, real configured checkout and booking journeys, hosted staging verification, live email delivery and provider reconciliation remain open. The billing implementation has mocked tests, including signature verification and lifetime precedence, and needs a complete provider test-mode lifecycle rehearsal.

Shared Render staging services remain pinned to the PR 120 branch with automatic deploy disabled. A trigger would deploy that branch. Changing the branch or creating additional resources needs an isolated staging deployment path and database ownership verification. No shared staging or production settings were changed.

## Operating estimates

The pinned text model is gpt-5.4-mini-2026-03-17. OpenAI documents structured outputs and standard rates of $0.75 per million input tokens and $4.50 per million output tokens. [Model reference](https://developers.openai.com/api/docs/models/gpt-5.4-mini).

A planning example with 2,500 input and 5,000 output tokens costs $0.024375 per generation. An edit with 12,000 input and 1,200 output tokens costs $0.0144. Actual usage varies. The historical PR 120 pilot measured substantially shorter responses and cost $0.13686075 for 52 successful responses. [Historical evidence](docs/qa/ai-builder/acceptance.md).

Image generation uses gpt-image-2.6-sunburst at medium quality and 1024 × 1024. The provider lists $30 per million image output tokens and $5 per million text input tokens. Per-image consumption varies. The $0.10 image figure below is a planning assumption pending a pilot. [Image model](https://developers.openai.com/api/docs/models/gpt-image-2.6-sunburst) · [Image guide](https://developers.openai.com/api/docs/guides/image-generation).

| Lifetime scenario | Generations | Edits | Images | Estimated model spend |
|---|---:|---:|---:|---:|
| Moderate usage | 100 | 500 | 20 | $11.64 |
| Heavy usage | 1,000 | 5,000 | 200 | $116.38 |
| Very heavy usage | 10,000 | 50,000 | 2,000 | $1,163.75 |

These are cumulative illustrative scenarios, excluding hosting, storage, retries, payment fees and taxes. Heavy lifetime use can exceed the $246 receipt. The default shared reservation ceilings are $20 per UTC day and $300 per UTC month, with 60 requests per owner per day. Text reserves $0.15 per attempt and images $1.00. Reservations are deliberately conservative estimates and remain consumed on failures. Configure the provider account spending limit and reconcile invoices before launch. The application does not guarantee provider invoice totals. No customer surcharge is introduced.

## Approved paid pilot — completed

The user approved a maximum of $23. The selected text model gpt-5.4-mini-2026-03-17 and image model gpt-image-2.6-sunburst. The pilot completed 26 website generations, 26 conversational edits and 12 hero images with zero retries. Estimated token cost was $0.6497165 and reservations totaled $19.80. The approved ceiling was $23.00. [Visual review and individual scores](docs/qa/commercial-pilot-20261220/README.md) · [Usage records](docs/qa/commercial-pilot-20261220/usage.json).

Review each site against the 13 criteria in the evaluation, including Arabic RTL and three viewport sizes. Require at least 9.5/10 per site and no critical accessibility, content, navigation, data-isolation, checkout or booking failures. Stop on budget exhaustion, unexpected model or price, data exposure, repeated provider errors, or a failed safety check. Preserve outputs and report failed sites individually.

## Remaining approvals and timing

The paid pilot is complete and no further paid calls are authorized. Confirm the shared promotion dates and commercial billing terms before activation. Separately authorize any hosted staging resource cost or configuration change, production migrations, production deployment, live payment processing, new merchant publishing and the promotion start.

Estimated engineering effort is 1–3 weeks after staging access and pilot approval, subject to provider quality, billing rehearsal and review findings. Allow additional time if visual or transactional acceptance fails.

## PR 124 follow-up

The [revision review](docs/qa/commercial-revision-20261220/README.md) records the current 26 individual scores, rendered screenshots, 191 page and viewport checks and 78 automated accessibility audits. No website meets 9.5/10. Original pilot results remain unchanged. New local artwork covers the priority jewelry, fashion, restaurant, beauty and technology briefs. Arabic checkout, payment and booking labels and RTL layouts now have browser evidence at three viewport widths.

All 352 backend tests passed against disposable PostgreSQL. A separate [hosted staging review](docs/qa/commercial-revision-20261220/hosted/README.md) records the synthetic billing, checkout, booking and website lifecycle checks and protected browser journey. The hosted environment uses mock providers, with no additional paid AI calls. Free Render resources may consume workspace bandwidth allowances.

Commercial launch remains NO-GO. Further design work and merchant-supplied content and imagery are needed for the individual 9.5 scores. Manual assistive-technology testing, live-provider reconciliation and production release acceptance remain outstanding. No production deployment, migration, real payment, promotion or PR merge was performed. Estimated remaining engineering and acceptance effort is 1–3 weeks, depending on the quality review.

Any further paid AI pilot, live payment activation, production deployment or migration, merchant publishing and promotion start require separate approval.
