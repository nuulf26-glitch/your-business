# Visual redesign review

The paired viewport screenshots show the previous and revised homepages.
The models and generated image assets are included for local inspection.
Jewelry and fashion use fresh AI drafts followed by local corrections.
Restaurant and technology use fresh drafts, visual review and local corrections.
Technology used the validated fallback layout after the planner returned an invalid plan.

The model scorecards are preliminary screenshot-based judgments. They do not
establish independent acceptance. The mean over scored criteria excludes null
criteria and is not comparable to a complete 13-criterion acceptance score.

| Site | Previous | Revised | Remaining issue |
| --- | --- | --- | --- |
| Jewelry | [Before](images/live-jewelry-baseline-viewport.jpg) | [After](images/live-jewelry-accepted-viewport.jpg) | Gallery restraint and inquiry prominence |
| Fashion | [Before](images/live-fashion-baseline-viewport.jpg) | [After](images/live-fashion-accepted-viewport.jpg) | Contact navigation needs confirmation |
| Restaurant | [Before](images/live-restaurant-baseline-viewport.jpg) | [After](images/live-restaurant-accepted-viewport.jpg) | Text hierarchy and menu specificity |
| Technology | [Before](images/live-technology-baseline-viewport.jpg) | [After](images/live-technology-accepted-viewport.jpg) | Concept illustration and product specificity |

See model-scores.json for individual criteria and evidence. The technology
screenshot preceded removal of the generic image caption. Automated checks
in evidence-review.json cover all 11 pages at three viewport sizes. Manual
screen-reader and independent design acceptance remain outstanding.

The costs file contains historical reservations. Completed usage is estimated
at conservative rates. Unknown requests retain their entire reservations.
Historical reservation totals include settled holds and are not cumulative
charges. The SQLite ledger remains the local spending authority. Provider
billing has not been independently reconciled.

To inspect locally, copy the assets into artifacts/visual-builder/assets and
models into artifacts/visual-builder. Use the curated model for jewelry and
fashion and cycle3-corrected for restaurant and technology. Start
`node scripts/visual-builder/serve.cjs`, then open
`http://127.0.0.1:4192/scripts/visual-builder/preview.html?site=live-jewelry&version=curated`.
