# CYB V1 final acceptance

**NO-GO.** No complete website has independently verified 9.5/10 acceptance. Feature scope remains frozen. No paid calls, production changes, merges or payment activation were made.

## Inspect locally

Open the [acceptance viewer](http://127.0.0.1:4791/). It links complete retained sites, original and assessed candidates, current reviewer proposals, page screenshots, contrast comparisons and the [isolated dashboard](http://127.0.0.1:4175/dashboard). Published QA links open the existing isolated application for transaction testing. The retained previews include local compiler fixes and are not newly published sites. Review scores entered in the viewer stay in that browser.

Evidence is in `.local-qa/v1-acceptance-viewer/` and `.local-qa/live-provider/final-20261224-g/v1-contrast-after/` on this workstation. These ignored folders contain synthetic QA assets and are not included in Git. The viewer requires the isolated QA database and local services.

## Contrast review

The 12 flagged views were inspected using rendered screenshots, computed styles and sampled backgrounds. Two desktop image-backed headings remain inconclusive for every possible background pixel. Their sampled ratios were 14.69 and 15.32. Image variation and assistive-technology testing still require human review. The price overlap was caused by a percentage row gap in an auto-height mobile grid. The length-based gap keeps the price inside its section.

| Views | Result |
| --- | --- |
| Fashion mobile pages 8, 10 | Price and action readable in sampled views |
| Fashion mobile pages 9, 11 | Price 1.13 → 4.80 in both after the fix |
| Fashion desktop page 0 | Image-backed text sample 14.69 |
| Jewelry mobile pages 6, 7, 8, 10, 11 | Price and action readable in sampled views |
| Jewelry mobile page 9 | Price 1.13 → 17.24 after the fix |
| Jewelry desktop page 0 | Image-backed text sample 15.32 |

The after-check found zero axe contrast violations across the 12 views and two image-backed incomplete results. This is not a WCAG compliance claim. Ratios use sampled backgrounds and nominal text colors. [Fashion before](http://127.0.0.1:4791/contrast/before/fashion-page-9-full.png) and [after](http://127.0.0.1:4791/contrast/after/fashion-page-9-full.png) show the overlap correction.

## Complete-site visual findings

The viewer contains 66 desktop/mobile captures across 33 pages. No broken images, horizontal overflow or browser errors were detected in those captures. Review included full-page contact sheets and targeted screenshots. The historical averages below are prior model assessments, not new human scores or 13-criterion acceptance.

| Site | Historical original → proposed | Confirmed defect and correction required |
| --- | --- | --- |
| Fashion | 8.45 → 8.32 | Everyday Forms linked to a single different product. The generation fix routes to the collection. Pages 3–5 repeat close crops of the same image. Supply distinct authorized views for each product and collection. |
| Jewelry | 8.89 → 8.53 | Category pages previously repeated the catalog. Existing compiler scoping addresses this. Product pages still repeat the same source image. Supply distinct detail and scale views. |
| Restaurant | 8.50 → 8.23 | Home and reservations repeat the table image and a dark chef image. Replace with suitable authorized imagery. The preview reports booking unavailable, so confirm the configured published booking journey. |
| Technology | 7.97 → 7.97 | Mobile plans now use per-plan rows. Workspace and use-case pages remain text-heavy. Supply authentic product screenshots or demos. Generated journey pages now receive an editable footer. |

The retained-site viewer applies only the historically selected version and targeted fixes. The current reviewer proposal is shown separately. No new complete 13-criterion score has been established. Review prompt adherence, industry relevance, originality, layout, typography, imagery, brand consistency, responsiveness, accessibility, navigation/functionality, content, editing and SEO on each complete site. Leave unverified criteria blank.

## Automatic correction evidence

Rechecked the saved assessments against the saved candidate models. Fashion had seven scored regressions, jewelry nine and technology three. All three are rejected. Restaurant's recorded scores improved on eight criteria, but its saved candidate model and rendered screenshot were identical to the original. It is now rejected as a no-op. The pipeline now requires both a changed model and changed rendered frames before accepting an improvement. Screenshot capture uses reduced motion and disabled animations.

The historical comparison captured 30 desktop/mobile viewport pairs. Link destinations, image loading and horizontal overflow showed no regressions in those pairs. These checks do not prove an improvement in complete-site visual quality. The deterministic mobile price fix improved measured contrast; a qualifying automatic design improvement remains unverified.

## Verification and budget

Focused backend suites passed 49 tests and the backend build passed. The viewer passed the tested axe rules, menu keyboard open/close, collection anchor and evidence-link checks. Earlier checkpoint evidence records 523 backend tests passed with three skipped and 121 browser tests passed. Those full suites were not repeated for this focused change.

No provider calls were made. The previous conservative exposure remains $24.087957 and the authorized remainder $2.912043 of $27. Historical holds remain unresolved and reserved. These are ledger estimates, not invoice totals.

## Commercial launch checklist

- [x] Preserve production revision `4d7cd58`, rollback PR #123 and unmerged development work.
- [x] Keep paid generation paused and preserve historical reservations.
- [x] Review the 12 flagged contrast views and fix the confirmed price overlap.
- [x] Reject unchanged or regressing visual candidates and retain the original.
- [ ] Obtain independent complete-site visual acceptance of at least 9.5/10 per site, with evidence for all 13 criteria.
- [ ] Complete human screen-reader review of reading order, focus, image descriptions, forms, checkout and bookings, including Arabic RTL. Review image-backed contrast in context.
- [ ] Verify configured published restaurant booking and authentic merchant imagery where required. Repeat only affected journeys after fixes.
- [ ] Confirm release-candidate CI and isolated staging results for authentication, isolation, editing, publishing, commerce, bookings, CRM, CMS and SEO.
- [ ] Confirm $20 monthly and $246 lifetime entitlements and the shared first-month-free promotion in non-billable provider test modes. Keep live payments and promotion disabled pending approval.
- [ ] Confirm provider eligibility, webhook handling, refunds and payment activation gates before any live processing.
- [ ] Confirm production migration state read-only, backup retention, key custody, restore readiness and rollback plan. Any production action requires separate approval.
- [ ] Obtain owner approval for merge, deployment and any payment or promotion activation.

## Shortest safe path

Have an independent reviewer inspect the viewer and perform the human assistive-technology checks. Resolve the specific asset and content gaps using authorized merchant information, then retest only changed pages. If the retained evidence still falls below 9.5, keep the launch on hold. No additional paid pilot is justified by the present evidence alone.
