# PR #124 visual root-cause review

**NO-GO.** No site meets 9.5/10. The screenshots show non-billable replays of saved pilot models, with revised art direction. They do not demonstrate fresh AI output from the new schema.

## Evidence and ratings

The earlier ratings come from the [previous review](../commercial-paid-pilot-20261220/quality-scores.json). The new ratings are provisional judgments from the same reviewer, using the calibration below. Changes in calibration limit direct score comparisons. [Criterion ratings](quality-scores.json) · [Measurements](measurements.json).

| Website | Previous | Current | Remaining weakness | Evidence |
|---|---:|---:|---|---|
| Pearl Thread Studio | 7.62 | 7.54 | Wide pearl image supports the subject. Process detail and authentic restoration examples are missing. | [Before](../commercial-paid-pilot-20261220/after/screenshots/1-desktop.jpg) · [Desktop](final/screenshots/1-desktop.jpg) · [Tablet](final/screenshots/1-tablet.jpg) · [Mobile](final/screenshots/1-mobile.jpg) |
| Northline Metal Studio | 7.62 | 7.54 | Silver cuff is relevant. Gallery layout still resembles the outerwear split. No commission portfolio. | [Before](../commercial-paid-pilot-20261220/after/screenshots/2-desktop.jpg) · [Desktop](final/screenshots/2-desktop.jpg) · [Tablet](final/screenshots/2-tablet.jpg) · [Mobile](final/screenshots/2-mobile.jpg) |
| Mendline Atelier | 7.62 | 7.62 | Wide sewing photograph and process list fit alterations. Individual garment cases remain absent. | [Before](../commercial-paid-pilot-20261220/after/screenshots/3-desktop.jpg) · [Desktop](final/screenshots/3-desktop.jpg) · [Tablet](final/screenshots/3-tablet.jpg) · [Mobile](final/screenshots/3-mobile.jpg) |
| Little Layer Studio | 7.46 | 7.31 | Object-led illustration fits rainwear but does not establish actual inventory, materials or sizing. | [Before](../commercial-paid-pilot-20261220/after/screenshots/4-desktop.jpg) · [Desktop](final/screenshots/4-desktop.jpg) · [Tablet](final/screenshots/4-tablet.jpg) · [Mobile](final/screenshots/4-mobile.jpg) |
| Green Counter | 7.46 | 7.23 | Food image is an ingredient still life. No current takeaway menu or packaging evidence. | [Before](../commercial-paid-pilot-20261220/after/screenshots/5-desktop.jpg) · [Desktop](final/screenshots/5-desktop.jpg) · [Tablet](final/screenshots/5-tablet.jpg) · [Mobile](final/screenshots/5-mobile.jpg) |
| Morning Courtyard | 7.46 | 7.15 | Arabic reading order is right-to-left. Duplicate page labels and unverified regional menu details need review. | [Before](../commercial-paid-pilot-20261220/after/screenshots/6-desktop.jpg) · [Desktop](final/screenshots/6-desktop.jpg) · [Tablet](final/screenshots/6-tablet.jpg) · [Mobile](final/screenshots/6-mobile.jpg) |
| Quiet Skin Studio | 7.54 | 7.38 | Process layout fits consultation. Serum imagery cannot establish fragrance-free status or availability. | [Before](../commercial-paid-pilot-20261220/after/screenshots/7-desktop.jpg) · [Desktop](final/screenshots/7-desktop.jpg) · [Tablet](final/screenshots/7-tablet.jpg) · [Mobile](final/screenshots/7-mobile.jpg) |
| Stage Color Studio | 7.62 | 7.54 | Stage palette fits makeup. Actual stage portfolio and appointment configuration are absent. | [Before](../commercial-paid-pilot-20261220/after/screenshots/8-desktop.jpg) · [Desktop](final/screenshots/8-desktop.jpg) · [Tablet](final/screenshots/8-tablet.jpg) · [Mobile](final/screenshots/8-mobile.jpg) |
| Access Signal | 7.46 | 7.38 | Dark interface framing improves distinction. The stock dashboard is not the merchant product. | [Before](../commercial-paid-pilot-20261220/after/screenshots/9-desktop.jpg) · [Desktop](final/screenshots/9-desktop.jpg) · [Tablet](final/screenshots/9-tablet.jpg) · [Mobile](final/screenshots/9-mobile.jpg) |
| Stock Pulse | 7.54 | 7.38 | Warehouse image fits operations. It cannot demonstrate the software. Arabic product terminology needs review. | [Before](../commercial-paid-pilot-20261220/after/screenshots/10-desktop.jpg) · [Desktop](final/screenshots/10-desktop.jpg) · [Tablet](final/screenshots/10-tablet.jpg) · [Mobile](final/screenshots/10-mobile.jpg) |

## Calibration and root causes

The prior scores were manually assigned using repeated default values for shared editor controls, metadata generation and typography. Originality and brand ratings were not supported by independent comparisons, and content scores masked repeated copy. The previous numeric precision reflects averaging integer judgments, not measurement precision. This review still has one reviewer. Independent reviewers and real merchant evidence remain necessary.

Use 0 for absent or broken, 5 for partial, 8 for strong with identifiable gaps, and 10 only for verified excellence. Intermediate scores require a written reason. Score each criterion separately. Require no critical failures and at least 9.5 for every site. Missing evidence prevents acceptance. Review disagreements against screenshots and recorded tasks before averaging.

| Criterion | Evidence and limitation |
|---|---|
| Prompt adherence | Compare each supplied brief with rendered pages and claims. |
| Industry relevance | Compare image subjects and actual business tasks. |
| Originality | Compare profiles, compositions and screenshots across briefs. Five profiles still repeat. |
| Layout | Inspect desktop, tablet and mobile hierarchy and crops. |
| Typography | Inspect line breaks, language support and font choice. |
| Imagery | Stock and illustrations illustrate subjects. Merchant authenticity remains unverified. |
| Brand consistency | Compare palette, name, typography and logo across pages. No pilot supplied a logo. |
| Responsive design | Inspect the three viewport captures and overflow checks. |
| Accessibility | Review browser accessibility trees, focus and axe results. Real assistive technology remains unverified. |
| Navigation and functionality | Inspect internal links and regression results. Real catalogues and availability need setup. |
| Content | Compare page word counts and pairwise Jaccard overlap. Overlap is a signal, not a quality score. |
| Editing | Inspect saved edits and editor regressions. Per-site merchant editing still needs hands-on review. |
| SEO | Check title and description lengths and uniqueness. Search outcomes cannot be established locally. |

## Implementation

The builder now selects visitor-task profiles for objects, process, scenes, interfaces and editorial work. Profiles affect composition, image treatment, hierarchy and page layout. The structured plan requests distinct home invitations and an optional useful journey page. Full offerings stay on their destination page. Existing websites retain their stored design. The schema and instructions change future generation, which has not been live-tested.

The authenticated designer accepts verified business facts and up to eight uploaded images with roles and descriptions. The API verifies ownership and image type before generation. Logos and hero images are applied directly. Other supplied images enter an editable gallery. Product and menu records remain managed in the business workspace. No product records, claims or reviews are synthesized by onboarding.

## Verification and limits

[Browser results](final/browser-results.json) cover 30 views with zero reported axe violations, overflow, image failures or failed hero navigation. [Accessibility trees](final/accessibility-tree.json) cover ten mobile views, keyboard skip and menu focus. [Mock onboarding](final/merchant-content-test.json) covers upload, roles and removal. Browser trees are not screen-reader speech testing. macOS reported UI automation unavailable, so VoiceOver review remains open. Arabic screenshots and direction were reviewed visually. Native-speaker review remains open.

The saved pilot models contain no new journey or preview fields. Unit tests verify compilation of these fields from mock plans. The replay cannot verify new AI copy, actual merchant assets, or production checkout and booking. Merchant-supplied inventory, menu prices, schedules, portfolio rights, logos and verified claims are needed for authentic business evidence. Generated content can supply layout, hierarchy, navigation, neutral guidance and draft copy.

No new paid AI or image calls were made. Fresh quality testing requires a separately approved itemized plan. Production revision 4d7cd58 and rollback PR #123 remain untouched.

## Local verification checkpoint

- Backend regression passed 386 tests across 50 suites, including the final duplicate-navigation test.
- Frontend Node regressions passed 66 tests. Functional visual Playwright passed 121 tests. Frontend lint and both builds passed.
- The screenshot runner now checkpoints each viewport, retries timed-out captures and resumes in small batches. All 30 viewport checks and 40 captures completed.
- The onboarding upload test uses mocked storage. It does not verify a real merchant storage provider.
- The final duplicate-navigation guard prevents extra generated pages from repeating an existing navigation label. The saved pilot replay retains its original pages.
