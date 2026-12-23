# Complete-site quality review

**Acceptance: NO-GO.** No site has demonstrated 9.5/10 across all 13 criteria. Functional replay passed in disposable local staging. Human design acceptance and manual accessibility review remain outstanding. No production changes were made.

## Evidence and scope

The four briefs in `tests/isolated-backend/rich-cases.cjs` used synthetic merchant records from `tests/fixtures/rich-merchant-catalogs.cjs`. Fashion has 24 products, jewelry 18, restaurant 28 dishes and drinks in five categories, and technology three plans, three integrations, two demonstrations and three use cases. Prices, stock, specifications, hours and claims are fictional QA data. Editorial photographs are illustrative and sometimes reused or mismatched to the fictional products. They cannot establish product authenticity. Production merchants must supply authorized product imagery and verify their commercial facts.

Four fresh AI drafts and four layouts were generated using the approved staging provider. The final pages include deterministic catalog integration and repairs applied to those saved outputs. The technology use cases were populated from the supplied catalog after generation. These are not four untouched model outputs. No image generation was purchased.

Each directory contains the generated editable model, page-to-route mappings and screenshot filenames in `evidence.json`, desktop/tablet/mobile screenshots, and current contact sheets. Long screenshots are split into numbered parts where needed. Product screenshots cover first and last products for the two stores. The before-home images show the initial rendered drafts. The after images reflect the final compiler and UI. This is a before/after engineering comparison, not a controlled model experiment.

| Site | Desktop | Mobile | Full evidence |
| --- | --- | --- | --- |
| Fashion | [Home](fashion/page-0-desktop.jpg) | [Home](fashion/page-0-mobile.jpg) | [Pages](fashion/evidence.json) · [Current overview](fashion/review-desktop.jpg) · [Before](fashion/before-home-desktop.jpg) |
| Jewelry | [Home](jewelry/page-0-desktop.jpg) | [Home](jewelry/page-0-mobile.jpg) | [Pages](jewelry/evidence.json) · [Current overview](jewelry/review-desktop.jpg) · [Before](jewelry/before-home-desktop.jpg) |
| Restaurant | [Home](restaurant/page-0-desktop.jpg) | [Home](restaurant/page-0-mobile.jpg) | [Pages](restaurant/evidence.json) · [Menu](restaurant/page-1-desktop.jpg) · [Before](restaurant/before-home-desktop.jpg) |
| Technology | [Home](technology/page-0-desktop.jpg) | [Home](technology/page-0-mobile.jpg) | [Pages](technology/evidence.json) · [Demos](technology/page-1-desktop.jpg) · [Before](technology/before-home-desktop.jpg) |

## Assessment

The separate automated reviewer saw earlier screenshots, before final pagination, comparison controls and demo deduplication. Its original contact sheets are named `review-assessment-*.jpg` and its evidence and limitations are in each `automated-review.json`. The current contact sheets reflect the final replay. Scores below are provisional historical assessments, not verified scores for the final revision. A technology review request failed with uncertain provider usage and was not retried. Editing was unscored because screenshots do not establish editing quality. The reviewer shares a model family with the generator and is not an independent human reviewer. Accessibility ratings reflect automated evidence only.

| Criterion | Fashion | Jewelry | Restaurant | Technology |
| --- | ---: | ---: | ---: | ---: |
| prompt adherence | 9 | 9 | 9 | Unscored |
| industry relevance | 9 | 9 | 9 | Unscored |
| originality | 8 | 8 | 8 | Unscored |
| layout | 9 | 8 | 8 | Unscored |
| typography | 8 | 8 | 8 | Unscored |
| imagery | 8 | 9 | 8 | Unscored |
| brand consistency | 9 | 9 | 9 | Unscored |
| responsive design | 9 | 9 | 9 | Unscored |
| accessibility | 9 | 8 | 8 | Unscored |
| navigation and functionality | 8 | 8 | 8 | Unscored |
| content | 8 | 8 | 9 | Unscored |
| editing | Unscored | Unscored | Unscored | Unscored |
| SEO | 9 | 9 | 8 | Unscored |

The 12 scored criteria average 8.58, 8.50 and 8.42 respectively. These partial means cannot satisfy the 13-criterion gate. Technology has no automated score. A local visual inspection of the current technology pages found coherent reporting-oriented content and a working plans table, but the interface illustration is illustrative and the inquiry and integration pages remain visually conventional. Verify the current pages individually with a human reviewer before acceptance.

The fashion review found conventional product grids and repetitive mobile stacking. Pagination and two-column mobile grids reduce browsing length, while photography still lacks item-specific authenticity. Jewelry needed a direct comparison journey. The final catalog now supports selecting up to three products for material, dimensions, measurements and price comparison. The restaurant review found hierarchy and mobile layout serviceable, with limited item photography and conventional menu composition. Technology had duplicate catalog galleries inside nested groups. The compiler now renders each complete demo catalog once per page. Richer visual storytelling and verified merchant-specific assets remain opportunities.

## Verification

The backend build and regression suite passed with 460 tests passed and 3 skipped. The frontend production build passed. The four isolated browser suites passed, followed by a targeted technology replay after demo deduplication. They exercised 31 published routes at three viewport sizes, including product detail screenshots, catalog pagination, comparison, gallery selection, menu dietary details, plans and use cases. All 93 route/viewport captures reported no horizontal overflow and all images loaded. Automated axe checks on desktop and mobile reported no violations on these captures. This does not verify screen-reader behavior or establish WCAG compliance.

The tests create disposable local PostgreSQL data and authenticated QA accounts. They save and publish locally. They do not establish hosted staging acceptance or human approval. Existing tests cover editing and authorization separately. A live fresh-prompt generation test cannot establish general quality across all future briefs.

## Budget

The durable ledger records $0.438198 of estimated usage for the 11 completed calls in this run, including $0.338635 for generation and layout and $0.099563 for the three completed reviews. The technology review retains a $0.234433 uncertain reservation. Across all historical runs, estimated exposure including unresolved holds is $3.283780, of which $1.221918 is held. The $27 cumulative cap remains in force. These are usage-based estimates and conservative reservations, not invoice reconciliation. No uncertain hold was released or retried.

## Reproduction

Run `npm run build` in `backend`, then `bash scripts/acceptance-rich-commercial.sh replay` from the repository root. The replay uses saved outputs and does not call the provider. A site name may be supplied after `replay` for a targeted run. Replay requires the local ignored checkpoint files. The committed generated JSON and screenshots remain available for inspection without those files. Never invoke the live scripts to reproduce this evidence without checking spending authorization and outstanding holds.
