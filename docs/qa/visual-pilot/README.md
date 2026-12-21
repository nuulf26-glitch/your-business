# Live visual pilot

Four generated sites were rendered locally using the editable website renderer.
The paired JPEGs show the homepages before and after the screenshot review.
Full-resolution, all-page desktop/tablet/mobile screenshots and editable models
remain in the local ignored `artifacts/visual-builder` directory.

| Site | Before | After | Remaining weakness |
| --- | --- | --- | --- |
| Jewelry | [Before](jewelry-before.jpg) | [After](jewelry-final.jpg) | Readability recovered from a broken overlay; still-life props and a prominent Studies action dilute the independent atelier and commission brief. |
| Fashion | [Before](fashion-before.jpg) | [After](fashion-final.jpg) | Relevant tactile imagery and restrained typography; the assessment conversation remains thin on the process page. |
| Restaurant | [Before](restaurant-before.jpg) | [After](restaurant-final.jpg) | Warm imagery and Arabic RTL rendering; the hero remains text-heavy and some copy describes reading direction. |
| Technology | [Before](technology-before.jpg) | [After](technology-final.jpg) | Relevant positioning; lifestyle imagery and a single paragraph do not show the requested product workflow. |

These are reviewer observations from the live screenshot review, not an
independent certification. No site is accepted at 9.5/10. The model reviewed
limited views and cannot establish full-site quality or screen-reader usability.
The additional targeted editing attempts were verified separately, including
unchanged non-target page content.

## Verification

- `final-browser-review.json` records the rendered page/device checks, axe
  findings, image loading, overflow, headings, RTL and navigation checks.
- `edit-browser-review.json` records desktop/mobile rendering and scoped edits.
- `costs.json` records cumulative local reservations and provider-usage
  estimates. The estimate is $0.532943, with $22.767820 reserved against the
  $27 cap and no unknown usage. Reconcile against provider billing for actual
  charges. Reservations are conservative and are not charges.
- Manual screen-reader listening and independent design acceptance remain open.

Run the local gallery using the instructions in
`scripts/visual-builder/README.md`. The revised generation instructions
were added after the pilot and have not been validated with fresh paid output.
