# CYB AI Website Builder acceptance review

**Acceptance remains pending. 9.5/10 is unverified.** The latest approved live run generated and published all 26 synthetic sites, but generic branding and incomplete live interaction coverage prevent acceptance. The current staging deployment is commit `274c7708694045f97333707424c829c5873a50e7`. The palette and spacing fixes described below were not on that deployed commit.

## Measured live results

Two briefs each were submitted for fashion, jewelry, beauty, restaurants, fitness, real estate, education, technology, retail, travel, creative services, wellness and home services. The configured model was GPT-4o mini. No provider was changed.

| Measure | Result |
|---|---|
| Generation and editing | 26/26 generations and 26/26 edits ultimately succeeded |
| HTTP first attempts | 46/52 (88.5%), inferred from 58 requests including six retries; this is not a provider first-attempt rate |
| Recovery | Six HTTP 429 retries, zero final failures; throttling may occur before the provider |
| Publishing | 26/26 published and reopened through staging |
| Usage | 100,258 input and 12,410 output tokens on measured successful responses |
| Estimated cost | US$0.0224847 at US$0.15/US$0.60 per million tokens; failed requests and actual invoice reconciliation excluded |
| Latency | Median 4.851 s, p95 8.103 s, range 0.925–9.198 s for successful generation/edit requests |
| Branding | 24/26 primary colors were navy #000080, two #001f3f; 24/26 heading fonts were Georgia and all 26 body fonts Arial |
| Hero variants | Editorial 3, stacked 2, framed 5, split 10, offset 6 |

The approved run stayed below the US$1 limit. Temporary QA access and its budget were disabled after testing. No further paid calls were made for this update.

## Published evidence

The following are synthetic public staging copies of the published snapshots. The original sites were published through the API. The copies were created for browser inspection.

| Industry | Site 1 | Site 2 |
|---|---|---|
| Fashion | [01](https://getcyb-staging-web.onrender.com/store/cyb-qa-145a299b-01) | [02](https://getcyb-staging-web.onrender.com/store/cyb-qa-145a299b-02) |
| Jewelry | [03](https://getcyb-staging-web.onrender.com/store/cyb-qa-145a299b-03) | [04](https://getcyb-staging-web.onrender.com/store/cyb-qa-145a299b-04) |
| Beauty | [05](https://getcyb-staging-web.onrender.com/store/cyb-qa-145a299b-05) | [06](https://getcyb-staging-web.onrender.com/store/cyb-qa-145a299b-06) |
| Restaurants | [07](https://getcyb-staging-web.onrender.com/store/cyb-qa-145a299b-07) | [08](https://getcyb-staging-web.onrender.com/store/cyb-qa-145a299b-08) |
| Fitness | [09](https://getcyb-staging-web.onrender.com/store/cyb-qa-145a299b-09) | [10](https://getcyb-staging-web.onrender.com/store/cyb-qa-145a299b-10) |
| Real estate | [11](https://getcyb-staging-web.onrender.com/store/cyb-qa-145a299b-11) | [12](https://getcyb-staging-web.onrender.com/store/cyb-qa-145a299b-12) |
| Education | [13](https://getcyb-staging-web.onrender.com/store/cyb-qa-145a299b-13) | [14](https://getcyb-staging-web.onrender.com/store/cyb-qa-145a299b-14) |
| Technology | [15](https://getcyb-staging-web.onrender.com/store/cyb-qa-145a299b-15) | [16](https://getcyb-staging-web.onrender.com/store/cyb-qa-145a299b-16) |
| Retail | [17](https://getcyb-staging-web.onrender.com/store/cyb-qa-145a299b-17) | [18](https://getcyb-staging-web.onrender.com/store/cyb-qa-145a299b-18) |
| Travel | [19](https://getcyb-staging-web.onrender.com/store/cyb-qa-145a299b-19) | [20](https://getcyb-staging-web.onrender.com/store/cyb-qa-145a299b-20) |
| Creative services | [21](https://getcyb-staging-web.onrender.com/store/cyb-qa-145a299b-21) | [22](https://getcyb-staging-web.onrender.com/store/cyb-qa-145a299b-22) |
| Wellness | [23](https://getcyb-staging-web.onrender.com/store/cyb-qa-145a299b-23) | [24](https://getcyb-staging-web.onrender.com/store/cyb-qa-145a299b-24) |
| Home services | [25](https://getcyb-staging-web.onrender.com/store/cyb-qa-145a299b-25) | [26](https://getcyb-staging-web.onrender.com/store/cyb-qa-145a299b-26) |

The staging browser captured 122 published pages. A subsequent browser pass clicked every navigation link across the 26 synthetic sites and confirmed the destination URL and H1. A synthetic contact submission on site 01 returned “Thank you. Your message has been received.” The shop on site 02 showed an empty catalogue, and booking on site 05 reported that online booking was not available. Configured checkout and booking completion remain unverified in the live browser. Separate local browser replays of the actual published snapshots checked desktop, tablet and mobile at 1440, 768 and 390 pixels. These replays use the renderer and CSS locally and do not establish live responsive behavior. The [evidence directory](live-20261216/) contains 13 review sheets and 13 screenshot archives. Each archive separates actual published-browser captures from local responsive snapshot captures. Full live tablet and mobile capture remains open. The local responsive run checked 366 page-size combinations.

## Visual review by industry

Each sheet shows two published sites. Scores below are provisional visual scores for sites 1 and 2. Each archive contains page captures and responsive replays.

| Industry | Evidence | Scores | Findings |
|---|---|---|---|
| Fashion | [Sheet](live-20261216/fashion-review.jpg) · [Captures](live-20261216/fashion-screenshots.zip) | 7 / 6.5 | Strong headline contrast, repeated garment drawing, sparse shop. |
| Jewelry | [Sheet](live-20261216/jewelry-review.jpg) · [Captures](live-20261216/jewelry-screenshots.zip) | 7 / 6.5 | Framing supports luxury; authentic product photography is essential. |
| Beauty | [Sheet](live-20261216/beauty-review.jpg) · [Captures](live-20261216/beauty-screenshots.zip) | 7 / 6.5 | Soft palette and arch work well; service and booking pages feel empty. |
| Restaurants | [Sheet](live-20261216/restaurant-review.jpg) · [Captures](live-20261216/restaurant-screenshots.zip) | 7 / 6.5 | Food motif reads clearly; menu needs actual merchant items. |
| Fitness | [Sheet](live-20261216/fitness-review.jpg) · [Captures](live-20261216/fitness-screenshots.zip) | 7 / 6.5 | Bold headings suit the industry; both use the same equipment motif. |
| Real estate | [Sheet](live-20261216/realestate-review.jpg) · [Captures](live-20261216/realestate-screenshots.zip) | 6.5 / 6.5 | Clear text, generic house art and sparse services. |
| Education | [Sheet](live-20261216/education-review.jpg) · [Captures](live-20261216/education-screenshots.zip) | 7 / 7 | Book imagery communicates the subject; secondary pages lack depth. |
| Technology | [Sheet](live-20261216/technology-review.jpg) · [Captures](live-20261216/technology-screenshots.zip) | 7 / 6.5 | Grid artwork helps; laptop illustration and layouts repeat. |
| Retail | [Sheet](live-20261216/retail-review.jpg) · [Captures](live-20261216/retail-screenshots.zip) | 6.5 / 6.5 | Clear calls to action; product pages need real inventory. |
| Travel | [Sheet](live-20261216/travel-review.jpg) · [Captures](live-20261216/travel-screenshots.zip) | 7 / 6.5 | Landscape composition works; second illustration is too generic. |
| Creative services | [Sheet](live-20261216/creative-review.jpg) · [Captures](live-20261216/creative-screenshots.zip) | 7 / 6.5 | First art direction is distinctive; portfolio needs actual work. |
| Wellness | [Sheet](live-20261216/wellness-review.jpg) · [Captures](live-20261216/wellness-screenshots.zip) | 7 / 6.5 | Calm shapes and colors suit the brief; repeated section patterns. |
| Home services | [Sheet](live-20261216/home-review.jpg) · [Captures](live-20261216/home-screenshots.zip) | 7 / 6.5 | Interior illustration adds warmth; second site lacks visual variety. |

These scores reflect review sheets, not a full accessibility or interaction audit. Missing product and booking details must be supplied by merchants.

## Changes in this update

- Replace generic navy and neutral palettes with industry-specific combinations when the brief does not specify colors. Explicit brand color requests are preserved.
- Use the full available width for story sections without artwork, reducing empty columns.
- Add regression tests for palette fallback and explicit color preservation.

These changes are not yet verified against a fresh live generation. Local backend tests passed 288 with 2 skipped and the backend and frontend builds passed. All three CI workflows passed on commit `914b596b017b41092176e06e8b9e9eb3f4aa6b9d`. The screenshot archive commit has a separate CI run. Local frontend lint encountered an untracked review harness; the tracked frontend lint passed in CI.

## Provisional scores

Scores are evidence-based estimates, not acceptance. Unverified areas are explicitly identified.

| Area | Score | Evidence and remaining work |
|---|---:|---|
| Generation | 8 | 26 published after recovery; first-attempt rate needs improvement |
| Originality | 6 | Hero variants differ, but navy dominated; verify new palettes |
| Visual quality | 6.5 | Browser review found repeated compositions and limited artwork |
| Content | 7 | Business-specific headings improved; sparse secondary pages need review |
| Conversational editing | 8 | 26 edits succeeded after retries; full interactive coverage pending |
| Editor integration | 8 | Editable model and automated tests; live manual save/reopen still pending |
| Mobile | 8 | Local snapshot browser checks only; live device review pending |
| Components | 7 | Supported renderer and automated tests; configured live forms, booking and commerce need verification |
| Publishing | 8.5 | 26 published and reopened; full browser publish journey pending |
| User experience | 7 | Review and retry guidance; beginner journey needs direct testing |
| Performance | 8 | Measured API latency; real-user page performance unmeasured |
| Reliability | 8 | Six throttled requests recovered; cross-replica conflict recovery limited |
| Security | 7.5 | Existing automated isolation and validation checks; full staging audit pending |
| Cost efficiency | 8.5 | Low measured token estimate; invoice and failed-call costs unreconciled |

## Images and licensing

Prefer the merchant's own verified uploads. Built-in illustrations are a fallback and do not represent actual products or premises. [Pexels license](https://www.pexels.com/license/) and [Unsplash license](https://unsplash.com/license) offer photography under conditions including restrictions on redistribution and implied endorsement. Review image-specific rights, identifiable people and trademarks before use. Both offer free licensed images, subject to their terms; API access and commercial integration terms require separate review. Licensed stock can complement merchant photos. Premium commissioned photography has variable costs. No image service was enabled.

## Remaining gates

Obtain approval to deploy this commit to existing staging. Any additional paid AI run requires a new explicit cap. Capture and inspect every live page at all three viewport sizes, exercise real navigation, forms, configured booking and commerce with synthetic data, and verify registration, email, editing, undo/redo, save/reopen and publishing. Test interrupted and duplicate requests and reconcile provider charges. Keep production, DNS, payments, pricing and merchant data unchanged. Do not merge without approval.


## Follow-up — 16 December 2026 (pre-deployment)

Owner approved non-billable improvements and deployments to the existing staging API and web only; Render workspace confirmed. Production, DNS, Stripe, pricing, and main are out of scope. No new AI calls or paid photography were requested or made for this follow-up. Render reports both staging services live on `274c770` before this round of changes, with auto deploy disabled.

### Evidence and remaining browser review

Recovered prior live screenshot evidence from the earlier approved run: [fashion](live-20261216/fashion-review.jpg) · [jewelry](live-20261216/jewelry-review.jpg) · [beauty](live-20261216/beauty-review.jpg) · [restaurant](live-20261216/restaurant-review.jpg) · [fitness](live-20261216/fitness-review.jpg) · [realestate](live-20261216/realestate-review.jpg) · [education](live-20261216/education-review.jpg) · [technology](live-20261216/technology-review.jpg) · [retail](live-20261216/retail-review.jpg) · [travel](live-20261216/travel-review.jpg) · [creative](live-20261216/creative-review.jpg) · [wellness](live-20261216/wellness-review.jpg) · [home](live-20261216/home-review.jpg). These 13 review sheets cover two businesses per industry; published desktop browser views are clearly distinguished from the earlier local mobile snapshot replays. They are **not** screenshots of the new code or a new paid AI run. Reviewing the sheets shows repeated navy treatment, sparse catalog/secondary-page areas and illustration-led compositions across multiple industries. Full-resolution live tablet and mobile interaction review remains an acceptance requirement.

Independent public staging smoke check of fashion site 01: Home, Explore link (Work), and Contact navigation loaded; the contact form displayed the three required inputs. The Work page had a service heading and empty gallery, highlighting a mismatch in provider feature choice. No live contact submission or payment attempted; configured booking and commerce need synthetic staging tests with side effects isolated.

### Non-billable fixes and verification

- Fixed duplicate sibling React keys in authenticated routing while preserving account-scoped remounts; deduplicated generated review strings and recent color values. Added console regression assertions to authenticated and AI-builder browser journeys.
- Added visible keyboard focus, skip-to-content and primary heading structure for generated sites, and dialog focus filtering; refined typography, section spacing, composition, service cards, forms and industry-specific CTAs. Improved prompt guidance on distinct, concise factual business copy and feature selection. Merchant data is the source of product, menu, booking and portfolio content.
- Enabled the opt-in cross-replica PostgreSQL throttle integration in the existing full backend CI job. Local database-only tests cannot run without PostgreSQL. The existing CI PostgreSQL service already supports the BYOG tests.
- Local stable run: 295 backend tests passed; two database-only tests skipped. Backend compilation, frontend lint/build, 30 frontend unit regressions and generation of 26 deterministic fixtures passed. No provider usage. Local Chromium executable was unavailable, so updated browser assertions and 366 viewport captures require CI. No fresh live performance or accessibility conformance claim.
- Earlier commit `914b596` CI: [backend](https://github.com/nuulf26-glitch/your-business/actions/runs/49787537499) 289 passed, one skipped; [functional/visual](https://github.com/nuulf26-glitch/your-business/actions/runs/49787537489) 116 passed; [AI builder isolated](https://github.com/nuulf26-glitch/your-business/actions/runs/49787537482) 47 targeted tests plus isolated synthetic end-to-end and 26 responsive fixture checks passed. These runs predate the follow-up; repeat CI against the new commit.
- Updated browser harness records local navigation timings and transfer size, checks uncaught browser exceptions, keyboard skip navigation and key warnings. These are local measurements, not real-user Core Web Vitals.

### Photography evaluation — no new expense

1. **Merchant-owned photographs:** preferred for true products, premises, services and staff. Zero incremental license charge if the merchant owns the necessary rights and consents; actual production costs vary.
2. **Curated Pexels stock:** [license](https://www.pexels.com/license/), no license fee for permitted commercial use, subject to restrictions (including standalone redistribution, implied endorsement and third-party rights). Review each image and API terms before integration. Use as clearly illustrative imagery, never as a false product or premise photograph.
3. **Curated Unsplash stock:** [license](https://unsplash.com/license), [API guidelines](https://help.unsplash.com/en/articles/2511245-unsplash-api-guidelines). Basic license permits commercial use subject to terms; automated API integration has separate hotlinking, attribution, download-tracking and usage requirements. No API integration authorized.
4. **Premium stock/commissioned photography:** vendor and image-specific license/quote needed, including model/property releases, web commercial use and any redistribution or template use. No purchase or provider enabled. Avoid offering stock files as merchant-owned catalogue content.

### Prepared model A/B — approval required before any calls

Current A: GPT-4o mini, listed USD 0.15/M input and 0.60/M output tokens. Candidate B: GPT-5.4 mini pinned snapshot `gpt-5.4-mini-2026-03-17`, USD 0.75/M input and 4.50/M output, structured outputs via Responses API and reasoning effort none. See [A](https://platform.openai.com/docs/models/gpt-4o-mini), [B](https://developers.openai.com/api/docs/models/gpt-5.4-mini). Candidate availability on the account is not yet verified. Existing customer traffic/model remains unchanged. Candidate selection is restricted to the explicitly configured, expiring staging QA identity/run with atomic per-run reservation; maximum request 32,000 serialized bytes and output 5,500 tokens for the guarded path.

| Scope | A reserve | B reserve | Combined maximum reservation |
|---|---:|---:|---:|
| 26 generations/model | $0.26 | $1.43 | $1.69 |
| 26 generations/model + up to 8 retries/model | $0.34 | $1.87 | $2.21 |
| 26 generations + 26 edits/model + up to 8 retries/model | $0.60 | $3.30 | **$3.90** |

Reservations use $0.010/call and $0.055/call respectively, above budgeted token rates for the guarded limits. At the previous successful run's measured usage (100,258 input and 12,410 output tokens/model), estimated combined successful generation/edit spend is about $0.154, excluding retry/failure overhead. Actual invoices may differ; verify model and pricing before enabling, stop on model mismatch/expiry/cap, and disable temporary QA access after the run. No authorization for this new cap has been granted.

Test the same 26 briefs and same 26 edit tasks separately under both models, same renderer, prompt, synthetic business data, and screenshots at 1440/768/390. Blind grade both outputs for originality, hierarchy, mobile, business-specific copy, facts, completeness, accessibility and functional components; record latency (p50 and p95), failures, token usage, retries, and cost. Test navigation, edit/save/reopen/undo/redo, publishing and cross-merchant isolation. Score each category against the same rubric; compare actual visual evidence rather than model reputation. Do not promote B or alter ordinary traffic merely for a higher average. Acceptance requires demonstrated ≥9.5/10 in every category, no critical defects and actual staging evidence; previous scores remain provisional until verified.
