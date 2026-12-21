# Fresh quality pilot — 21 December 2026

Commercial acceptance remains **NO-GO**. None of the four sites reached 9.5/10.

## Execution and cost

The approved pilot used `gpt-5.4-mini-2026-03-17` on the isolated AI staging service. Four generations and four edits completed with zero retries and zero image-generation calls. The recorded token-based estimate is **$0.0356685**, within the **$0.55** approved maximum. Eight requests reserved $0.44 in total. The provider invoice may differ from the estimate. [Usage ledger](usage.jsonl) and [synthetic outputs and edit operations](fixtures/) retain the evidence.

The pilot called the provider from the isolated staging process and exercised the current generation instructions, strict schema, compiler and edit operation application using the approved synthetic briefs. It did not exercise authenticated customer save and publish through the live UI. The screenshots are local renders of those saved models. The refined column is an offline replay of the same plans through the revised compiler, with no new model calls. It does not establish how a fresh model response would behave after the instruction change.

## Individual review

| Site | Related historical score | Fresh original | Offline refined | Evidence and remaining weakness |
| --- | ---: | ---: | ---: | --- |
| ورشة إرث | 7.54 | 7.77 | 7.77 | [Original](screenshots/0-original-desktop.jpg) · [Edited](screenshots/0-edited-desktop-journey.jpg) · [Refined](screenshots/0-refined-desktop.jpg). RTL and inquiry steps work. The gold ornament does not show an identifiable inherited stone, and the wide hero puts the image below the fold. |
| Silver Angle | 7.54 | 7.38 | 7.73 | [Original](screenshots/1-original-desktop.jpg) · [Edited](screenshots/1-edited-desktop.jpg) · [Refined](screenshots/1-refined-desktop.jpg). The original cuff mismatched the earrings brief. The replacement is a labeled illustration. The work overview remains thin and secondary layouts repeat. |
| Mezze Table | 7.23 | 7.81 | 7.81 | [Original](screenshots/2-original-desktop.jpg) · [Edited](screenshots/2-edited-desktop.jpg) · [Refined](screenshots/2-refined-desktop.jpg). Relevant food and warm typography work together. The photograph is editorial and the menu needs merchant data. |
| Review Lane | 7.38 | 7.38 | 7.73 | [Original](screenshots/3-original-desktop.jpg) · [Edited](screenshots/3-edited-desktop.jpg) · [Refined](screenshots/3-refined-desktop.jpg). The new mint diagram explains the workflow. It is illustrative and cannot establish actual software capabilities. The original journey included planning commentary. |

Historical scores are for related earlier briefs, not identical sites or an independently calibrated control. The original and refined scores are single-reviewer judgments, not a certification. [Criterion scores and evidence](scores.json) retain all 13 ratings. Each score is the unweighted mean of 13 criteria on a 0–10 scale, rated in half-point increments. The threshold remains 9.5 per site, with critical failures independently disqualifying. Shared renderer behavior explains some equal ratings. Repeated scores alone cannot establish originality or accessibility.

All 36 desktop, tablet and mobile checks across original, edited and refined models reported no overflow, broken rendered images, page errors or axe violations. The automated journey link moved focus to main. [Browser results](browser-results.json) and [screenshots](screenshots/) include viewport and journey evidence. Axe does not establish complete accessibility compliance. Screenshots cover the home viewport and desktop journey, not every interaction.

## Editing and content

The Arabic edit expanded inquiry steps and applied plum styling through 19 section updates. Silver Angle changed the home call-to-action heading and label while the hero stayed unchanged. Mezze Table changed the accent and issued a move operation, but the saved contact page contained one contact section, so the requested ordering was not demonstrated. Review Lane changed the hero headline and body, while its journey introduction stayed unchanged. The edit results are in the fixtures.

The shared compiler now rejects specific English planning commentary and requests visitor-facing copy. It selects labeled subject-specific illustrations for silver earrings and document approvals. Both backend validation and frontend rendering allowlist the new assets. These changes apply to matching future briefs. They do not guarantee reliable subject selection for every industry or language.

Merchant-provided logos, actual products, prices, menus, opening hours, reviews, availability and software screenshots still require authentic inputs. Editorial images and illustrations must remain labeled. The builder must not invent business evidence.

## Hosted storage and accessibility

An isolated staging bucket accepted a unique synthetic PNG through signed S3-compatible requests. PUT returned 200, HEAD returned 200, GET returned 200 with matching bytes, and DELETE returned 204. The test checked the staging service and bucket/database environment before writing. No production objects or database records were changed. This establishes direct hosted object protocol access. Application-level authorization and cross-owner rejection are covered by the local isolated storage fixture tests and remain a separate hosted acceptance check.

Native Safari on macOS exposed the Arabic skip link, unique navigation labels, primary heading and four journey step headings. Clicking the journey link exposed its heading in the native accessibility tree. Spoken VoiceOver output could not be verified in the available session. Follow the [VoiceOver procedure](../final-quality-preparation/voiceover.md) with a human listener for speech, pronunciation, rotor navigation and focus order.

## Regression results

The backend suite passed 391 tests with 3 skipped using the installed full FFmpeg codec set. Frontend Node tests passed 67 of 67, and lint and both builds passed. The visual suite passed 118 of 121 on the initial Chrome run. The three timed-out cases passed on a separate rerun. The initial default browser launch was unavailable because the Playwright headless shell was missing, so the installed Chrome executable was used.

## Hosted verification

Commit `25d3a21` deployed to the existing free isolated commercial QA service. The [hosted synthetic results](hosted-synthetic-results.json) passed 36 of 36 viewport checks across 12 sites, including navigation focus, image decoding, overflow and axe checks. All five GitHub workflows completed successfully for that code commit. The free Render service does not support SSH, so the authenticated hosted browser lifecycle was not rerun for this revision. The CI mock-provider lifecycle checks passed. Earlier hosted lifecycle evidence remains in the prior QA reports.

## Remaining blockers

- Every site is below 9.5/10. The shared secondary page rhythms and limited subject-specific art remain visible.
- The refined compiler has only been replayed offline. Fresh model behavior after the instruction change requires separate approval for any paid pilot.
- Screen-reader speech and fluent Arabic review remain open.
- Verify authenticated hosted media upload and cross-merchant denial before claiming end-to-end hosted storage acceptance.
- Production publishing, real payments and subscriptions remain disabled. PR #124 stays unmerged. Production revision `4d7cd58` and rollback PR #123 remain protected.

## Offline reproduction

Restore the saved synthetic fixtures with `node tests/design-qa/prepare-fresh.cjs`. Build the backend with `npm --prefix backend run build`, then run `node tests/design-qa/recompile-fresh.cjs`. Start Vite on loopback port 4181. Run `tests/design-qa/fresh-review.mjs` with `CHROMIUM_PATH` pointing to an installed Chrome executable. Set `CYB_QA_IDS` to one site index per batch and `CYB_REFINED=1` for the offline replay. These commands make no provider calls.
