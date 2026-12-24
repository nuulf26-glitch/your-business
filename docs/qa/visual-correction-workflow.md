# Visual correction workflow

The durable job endpoint can run one correction followed by a fresh render and review. The local renderer uses the shared editable WebsiteRenderer. The demo uses a mock reviewer and makes no provider calls.

Build the frontend and backend, then start the local renderer with a randomly generated CYB_VISUAL_RENDERER_TOKEN and CYB_CHROMIUM_PATH pointing to a sandbox-capable Chromium executable. The renderer requires the Playwright package installed with the root development dependencies. The demo is scripts/visual-builder/demo-correction.cjs.

Live review is disabled by default. A staging operator must configure CYB_VISUAL_CORRECTION_ENABLED=true, CYB_VISUAL_RENDERER_URL=http://127.0.0.1:4781/render, the same renderer token, CYB_VISUAL_PRIOR_EXPOSURE_MICROS, CYB_VISUAL_BUDGET_MICROS (at most 27000000), and CYB_VISUAL_OWNER_BUDGET_MICROS. The prior exposure must include unresolved holds and be reconciled with the existing cumulative ledger. Do not enable until all generation paths share the same budget authority and the renderer is deployed and security reviewed.

The job ledger reserves before each stage and retains uncertain costs. A verified provider usage response can settle a reservation. Running jobs are never automatically redispatched. External requests are blocked. See the product and authenticated verification section for ownership-verified private image handling and product previews. Human review, authentic merchant imagery and full accessibility validation remain necessary.

## Product and authenticated verification

The renderer now uses ephemeral, ownership-verified image copies from managed storage. Private image bytes are not written to the website document. Product details are rendered using the shared product gallery and storefront styling, with a shared editable product layout setting. The preview is a visual reproduction of the product page and excludes related-product recommendations.

The local authenticated mock journey can be run with `bash scripts/acceptance-rich-commercial.sh visual-jobs` after both builds. It exercises generation, rendering, correction, reassessment, idempotency, cross-account access, saving and publishing. Limits currently include 20 products, eight content pages, bounded image sizes and renderer response size.

A real multimodal pilot attempted on 2026-12-24 failed without verified provider usage. Its $1 reservation remains held. The local cumulative exposure is $15.498618, including $12.221918 in unresolved holds. A read-only checkpoint lookup found no verified usage. The original image holds were subsequently reviewed as described below. No further paid requests were made.

The local mock review cannot establish visual quality. Live provider acceptance, authenticated private storage integration against real staging, and independent human visual and screen-reader review remain outstanding. Acceptance remains NO-GO.

## Local review and reconciliation, 2026-12-24

The local development preview is available at `http://127.0.0.1:5173/visual-demo.html`. It displays saved synthetic examples with rich sample catalogs, and does not invoke the provider or publish. Screenshots are saved locally in `artifacts/visual-builder/local-preview/`.

The browser audit checked 24 saved pages at 1440px and 390px. After fixing empty headings, duplicate navigation names, a skipped heading level and a contrast change during animation, axe reported zero violations across 48 checks. All images loaded in those checks. Results are in `local-preview-accessibility-20261224.json`. Automated results do not establish screen-reader usability or visual acceptance.

The first image reservation has verified provider response usage valued at $0.054408 under the ledger's conservative rates. The second $5 image hold has no verified usage and remains held. Both visual review attempts lack verified usage and retain $1 each. Other unresolved holds total $0.221918. The ledger shows $3.331108 settled estimated usage and $8.221918 held, giving $11.553026 exposure against the $27 cap. These are ledger estimates, not a provider invoice.

The restaurant review returned HTTP 400. Read-only checkpoint inspection still showed pending with no usage or recorded provider error detail. Future bridge failures record sanitized status, code, parameter and request ID when available. No automatic retry or release was made. The live correction and reassessment remain unverified. Independent human visual and assistive-technology review remain outstanding. Acceptance is NO-GO.

## Multimodal validation and local dashboard follow-up

The provider input-count endpoint reproduced the HTTP 400 with the exact validation message that JSON mode requires the word `json` in an input message. Top-level instructions alone did not satisfy it. The shared request builder now includes that word in the input. The corrected input passed provider validation with 13,175 input tokens.

A bounded live review completed with verified response usage of $0.016087 at the ledger rates. Five permitted edits were applied automatically and all three pages were re-rendered at desktop and mobile sizes. Evidence is in `artifacts/visual-builder/visual-restaurant-review/` with prefixes 1 and 2. The second review was interrupted by an SSH bridge failure. A read-only checkpoint lookup did not recover the response. Its $0.031196 reservation remains held. No uncertain paid request was retried. The model's first scores were uncalibrated and cannot establish 9.5/10 acceptance.

The ledger now records $3.347195 settled estimates and $9.753114 held, for $13.100309 exposure against the $27 cap. The three $0.50 input-count reservations remain held because the count endpoint did not supply billing usage. These figures are ledger estimates rather than invoice totals.

The local authenticated application runs at `http://127.0.0.1:4174/dashboard` with a synthetic verified account, mock AI and a test-only private email inbox. Signup, delivery, confirmation, login and the dashboard-to-editor route were checked. See `scripts/local-qa/README.md`. The dedicated browser profile is opened by the local launcher. Production email behavior is unchanged.
