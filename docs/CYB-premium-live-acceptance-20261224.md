# CYB premium composition acceptance — 2026-12-24

**Decision: NO-GO.** None of the four complete sites meets the 9.5/10 requirement. No independent human acceptance has been completed. Production and release branches were not changed.

## Evidence

The local [comparison viewer](http://127.0.0.1:4790/latest) links the actual staging publications and full-page desktop, tablet and mobile captures. Expand a page to compare the original and proposed candidate. The technology follow-up is a local recompile of a saved live draft and layout, with no new visual score. The original publication remains available. Private artifacts and account credentials stay outside Git.

| Site | Paired scored criteria | Original | Proposed | Decision |
|---|---:|---:|---:|---|
| Fashion | 11 | 8.45 | 8.32 | Keep original |
| Jewelry | 10 | 8.89 | 8.53 | Keep original |
| Restaurant | 11 | 8.50 | 8.23 | Keep original |
| Technology | 10 | 7.97 | 7.97 | Keep original |

These are unweighted means over criteria scored in both versions, not 13-criterion acceptance scores. The comparison gate also rejects any individual regression or lost evidence. Scores are aggregated multimodal reviewer estimates across screenshot batches, not human ratings. A dash means no defensible score was returned.

| Criterion | Fashion original → proposed | Jewelry original → proposed | Restaurant original → proposed | Technology original → proposed |
|---|---|---|---|---|
| prompt adherence | 9.78 → 9.44 | 9.89 → 9.89 | 10.00 → 10.00 | 10.00 → 9.67 |
| industry relevance | 9.44 → 9.11 | 9.44 → 9.44 | 10.00 → 9.00 | 9.33 → 9.00 |
| originality | 7.22 → 7.33 | 7.56 → 7.33 | 7.00 → 7.50 | 7.00 → 7.00 |
| layout | 7.67 → 7.67 | 8.11 → 7.22 | 7.50 → 7.00 | 7.00 → 7.00 |
| typography | 8.56 → 8.22 | 9.00 → 8.67 | 8.50 → 8.50 | 8.00 → 8.67 |
| imagery | 9.22 → 9.11 | 9.11 → 8.67 | 8.00 → 7.50 | 5.33 → 5.67 |
| brand consistency | 9.22 → 9.33 | 9.78 → 9.44 | 9.50 → 9.00 | 8.67 → 8.67 |
| responsive design | 8.00 → 7.56 | 8.22 → 7.67 | 7.50 → 7.50 | 7.67 → 7.67 |
| accessibility | — → — | — → — | — → — | — → — |
| navigation and functionality | 8.00 → 7.78 | 8.56 → 8.11 | 8.50 → 8.50 | 8.00 → 8.00 |
| content | 8.67 → 8.89 | 9.22 → 8.89 | 9.00 → 9.00 | 8.67 → 8.33 |
| editing | — → — | — → — | — → — | — → — |
| SEO | 7.22 → 7.11 | — → — | 8.00 → 7.00 | — → 7.00 |

## Findings and changes

- Fashion shows coherent tailoring imagery, but product cards and secondary layouts remain conventional. A conversational edit introduced the planning phrase “A concise introduction to the current storefront edit.” New copy checks reject this pattern, and the editing prompt asks for visitor-facing copy.
- Jewelry has relevant product images and a clear shopping path, but the commission form was not reachable from the hero when the model filled all 12 page slots. The compiler now preserves the shopping action and adds a direct inquiry action and form when necessary. A non-billable browser test confirmed the action reaches the form in the saved live draft. The saved public example has not been regenerated.
- Restaurant has an inviting lead image, but the gallery repeats imagery and the menu and reservation pages need stronger composition. Shared renderer fixes give nested menu and text sections their own width and prevent overly dense grids.
- Technology uses an illustrative, interactive workflow preview on home, while several secondary pages remained text-heavy. A targeted live follow-up revealed heading-led pages. The compiler now converts eligible workflow headings into editable previews using supplied use cases. A saved live draft was recompiled and captured locally; this last compiler fix has not been independently rescored or published.
- AI selected the art-direction profiles and section presentations. All four selected an alternating rhythm, many sections selected standard, and all four layout plans needed safe placement repair. The evidence does not establish genuinely bespoke composition across all pages. Strong GPT-5.4 generated drafts and layout plans; GPT-5.4 mini handled editing and visual review. This was not a controlled model-quality comparison.
- Product pages lacked canonical and description metadata. Product-specific metadata and structured data were added, and the published product pages were rechecked.

## Functional and accessibility evidence

- Four fresh authenticated staging journeys completed generation, conversational editing, save, reopen and publication. Browser tests passed manual editing, undo/redo, preview, save/reopen and republish for all four.
- Published pages and product details were captured in 135 page/viewport combinations at 1440, 768 and 390 pixels. Automated axe checks found no violations, broken images, horizontal overflow, missing canonical/description or multiple/missing H1s in those captures. Keyboard skip links and mobile navigation passed in eight viewports.
- Candidate evidence includes 270 full-page captures across both versions, plus 24 captures of the recompiled technology follow-up. The follow-up is an offline compiler replay using the saved live draft and layout, not another live visual assessment.
- Axe and keyboard checks do not establish screen-reader usability. Independent human visual and VoiceOver acceptance remains open. Metadata checks establish presence, not search ranking or indexing. Synthetic merchant records and clearly labeled imagery were used.
- Backend build and regression suite passed with 511 tests and 3 skipped. Frontend build, 7 Node tests and 121 functional browser tests passed. Repository-wide lint still reports 21 errors in existing configuration, components and older test files. The changed renderer and metadata modules passed scoped lint.

## Spending

Local provider usage estimates for this continuation total $2.548442 across 108 calls, including visual reviews. No paid image generation was used. One interrupted request was recovered from its existing checkpoint and settled using verified token usage without redispatch. These are token-based estimates, not an invoice.

The conservative ledger audit reports $11.554472 settled provider usage, $9.853026 provider holds, $7.904824 job settlements and $0.438587 job holds. Deducting $5.698170 of matched overlaps gives $24.052739 conservative exposure and $2.947261 remaining under $27. Unmatched entries and historical holds remain reserved. Do not release holds without verified evidence.

## Remaining acceptance blockers

All four scores remain below 9.5, several criteria remain unscored by the visual reviewer, and the latest inquiry and copy fixes have only non-billable coverage. The technology workflow replay needs a fresh visual review after the compiler change. Complete independent human visual and accessibility review before any acceptance decision. No production rollout or merge is authorized.
