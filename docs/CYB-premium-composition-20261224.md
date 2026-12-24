# Premium composition benchmark and implementation

## Benchmark observations

Public sites were inspected in Chrome at desktop and mobile widths where available. These observations describe design capabilities. No benchmark code, imagery or copy was imported into CYB.

| Benchmark | Observed design and journey | Gap in the previous CYB compiler |
| --- | --- | --- |
| [TOTEME dresses](https://toteme.com/en-int/collections/dresses) | The desktop collection starts with a model-led view alongside clean product images, compact labels, category navigation and a view-density control. Mobile collection inspection was limited by consent and loading. | A single fixed catalog treatment could not express a curated editorial sequence, and alternate product images were not directly browsable in the listing. |
| [Catbird rings](https://www.catbirdnyc.com/jewelry/designer-jewelry/rings.html) | The collection uses a clear category title, breadcrumbs, product-family links and a filter control. Some product images were still loading during inspection. Mobile visual inspection was incomplete. | The catalog lacked a specification-led index distinct from the featured collection. |
| [The Fat Duck journey](https://thefatduck.co.uk/the-journey) and [reservations](https://thefatduck.co.uk/book-your-ticket) | The journey pairs an expressive visual with a short narrative and distinct menu and booking actions. The reservation page exposes hours and contact information. Mobile inspection was limited by the consent overlay and a navigation timeout. | The fixed section renderer could not vary the relationship of narrative and multiple images or specify an independent mobile image treatment. |
| [Linear](https://linear.app/) and [pricing](https://linear.app/pricing) | The homepage shows the product interface at useful scale. Pricing uses aligned plan columns on desktop and individual plans on mobile. Product navigation and calls to action remain prominent. | Generic imagery and a universal grid could not carry product-specific visual evidence. The existing plan comparison still depends on the merchant's supplied data. |

This is a limited observational review. It does not establish a numerical quality benchmark or the usability of every external interaction. Cartier blocked browser access and was excluded.

## Implemented capabilities

- The structured generation schema can choose an editable image story for about, text and gallery sections. Single plates, paired views, sequences and text-led spreads have distinct compositions. Desktop text placement and mobile image presentation are separate controls.
- The compiler resolves only authorized asset IDs and bounds the story to the available images. Invalid or unavailable choices fall back without creating assets or facts.
- The generator can select a product index or curated mosaic as well as existing catalog views. The index keeps product information and actions together. The mosaic has a separate mobile composition.
- Catalog cards with multiple images expose keyboard-accessible previous and next controls. Product links, prices, cart actions, catalog records and navigation remain native.
- The editor exposes the story layout, mobile presentation, desktop text position and catalog treatment. Published models validate the allowed values. Existing websites retain their original layout unless edited.
- The visual review can propose only supported catalog treatments. Candidate rejection and merchant-data safeguards remain in place.

## Evidence and limitations

The [local comparison viewer](http://127.0.0.1:4786/) shows full-page desktop and mobile screenshots from synthetic compiler responses for fashion, jewelry, restaurants and technology. The before and after use identical supplied content. The product-detail preview uses the shared product gallery and a visual preview shell. Browser checks record image loading, overflow, automated accessibility findings and keyboard image switching.

These are non-billable mock outputs for fresh briefs. The provider was not called. They establish rendering capability and compiler behavior, not that a live model reliably selects the best composition. No independent human score or 9.5/10 acceptance has been established. Remaining limitations include the quality and diversity of authorized imagery, provider choices and the absence of independent complete-site visual and screen-reader review.

The existing $27 budget was untouched in this work. The previously reported conservative exposure was $15.779884, with $11.220116 remaining and historical holds retained.

## Verification

- Backend regression suite passed 503 tests, with 3 skipped.
- Frontend unit suite passed 78 tests. The production build and lint of the changed frontend files passed.
- The repository-wide lint command still reports 23 errors in unchanged files, including existing effects and test configuration.
- The comparison contains 68 full-page images across four synthetic sites, including product detail previews where applicable. All 34 after images passed the automated axe checks used by the script, with no detected page overflow or broken images. Eight page and viewport checks exercised keyboard image switching.
- Human visual and screen-reader acceptance remains outstanding. Automated checks do not establish the 9.5/10 target.
