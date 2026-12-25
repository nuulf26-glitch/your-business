# Visual correction root-cause audit

## Decision

NO-GO for visual acceptance. The 9.5/10 requirement is unchanged. Paid generation is paused. No fresh model output or independent human acceptance is claimed by this audit.

## Evidence

The saved final-20261224-g candidates contain 270 full-page captures at 1440, 768 and 390 pixels, including product pages where applicable. Each site's `candidates/manifest.json` maps captures to versions and viewports. The accompanying `assessment.json` records the original model review, reassessment, comparison and selected version. These files and the new captures remain in the private local QA directory.

| Site | Saved captures | Historical paired mean, original → proposed | Comparable criteria | Regressed criteria | Original applied actions | Offline replay actions |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Fashion | 108 | 8.45 → 8.32 | 11 | 7 | 4 | 6 |
| Jewelry | 108 | 8.89 → 8.53 | 10 | 8 | 4 | 7 |
| Restaurant | 18 | 8.50 → 8.23 | 11 | 5 | 2 | 2 |
| Technology | 36 | 7.97 → 7.97 | 10 | 3 | 5 | 2 |

Means use only criteria scored in both versions. The historical system rejected all four candidates. The offline replay reuses the original proposals with the new compiler and browser measurements. Action counts are not quality scores. No new model reassessment exists for these replayed versions.

## Findings

- **Reviewer and scoring.** The old prompt requested action names plus layout fields, but saved responses frequently used layout names directly as actions. Examples include `catalog-grid`, `selection-folio` and `service-index`. The response also contained repeated `standard` suggestions, which often described no defect. The compiler ignored these or applied only a narrow subset. Initial originality scores ranged from 7–8 across nine fashion batches and nine jewelry batches, and were 7 in both restaurant batches and all three technology batches. Other scores varied more, such as technology imagery from 4–8. These are coarse model judgments, not proof of systematic reviewer bias. The old global average weighted batches equally and could mask a failing page. There is no blind human calibration or repeated controlled review to separate scoring noise from real change.
- **Correction reasoning.** The technology response proposed both split and image-first for the same text-only hero. The old adapter applied them sequentially, even though changing a hero arrangement cannot create an image. Other text-only technology heroes received image-first suggestions with no local image. The restaurant response described a dark, cropped second image and requested a wide diptych. Wide only removed inset padding and did not change the paired mobile structure.
- **Translation and composition.** The previous adapter could not apply a responsive grid specification, despite the editor and renderer already supporting one. It accepted the first eight applicable edits in response order. The new adapter recognizes unambiguous legacy layout names, rejects conflicting valid proposals, prioritizes structural actions, and supports validated native grid tracks and child spans. A reviewer can select an existing same-page image for a text-only hero. The exact original media record is checked during comparison, and source content remains intact. There is no way to create a relevant missing image from layout instructions alone.
- **Mobile.** Browser measurement identified one materially clipped story image in the restaurant's original mobile view. The new mobile stack option preserves natural image aspect ratios without changing desktop composition. The renderer reports measured clipping and the correction adapter can request the native mobile treatment without an additional provider call. The replay removed that measured risk. The source photo remains dark, and its suitability still requires review.
- **Comparison.** The new review context includes only the pages in the screenshot batch, native targets and available choices. Instructions require evidence by page and viewport, consistent scoring anchors and explicit source selection. Blank evidence is unscored. Batch-level criteria are retained, and a regression or missing previously scored evidence in a matching batch blocks acceptance even when the average rises. This prevents some false acceptances. The existing 13 criteria and 9.5 threshold remain unchanged.

## Offline evidence

Run `NODE_ENV=test DATABASE_URL=postgresql://cyb_e2e@127.0.0.1:55440/cyb_live_qa node scripts/local-qa/audit-visual-correction.cjs fashion jewelry restaurant technology` with the local renderer on port 4789 and the built backend/frontend. The script reads the isolated synthetic QA database, verifies owned media checksums and blocks external browser requests. It writes checkpointed captures and `report.json` under each site's `correction-audit-local` directory.

The replay produced 39 new captures across three viewport widths. No broken images or horizontal overflow were detected in those captures. This is limited browser evidence, not a visual or accessibility acceptance score. The saved original and new restaurant mobile views can be inspected here

- [Original restaurant mobile](../.local-qa/live-provider/final-20261224-g/restaurant/candidates/v0-page-0-390.png)
- [Offline corrected restaurant mobile](../.local-qa/live-provider/final-20261224-g/restaurant/correction-audit-local/after-page-0-390.png)

The replay is based on saved model suggestions. It does not demonstrate that a fresh reviewer will select the new grid or image actions, nor that the new candidates exceed the original designs. The previous screenshots remain intact. A human visual and assistive-technology review is still needed.

The final local verification passed 521 backend tests with three skipped, 84 frontend and local QA tests plus the new pause-guard test, and 121 browser regression tests. Both builds passed. Repository-wide lint still reports 21 errors in unchanged files, including existing React effect and test configuration errors.

## Spending reconciliation

The read-only `scripts/local-qa/audit-spend.cjs` audit reports micro-USD estimated usage, not an invoice.

| Ledger item | USD |
| --- | ---: |
| Provider settled | 11.554472 |
| Provider unresolved, 12 entries | 9.853026 |
| Job settled | 7.904824 |
| Job unresolved | 0.438587 |
| Matched duplicate settled usage | −5.698170 |
| Conservative exposure | 24.052739 |
| Remaining under $27 cap | 2.947261 |

The audit matched 392 entries by model and token usage and six by unique generated heading and amount. Twenty-two positive job entries remain unmatched. Provider holds include a $5 image reservation and other uncertain requests. No provider invoice or organization billing export was available to settle those holds. No holds were released and no new paid requests were made. The local QA pause marker prevents new provider dispatch after restarts; the dashboard API was restarted in dry-run mode.

## Remaining work

Fresh reviewer behavior, actual quality improvement and the 9.5 target remain unverified. The historical technology pages without suitable same-page imagery need authentic assets or separately authorized generation. Independent visual, keyboard and screen-reader acceptance remains open. Resume paid validation only after an owner decision and a justified bounded test plan. Production and rollback branches remain untouched.
