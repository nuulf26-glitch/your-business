# Flexible generation pilot

**Commercial acceptance remains NO-GO.** No site reached 9.5/10. PR #124 remains unmerged. Production revision 4d7cd58 and rollback PR #123 are untouched.

## Results

| Brief | Provisional score | Previous related pilot range | Main limitation |
| --- | ---: | --- | --- |
| Jewelry | Unscored | 7.38–7.81 | Generation failed before a reviewable site or edit was available. |
| Fashion | 6.85/10 | 7.38–7.81 | Relevant editorial images and a distinct collection grid, but sparse copy and an unconfigured inquiry preview. |
| Restaurant | 6.65/10 | 7.38–7.81 | Relevant food imagery, but the menu repeats the image without actual dishes and booking is not configured. |
| Technology | 6.62/10 | 7.38–7.81 | A workflow graphic and steps are present, but the requested workflow page is absent and the edit changed the home page. |

These are single-reviewer provisional judgments, not directly comparable to the earlier briefs or a controlled improvement measurement. [All 13 criterion ratings and evidence](scores.json) use equal weights and half-point increments. The mean is rounded to two decimals. Missing output is unscored. Critical functional failures independently disqualify a site. Accessibility ratings reflect automated and limited keyboard evidence only. Independent review, spoken screen-reader testing and public metadata verification remain outstanding.

## Execution and budget

The approved model was `gpt-5.4-mini-2026-03-17`. The dedicated staging service ran the authenticated API on loopback with mock/disabled unrelated providers and the flexible feature enabled only in the temporary process. The exact model was available via the provider API. A durable staging database reservation guard capped the run at $0.66, with at most four calls per kind and no automatic retries. The full preflight exercised reservation enforcement in a rolled-back transaction.

Four draft and four layout reservations and three edit reservations were made, totaling **$0.605 reserved**. The jewelry request returned HTTP 400 after two reservations, and its provider usage and raw output were not captured. No jewelry edit was made. Nine successful provider responses have a token-based estimate of **$0.0271005**, using $0.75 per million input tokens and $4.50 per million output tokens. The two unknown requests were reserved at $0.11 combined. The reservation is not an invoice. No image-generation calls or retries were made. See [recorded usage](usage.json).

Fashion's first layout could not compile. The saved provider responses were replayed offline with the placement repair, then its edit was tested once. Restaurant and technology completed generation and edit requests. The repaired fashion draft was not persisted through the original generation endpoint. Hosted service deployment had failed earlier, so this run used the isolated loopback process on the staging service. The public staging deployment is not verified at the final revision.

## Evidence

- [Generated and edited model fixtures](fixtures.json) retain the six renderable states in fashion, restaurant, technology order, followed by the corresponding edited states.
- [Screenshots](screenshots/) cover every available page at desktop, tablet and mobile sizes. The `generated` and `edited` files show the conversational edit comparison. There is no jewelry screenshot.
- [Contrast before](contrast-before/) preserves the restaurant screenshots before the renderer opacity fix.
- [Browser results](browser-results.json) record 48 page/viewport checks with no final axe violations, overflow, broken images, JavaScript errors or missing primary headings. Eighteen keyboard navigation checks moved focus to the main region. These checks do not establish full accessibility compliance or working payment and booking integrations.
- The renderer also received a responsive heading size fix for narrow overlay panels. The screenshots in the main directory reflect the final local renderer.

## Corrections and remaining work

A deterministic layout repair lifts root-only sections out of generated grids while preserving order. Unexpected fields, invalid layout values and unknown sections remain rejected. A named-page guard now rejects edits to a missing page instead of modifying another page. These corrections have local regression coverage and have not been validated with a new paid generation. The restaurant contrast correction was verified on the saved rendered outputs.

The generation failure, thin secondary pages, generic visual rhythms, incomplete business data and editing targeting remain launch blockers. Merchant-owned photos, actual menus and availability, configured inquiry or booking endpoints, and software screenshots require merchant input. The pilot did not verify published business transactions. No further paid calls are authorized by this report.

## Reproduce locally

Run `npm --prefix backend test`, `npm run lint`, `npm run build` and `npm --prefix backend run build`. Start Vite on port 4181 and run `CHROMIUM_PATH=/path/to/chrome node tests/design-qa/flexible-pilot-review.mjs`. This reads the saved fixtures and makes no provider calls. Screenshots default to the ignored artifacts directory. Set `CYB_REVIEW_DIR` to select another output directory.
