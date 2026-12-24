# CYB live acceptance — 24 December 2026

**Decision: NO-GO.** No site has verified independent 9.5/10 acceptance. Production and PR merges remain untouched.

## Evidence

The loopback [acceptance viewer](http://127.0.0.1:4783/) contains published-site links, desktop/tablet/mobile screenshots, before/after pairs, original and proposed candidate scores, and current AI evidence by batch. The [local dashboard](http://127.0.0.1:4175/) uses the isolated QA database. These links require the local services to be running.

The four current sites are synthetic QA publications. Technology, fashion and jewelry reuse verified cached generation outputs with compiler fixes. Restaurant is a fresh live generation. A new live multimodal review assessed every generated page plus up to two representative product details per commerce site. Browser checks covered every discovered product. The affected fashion and restaurant page batches were reassessed after the latest fixes.

## Current automated scores

Scores are weighted by the number of views in each batch. A criterion remains unscored when any batch lacked evidence. These are model assessments, not independent human acceptance. Earlier candidate scores are preserved in the viewer.

| Criterion | Technology | Fashion | Jewelry | Restaurant |
|---|---:|---:|---:|---:|
| prompt adherence | 10.00 | 10.00 | 10.00 | 10.00 |
| industry relevance | 10.00 | 10.00 | 9.78 | 10.00 |
| originality | 7.29 | 7.86 | 8.00 | 7.00 |
| layout | 7.86 | 8.43 | 8.89 | 8.00 |
| typography | 7.86 | 8.57 | 9.00 | 8.67 |
| imagery | 8.71 | 9.14 | 9.33 | 8.33 |
| brand consistency | 9.57 | 9.00 | 9.56 | 9.67 |
| responsive design | 8.00 | 7.86 | 8.44 | 7.67 |
| accessibility | Unscored | Unscored | Unscored | Unscored |
| navigation and functionality | Unscored | 7.71 | Unscored | 8.67 |
| content | 8.71 | 8.86 | 9.11 | 9.67 |
| editing | Unscored | Unscored | Unscored | Unscored |
| SEO | Unscored | 7.14 | Unscored | Unscored |

## Verified functionality

- Backend and frontend regression suites, builds, and changed-file lint passed. Full-repository lint still reports 24 pre-existing errors in untouched files.
- Authenticated generation, editing, saving, reopening, preview, undo/redo, publishing and republishing passed in isolated QA. Synthetic cash-on-delivery orders and a restaurant booking were submitted and checked in the QA database.
- Browser evidence covers 192 page/viewport combinations at 1440, 768 and 390 pixels, including discovered product pages. Automated axe, broken-image and overflow checks reported no flags in these captures. Keyboard skip/menu checks passed at eight viewports. Menu prices were also checked at 320, 390, 768 and 1440 pixels.
- The collection image toggle was saved, reopened and the original local draft restored. Menu category links were checked in the browser.

## Remaining acceptance work

Originality, complete-page composition and responsive design remain below target. Fashion hero art direction differs from its neutral catalog; technology uses a labeled illustrative workspace; restaurant mobile menu remains lengthy. Real merchant photos and product screenshots are needed when authentic imagery is required. Independent human visual review and manual screen-reader listening remain outstanding. Automated accessibility checks do not establish compliance.

## Spending

Conservative estimated exposure is $15.467682 of the $27 cap, leaving $11.532318. The provider ledger includes $5.276731 settled estimates and $9.853026 in 12 unresolved holds. Job estimates and holds are included with verified overlap removed. Five unmatched positive job entries remain conservatively counted. These figures are usage estimates, not provider invoices. No historical uncertain hold was released.

## Scope

No production deployment, payment activation, merge or production data changes were made. The local QA provider bridge uses the existing cumulative ledger, reserves before dispatch and does not retry uncertain requests.
