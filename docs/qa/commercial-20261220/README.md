# CYB commercial builder evaluation

## Decision

**NO-GO. The 9.5/10 target is unverified.** This review uses synthetic structured plans and the real local renderer. It does not establish live model output quality or hosted staging behavior.

## Evidence

[Desktop contact sheet](desktop-review.jpg) · [Screenshots and machine results](screenshots/results.json)

The screenshots directory contains full-page desktop, tablet and mobile captures for 13 industries and one Arabic jewelry site. The browser checked 195 page/viewport combinations for headings, image decoding, overflow and navigation. All automated checks passed. The images are bundled illustrations. The optional image provider was mocked.

## Provisional reviewer scores

Scale 0–10, with 10 reserved for excellent verified performance. Scores below are subjective preliminary assessments of the synthetic examples, supported by the captures and limited automated checks. They do not certify production quality. A dash means unassessed. Editing was exercised in the beauty browser journey only. Functionality scores exclude unconfigured live checkout and booking. Accessibility covers basic keyboard and labels, with a full audit outstanding.

| Site | Prompt | Industry | Originality | Layout | Type | Images | Brand | Responsive | Accessibility | Navigation / function | Content | Editing | SEO | Observation |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| beauty | 7 | 8 | 5 | 7 | 7 | 6 | 7 | 7 | 6 | 6 | 6 | 7 | 7 | Bottle illustration is relevant but lacks skincare photography. |
| creative | 7 | 7 | 5 | 7 | 7 | 5 | 7 | 7 | 6 | 6 | 6 | — | 7 | Brand stationery illustration does not show a portfolio of real work. |
| education | 7 | 7 | 5 | 7 | 7 | 5 | 7 | 7 | 6 | 6 | 6 | — | 7 | Book icon is broad and misses the adult language tutoring audience. |
| fashion | 7 | 7 | 6 | 7 | 6 | 6 | 7 | 7 | 6 | 6 | 6 | — | 7 | The desktop artwork is visible alongside the headline after the layout correction. |
| fitness | 7 | 7 | 5 | 7 | 6 | 5 | 7 | 7 | 6 | 6 | 6 | — | 7 | Dumbbell artwork conveys fitness and needs a more specific coaching visual. |
| home | 6 | 6 | 5 | 7 | 7 | 5 | 7 | 7 | 6 | 6 | 6 | — | 7 | Interior styling uses a generic furnishing illustration. |
| jewelry | 7 | 8 | 5 | 7 | 8 | 5 | 7 | 7 | 6 | 6 | 6 | — | 7 | Ring artwork communicates jewelry and falls short of luxury product photography. |
| jewelry-ar | 7 | 8 | 5 | 7 | 7 | 5 | 7 | 7 | 6 | 6 | 6 | — | 7 | RTL and Arabic labels render; some fallback controls and checkout need localization. |
| realestate | 7 | 7 | 5 | 7 | 7 | 5 | 7 | 7 | 6 | 6 | 6 | — | 7 | House illustration does not establish a real property inventory. |
| restaurant | 7 | 8 | 5 | 7 | 7 | 6 | 7 | 7 | 6 | 6 | 6 | — | 7 | Food illustration is relevant; real menu content is still required. |
| retail | 6 | 6 | 5 | 7 | 7 | 4 | 7 | 7 | 6 | 6 | 6 | — | 7 | Generic package illustration misses the stationery concept. |
| technology | 7 | 7 | 6 | 7 | 7 | 5 | 7 | 7 | 6 | 6 | 6 | — | 7 | Laptop artwork communicates technology and misses workflow software detail. |
| travel | 7 | 7 | 6 | 7 | 7 | 6 | 7 | 7 | 6 | 6 | 6 | — | 7 | Desert artwork matches the brief; travel details need merchant input. |
| wellness | 7 | 7 | 5 | 7 | 7 | 5 | 7 | 7 | 6 | 6 | 6 | — | 7 | Meditation imagery is relevant and visually repetitive. |

These examples fall below the target individually. The image generation option requires a separate approved provider pilot to establish photographic quality and cost. Further review must cover real generated copy, configured products, checkout, bookings, accessible forms and the complete editor.

## Historical baseline

The [PR 120 acceptance record](../ai-builder/acceptance.md) preserves the December 16 paid run of 26 generations and 26 edits, six HTTP retries, and $0.13686075 measured successful-response token cost. It excluded failed-request charges and invoice reconciliation. Historical screenshots and results remain unchanged.

## Test evidence

- API and web production builds passed locally.
- Backend suite passed 44 suites and 347 tests, with 3 database-dependent suites skipped in the default run. Full FFmpeg was needed for WebP encoding.
- The isolated PostgreSQL migration and mocked Playwright builder journey passed across 13 industries, including edit, undo/redo, save/reopen, publishing and mobile navigation.
- Responsive evidence passed 42 site/viewport combinations and 195 page checks.
- Mock tests cover image failure, access, budget reservations, webhook signatures, checkout consent and server-owned prices.
- No real payments, mail, paid model calls, production migrations or production deployments occurred.

## Limitations and launch gates

Hosted staging verification, real provider quality, invoice reconciliation, live payment lifecycle, real delivery and comprehensive accessibility review remain outstanding. The existing restricted production entry point remains the default. The separate commercial entry point and billing/image flags require explicit approval and reviewed configuration before any production activation. Production revision 4d7cd58 and rollback PR 123 remain untouched.

See [commercial implementation report](../../../CYB-commercial-builder-report.md) for operating estimates and approvals.
