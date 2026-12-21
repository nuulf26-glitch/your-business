# Isolated visual builder review

Requires Node 24+, installed frontend/backend dependencies and Chromium. Build the
backend first with `npm --prefix backend run build`. The runner uses the existing
flexible compiler and editable website renderer, on loopback only.

- Run `node scripts/visual-builder/runner.cjs` for the non-billable mock cycle.
- Set `CHROMIUM_PATH` to an installed Chrome executable if Playwright Chromium is unavailable.
- Run `node scripts/visual-builder/serve.cjs` and open the printed gallery URL.
- Run `node --test tests/visual-builder.test.cjs` for budget and edit guards.

The authorized staging route uses `CYB_VISUAL_PROVIDER=render-staging` in
the git-ignored, mode-600 `.env.visual-builder.local`. The bridge executes
inside the existing staging service over authenticated Render SSH. The key
stays on that service and is never returned to the local process. The bridge
rejects other service IDs and restricts models and endpoints. Never commit
or share credentials. Run `node scripts/visual-builder/runner.cjs --live --images`
only within the approved $27 budget. The optional image flag requests at most
four high-quality square editorial concepts. Without it, the runner uses the
bundled licensed editorial assets. A model availability check precedes spending.
No production endpoints are called.

The SQLite ledger at `artifacts/visual-builder/budget.sqlite` is cumulative.
Preserve it and the evidence directory across runs. Every request reserves its
conservative maximum before sending. Failed requests retain reservations. Image
requests reserve $5 each and are limited to four. Text and screenshot requests
are bounded separately. Provider usage is recorded; the reservation is a local
guard, and provider billing must be reconciled if an unexpected usage occurs.
A completed or partially saved live run cannot be overwritten automatically.

Screenshots and editable models are saved under `artifacts/visual-builder`.
The review compares rendered home and secondary pages, applies validated
section edits, re-renders, and asks a multimodal reviewer to compare the
before/after homepages. It also tests a scoped conversational edit. Automated
checks cover responsive homepages and axe findings. Human review of all pages,
keyboard and screen-reader behavior remains necessary. `final-review.cjs` checks all saved pages at three sizes, and
`edit-review.cjs` checks the saved scoped edits. Both require the local
review server and Chromium. `--resume` uses saved responses after interruption
and does not authorize additional spending. The 13-criterion
scorecard accepts only evidence-backed reviewer entries. Run
`node scripts/visual-builder/scorecard.cjs path/to/review.json` for a completed
review. Model judgments and mock results cannot certify 9.5/10.

## Cost review

Run `node scripts/visual-builder/costs.cjs` to inspect reservations and
provider-usage estimates by stage. Unknown usage remains reserved. Estimates
exclude taxes, hosting and any provider-specific price adjustments.

For illustration, 12k input and 5k output tokens on GPT-5.4 cost $0.105.
An 8k/3k layout call costs $0.065. A 10k/2k visual review costs $0.055 and a
10k/1k verification costs $0.040. A 1k/400 mini edit costs $0.00255. This
scenario totals about $0.268 before the image. Actual image output depends on
quality and size. These figures are planning examples, not measured pilot costs.
A lifetime customer making 100 such generations would consume about $26.80 in
text and review costs alone. Hosting, images and continued edits add cost.
