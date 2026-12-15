# CYB AI Website Builder acceptance report

**Decision — acceptance pending.** Provisional overall 7.5/10. The requested 9.5/10 has not been verified. PR #120 remains unmerged. Shared staging only was deployed with approval. No production, DNS, Stripe, pricing, COD, BYOG or commission changes were made.

## Architecture and scope

The existing editor, structured pages and sections, renderer, draft/version storage, public publishing, catalog, booking and inquiry endpoints remain the integration points. The builder generates a validated structured plan, maps it to editable sections, and provides proposed changes for review. AI editing supports scoped changes, navigation and design changes with undo/redo. Publishing stays an explicit merchant action. Generated commerce and booking sections depend on merchant-configured products, availability and payment choices. The AI must not invent these details.

Changes include structured provider output, industry design variants, illustration assets, named-color normalization, guarded AI usage and staging-only QA tooling. The latest renderer change hides the cart on sites without commerce sections. Its CI and staging deployment require verification after this report update.

## Live test results

The configured provider was GPT-4o mini. Two synthetic descriptions per industry were run against the staging API. The initial free-form approach failed on several incomplete plans. After switching to structured output, 26/26 generated. Initially 23/26 completed edit, draft save/reopen and publish. Two edits returned invalid color values and one reached the QA budget guard. Named-color normalization was added. Six separately approved calls regenerated and edited those three cases, and all three published. This is 26 successful final cases after recovery, not 26 first-pass successes. Seven HTTP 429 retries were observed during the main run. The main run included 49 successful measured AI responses and the recovery added six.

| Industry | Synthetic descriptions |
|---|---|
| Fashion | Eveningwear atelier; modest fashion boutique |
| Luxury jewelry | Bespoke gold studio; gemstone retailer |
| Beauty | Bridal makeup; skincare salon |
| Restaurants | Italian restaurant; bakery café |
| Fitness | Strength gym; mat Pilates |
| Real estate | Residential agency; commercial leasing |
| Education | Language tutoring; science workshops |
| Technology | Cloud consulting; workflow software |
| Retail | Stationery; home accessories |
| Travel | Desert excursions; city walking tours |
| Creative services | Brand identity; architectural photography |
| Wellness | Meditation; breathwork |
| Home services | Interior styling; home maintenance |

Recorded successful responses used 105,491 input and 13,445 output tokens. At $0.15 and $0.60 per million respectively, the estimated cost is $0.02389065. The main measured responses had median 5.518 s, p95 7.877 s and range 0.964–10.423 s. Recovery generation took 5.7–8.3 s and edits 1.0–1.3 s. Failed or earlier free-form responses without usage metadata are excluded from this cost and latency estimate. Provider billing was not independently reconciled. The authorized ceiling was US$1, with a conservative staging reservation guard of US$0.66. No further paid calls are authorized by this report. The temporary QA guard was disabled and the API redeployed successfully.

## Visual review and evidence limits

The live browser review was interrupted by a browser/session outage before every site could be inspected. Reviewed live examples showed repeated welcome headings, excessive whitespace, similar hero compositions and sparse illustration treatment. Some screenshots appeared blank in the hero area despite image-load checks, so actual painted artwork needs further inspection. The new industry layout preferences and heading instructions were applied after most live samples were generated. Only the three recovery cases used the later logic. A fresh full visual comparison is required.

The 13 linked screenshot sheets below are **deterministic synthetic renderer previews**, with desktop and mobile views. They demonstrate the design system and are not screenshots of the live AI outputs. The local harness checked 26 synthetic sites at 1440, 768 and 390 pixels, for 78 successful navigation, image, overflow and runtime checks. This does not establish full accessibility or live mobile quality.

## Provisional scorecard

Each score is a judgment based on the evidence below. No score certifies release readiness. Screenshot references refer to the synthetic sheets below, except where live review is explicitly noted.

| Area | Score | Evidence and remaining work |
|---|---:|---|
| AI generation | 8.2 | 26 live generations after schema correction. Run fresh first-pass tests on final logic. |
| Design originality | 6.5 | Sheets 01–13 show variants; live review found repeated welcome headings and stacked layouts. Increase composition diversity. |
| Visual quality | 6.5 | Sheets 01–13 and partial live review show simple SVG art and whitespace. Add licensed photography and inspect all live pages. |
| Content quality | 7.0 | Live samples contained generic headings. Enforce specificity and review factual claims with merchants. |
| Conversational editing | 7.5 | 23 initial and 3 recovered live edits; local AI tests cover scoped operations and undo/redo. Verify all commands in the staging browser. |
| Editor integration | 8.0 | Isolated browser workflow and live API save/reopen/publish passed. Full live manual editing remains unverified. |
| Mobile responsiveness | 8.0 | 78 synthetic viewport checks passed. Repeat on every final live site and inspect navigation and touch targets. |
| Functional components | 7.0 | Existing catalog, booking and inquiry integrations and backend tests. End-to-end live checkout, configured booking and form submissions remain unverified. |
| Publishing | 8.0 | 26 synthetic sites published via staging API. Verify public pages and every CTA for each site in browser. |
| User experience | 7.0 | Partial live visual review and isolated editor journey. Improve generic copy, visual guidance and empty configuration states. |
| Performance | 7.5 | Live API latency recorded above. Browser Core Web Vitals and slow-network behavior remain unmeasured. |
| Reliability | 7.0 | Recovery succeeded after invalid colors and budget guard; retry throttles observed. Verify interruptions and duplicate requests against final deployment. |
| Security | 7.5 | Backend isolation and validation tests, structured rendering and expiring staging guard. Independent penetration testing and comprehensive live authorization tests remain unverified. |
| Cost efficiency | 8.5 | Measured token estimate above and enforced test reservation guard. Reconcile billing and test production quota behavior before release. |

## Customer journey and limitations

Synthetic registration and login, generation, edit, draft save/reopen and publication were exercised through the staging API. The isolated browser suite exercised editor and public navigation with a synthetic provider. The staging browser review was incomplete. Existing signup marks email verified immediately, so actual email delivery and verification were **not tested**. Full manual editing, all pages and controls, live forms, booking with real configured availability, checkout and accessible keyboard/screen-reader journeys remain unverified. The cart is now hidden for sites without commerce sections. No live payment activation was performed.

Local backend tests passed 277 tests across 37 suites with 2 skipped tests and 2 skipped suites. Frontend lint, frontend build and backend TypeScript build passed. The isolated full workflow passed, and GitHub Actions backend CI, functional frontend visual QA and AI isolated staging QA succeeded at commit 0c52cb2. Focused AI regression tests passed after color normalization. Check the latest PR checks for the subsequent cart visibility change.

## Model and imagery

GPT-4o mini supports structured output and was inexpensive for this workload. Its generic headings and inconsistent initial edit output limit quality. Consider a separately approved A/B comparison with a stronger supported model such as GPT-5 Mini, after checking current model availability and structured-output compatibility. No model switch or paid comparison was made. GPT-4.1 Mini is listed as deprecated and is a poor choice for a new integration. See [current pricing](https://developers.openai.com/api/docs/pricing) and [model documentation](https://developers.openai.com/api/docs/models/gpt-4.1-mini).

Merchant-owned photos can use existing uploads without a new image API fee. Unsplash photos have a [commercial license](https://unsplash.com/license), with restrictions and third-party rights to check. API use requires [attribution and hotlinking](https://help.unsplash.com/en/articles/2511245-unsplash-api-guidelines) and approval of the integration. Licensed stock photography needs a commercial license covering merchant publication and a vendor quote. Generated imagery incurs [usage-based costs](https://openai.com/api/pricing/) and requires explicit approval and per-merchant limits. SVG illustrations remain useful for accents and fallback art, but are insufficient alone for premium fashion, jewelry and food.

## Estimated remaining effort

Planning estimates for one experienced engineer, excluding approval and vendor lead times. Visual composition and copy refinement 3–5 days; licensed image sourcing and rights tracking 3–6 days; complete browser journey, accessibility and component tests 4–7 days; resilience and security verification 3–5 days. Re-run the 26-site live visual acceptance after approval of any new paid calls. Total approximately 2–5 weeks depending on overlap and findings.

## Reproduce

Run `node tests/ai-website-quality/generate.cjs`, start Vite on port 4179, then run `node tests/ai-website-quality/inspect.mjs`. CYB_QA_URL, CYB_QA_OUTPUT and CHROMIUM_PATH override local defaults. The isolated backend workflow uses a disposable Postgres database and synthetic provider. Live scripts require explicit, expiring staging authorization and a spending cap. Do not enable them for production.

## Visual evidence

![Industry review 01](review-01.jpg)

![Industry review 02](review-02.jpg)

![Industry review 03](review-03.jpg)

![Industry review 04](review-04.jpg)

![Industry review 05](review-05.jpg)

![Industry review 06](review-06.jpg)

![Industry review 07](review-07.jpg)

![Industry review 08](review-08.jpg)

![Industry review 09](review-09.jpg)

![Industry review 10](review-10.jpg)

![Industry review 11](review-11.jpg)

![Industry review 12](review-12.jpg)

![Industry review 13](review-13.jpg)


## Reproduce

Run `node tests/ai-website-quality/generate.cjs`, start Vite on port 4179, then run `node tests/ai-website-quality/inspect.mjs`. The optional CYB_QA_URL, CYB_QA_OUTPUT and CHROMIUM_PATH variables override the local defaults. The isolated backend workflow uses a disposable Postgres database and a synthetic provider.

## Image options

- Merchant-owned uploads use the existing media system and incur no additional image-provider API charge. Confirm rights to each upload.
- Unsplash photographs may be used under the [Unsplash License](https://unsplash.com/license). Its API has separate [integration guidelines](https://help.unsplash.com/en/articles/2511245-unsplash-api-guidelines), including attribution and hotlinking. Check identifiable people, trademarks and property rights. API access and rate limits require review before integration.
- Generated imagery is an optional paid service. [OpenAI image pricing](https://openai.com/api/pricing/) is usage based, with output cost dependent on size and quality. Obtain approval and implement cost limits before enabling it. No image provider is enabled here.
