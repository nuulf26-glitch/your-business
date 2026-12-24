# CYB live AI builder acceptance — 24 Dec 2026

## Decision

**NO-GO for the 9.5/10 design acceptance target.** Fashion and jewelry completed authenticated AI generation, visual correction, conversational editing, save/reopen, undo/redo, preview, publish and republish in the isolated local QA app. Restaurant generated and published from its saved AI output after conversational editing returned HTTP 400 and was not retried. Technology remains blocked at an unresolved visual-review request. No score below is human acceptance.

## Journey status

| Industry | Journey | Status |
| --- | --- | --- |
| Fashion | AI generation, 9 pages plus 4 products, correction, AI edit, manual editor history, save/reopen, preview and republish | Completed, quality below target |
| Jewelry | AI generation, 8 pages plus 4 products, correction, AI edit, manual editor history, save/reopen, preview and republish | Completed, quality below target |
| Restaurant | AI generation and correction, HTTP 400 on conversational edit, manual edit/save/reopen and republish | Published from saved AI output. Failed edit was not retried |
| Technology | Generation and first review, then unresolved visual-review dispatch | Pending provider checkpoint, no retry |

The QA marker used in manual editing was removed by restoring the saved AI outputs before final screenshots.

## Scores from complete rendered websites

The integrated multimodal reviewer scored page batches before and after the automatic correction pass. These are automated model assessments. Dashes mean the reviewer marked evidence unverified. Means exclude unscored criteria and are descriptive only because criterion coverage varied between passes.

| Industry | First mean | Final mean | Scored first → final | Final criterion scores |
| --- | ---: | ---: | ---: | --- |
| Fashion | 8.22 | 7.89 | 9 → 10 of 13 | Prompt 8.57, industry 9.29, originality 6.29, layout 7.86, typography 8.43, imagery —, brand 8.71, responsive 7.71, accessibility —, navigation/function 7.43, content 7.57, editing —, SEO 7.00 |
| Jewelry | 7.98 | 8.15 | 10 → 9 of 13 | Prompt 9.00, industry 9.17, originality 6.33, layout 7.67, typography 8.83, imagery —, brand 9.33, responsive 8.00, accessibility —, navigation/function 7.33, content 7.67, editing —, SEO — |
| Restaurant | 8.35 | 8.50 | 10 → 10 of 13 | Prompt 9.50, industry 10.00, originality 6.25, layout 8.25, typography 9.00, imagery —, brand 10.00, responsive 8.25, accessibility —, navigation/function 7.50, content 8.50, editing —, SEO 7.75 |
| Technology | 7.33 first pass | Not completed | 9 of 13 | Prompt 8.17, industry 7.17, originality 5.17, layout 8.00, typography 7.83, imagery —, brand 8.00, responsive 7.67, accessibility —, navigation/function 7.50, content 6.50, editing —, SEO — |

The correction system recorded 3 fashion, 5 jewelry and 5 restaurant changes. First-to-final model means did not show consistent improvement. Fashion fell 0.33 with one additional criterion scored. Jewelry rose 0.17 with one fewer criterion scored. Restaurant rose 0.15 with the same count. These values do not establish substantial improvement toward 9.5. The batch-based scoring method is imperfect because evidence coverage varies.

Visible issues include a fashion hero photo unrelated to the catalog products, blank product image tiles, a large hero and repeated calls to action. Jewelry uses a cohesive serif and warm palette, but the page composition remains familiar, with a dominant hero and repeated commission calls to action. The restaurant looks coherent but still scores poorly on originality and layout. Technology has no final corrected score or published output.

## Browser and accessibility checks

- Fashion: 26 page/viewport combinations across 9 pages and 4 product pages.
- Jewelry: 16 combinations across 8 pages and 4 product pages.
- Restaurant: 16 combinations across 8 pages.
- Automated axe checks reported zero WCAG 2.1 A/AA violations, broken HTML image elements, and horizontal-overflow flags in the checked combinations.
- Editor checks confirmed undo/redo, preview, save, reopen and republish on fashion and jewelry, and the same editor controls on the restaurant manual fallback.
- No independent human designer or accessibility review has accepted the sites. VoiceOver, screen-reader usability, keyboard navigation across published stores, and complete order or booking submission remain unverified. Axe results do not prove those areas.

## Local previews and screenshot evidence

These are local, isolated synthetic QA websites, not hosted staging links.

- [Fashion preview](http://127.0.0.1:4175/store/live-qa-fashion)
- [Jewelry preview](http://127.0.0.1:4175/store/live-qa-jewelry)
- [Restaurant preview](http://127.0.0.1:4175/store/live-qa-restaurant)
- [Fashion before correction, desktop](../../.local-qa/live-provider/evidence/fashion/before-home-1440.png)
- [Fashion after correction, desktop](../../.local-qa/live-provider/evidence/fashion/after-home-1440.png)
- [Fashion final mobile screenshot](../../.local-qa/live-provider/evidence/fashion/home-audit-390.png)
- [Jewelry before correction, desktop](../../.local-qa/live-provider/evidence/jewelry/before-home-1440.png)
- [Jewelry after correction, desktop](../../.local-qa/live-provider/evidence/jewelry/after-home-1440.png)
- [Jewelry final mobile screenshot](../../.local-qa/live-provider/evidence/jewelry/home-audit-390.png)
- [Restaurant before correction, desktop](../../.local-qa/live-provider/evidence/restaurant/before-home-1440.png)
- [Restaurant after correction, desktop](../../.local-qa/live-provider/evidence/restaurant/after-home-1440.png)
- [Restaurant final mobile screenshot](../../.local-qa/live-provider/evidence/restaurant/home-audit-390.png)

Each evidence directory also contains page-by-page desktop and mobile screenshots, product-page screenshots, browser audit data and the exact page criteria. Paired screenshots use the stored pre-correction and post-correction website models with the same local renderer.

## Spend ledger

| Ledger state | Amount counted against the cap |
| --- | ---: |
| Verified completed usage | $3.825413 |
| Uncertain network-failure holds | $9.746032 |
| Reserved/in-flight | $0.238750 |
| Total accounted | $13.810195 |
| Remaining under cumulative $27 cap | $13.189805 |

The latest technology request has a remote pending dispatch marker and no saved completion. The associated reservation remains unresolved. Older uncertain reservations remain held. None was refunded or retried.

## Regression results

- Backend Jest: 477 passed, 3 skipped.
- Shared/frontend Node suite: 76 passed.
- Playwright browser suite: 121 passed using the installed Chrome executable.
- Git diff whitespace check: clean.

## Remaining acceptance blockers

1. No final website reaches 9.5 across the 13 criteria.
2. Technology review is still pending. A read-only staging audit found no completion, so retrying risks a duplicate charge.
3. Restaurant conversational edit returned HTTP 400; its exact response text was not captured and it was not retried.
4. Independent human visual acceptance and VoiceOver review are missing.
5. Full live shopping/checkout and booking submission have not been completed.
6. The provider calls used an authorized credential through a staging SSH bridge, but the application journey ran in the local isolated QA app, not a hosted staging deployment.
