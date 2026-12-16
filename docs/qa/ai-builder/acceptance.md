# CYB AI Website Builder quality review

**Acceptance pending.** The previous live evaluation scored 7.5/10. A verified 9.5/10 is not established. This update improves the existing builder and editor. Its new behavior has not been deployed to shared staging.

## Changes and scope

- Added scoped industry art directions, responsive layout rules, heading wrapping and compact spacing. Generated sites retain editable CYB sections and navigation.
- Replaced boilerplate welcome headings when the brief supplies a suitable short phrase. Business names, facts and operational details still require merchant review.
- Added optional reuse of the current merchant's verified, ready uploaded hero image. No external image provider is enabled.
- Normalized supported color formats and corrected text contrast selection. Invalid values fall back to safe colors.
- Added request IDs, bounded in-process result reuse and an atomic database claim to reduce duplicate provider calls. A provider 429 permits a delayed retry. Ambiguous failures retain the claim for five minutes. Cross-replica retries may receive a conflict and cannot retrieve the original result.
- Added editor retry guidance and a deliberate fresh-request option. Legacy clients without request IDs retain existing rate limits and do not receive duplicate suppression.
- No production, DNS, payment, pricing, infrastructure or real merchant data changes were made. No PR merge or new paid AI calls were made.

## Evidence and boundaries

The previous approved live run used two synthetic briefs per industry. All 26 sites generated and published after recovery. The first edit attempt succeeded for 23/26, with three recovered using six separately approved calls. The initial free-form generation had failures before structured output was introduced. Seven rate-limit retries occurred in the main run. These are historical results and do not certify first-pass success of this update.

The previous run recorded 105,491 input and 13,445 output tokens across measured successful responses, estimated at US$0.02389065 using GPT-4o mini rates of US$0.15 and US$0.60 per million tokens. Main-run median latency was 5.518 s and p95 7.877 s. Unmetered failures are excluded and provider billing was not reconciled. No new paid calls were made for this update.

The five images below are actual desktop viewport screenshots of the earlier shared staging deployment for one synthetic education site. They show the old welcome heading, sparse secondary pages and illustration treatment. They do not show the new changes.

[Home](live-education-home.jpg) · [About](live-education-about.jpg) · [Our work](live-education-work.jpg) · [FAQ](live-education-faq.jpg) · [Contact](live-education-contact.jpg)

The review sheets below show locally rendered **synthetic plans**. Each sheet contains two desktop and mobile home views. The browser harness also captures every page at desktop, tablet and mobile sizes, checks image decoding, heading structure, overflow, navigation, section CTAs, FAQ disclosure and form labels. The 26 sites contain 122 pages, giving 366 screenshots. The complete screenshot set and results are produced by the existing AI builder QA workflow as an artifact with seven-day retention. Synthetic output is not evidence of live-provider quality.

| Industry | Visual review | Provisional synthetic visual scores |
|---|---|---|
| Fashion | [Sheet 01](review-01.jpg) | 1: 7.5, 2: 7.0. Stronger hierarchy, simple garment art and repeated layouts. |
| Jewelry | [Sheet 02](review-02.jpg) | 1: 7.5, 2: 6.5. Framing helps, photography is needed for premium products. |
| Beauty | [Sheet 03](review-03.jpg) | 1: 7.5, 2: 7.0. Clear hierarchy, limited visual specificity. |
| Restaurant | [Sheet 04](review-04.jpg) | 1: 7.5, 2: 6.5. Arch treatment adds identity, food art remains generic. |
| Fitness | [Sheet 05](review-05.jpg) | 1: 7.5, 2: 7.0. Distinct ordering, repeated equipment motifs. |
| Real estate | [Sheet 06](review-06.jpg) | 1: 7.0, 2: 6.5. Property photography is still needed. |
| Education | [Sheet 07](review-07.jpg) | 1: 7.0, 2: 6.5. Readable, recurring book illustration. |
| Technology | [Sheet 08](review-08.jpg) | 1: 7.5, 2: 7.0. Grid framing helps, laptop imagery repeats. |
| Retail | [Sheet 09](review-09.jpg) | 1: 7.0, 2: 6.5. Product imagery depends on merchant catalog. |
| Travel | [Sheet 10](review-10.jpg) | 1: 7.5, 2: 6.5. Landscape treatment is legible, destination photos needed. |
| Creative | [Sheet 11](review-11.jpg) | 1: 7.5, 2: 6.5. Portfolio needs actual project images. |
| Wellness | [Sheet 12](review-12.jpg) | 1: 7.5, 2: 7.0. Calm composition, limited differentiation. |
| Home services | [Sheet 13](review-13.jpg) | 1: 7.0, 2: 6.5. Relevant illustration, sparse project evidence. |

These subjective scores assess the displayed synthetic home views only. They do not score all live pages or certify accessibility. The original live site remains available at [synthetic education](https://getcyb-staging-web.onrender.com/store/synthetic-ai-quality-y3gatv).

## Acceptance scorecard

Scores are conservative provisional judgments. Unverified items require testing on the updated staging deployment.

| Area | Score | Evidence and remaining work |
|---|---:|---|
| AI generation | 8.0 | Historical 26/26 after schema correction. Fresh first-pass results unverified. |
| Design originality | 7.0 | Sheets 01–13 show industry treatments. Layout patterns still repeat. |
| Visual quality | 7.0 | Local desktop/mobile review and live education screenshots. Premium photography remains missing. |
| Content quality | 7.0 | Specific heading fallback and editable service highlights. Validate claims against each merchant brief. |
| Conversational editing | 8.0 | Existing structured edits and undo/redo; isolated test exercises editor history. Fresh live edits unverified. |
| Editor integration | 8.0 | Existing draft, preview and page model. Isolated browser coverage described below. |
| Mobile responsiveness | 8.0 | Local 390, 768 and 1440 pixel browser checks. Live mobile review and assistive technology testing remain. |
| Functional components | 7.0 | Real CYB components remain connected. Configured booking, checkout and contact submission need staging verification. |
| Publishing | 8.0 | Previous synthetic API run published 26/26. New deployment and full browser publishing unverified. |
| User experience | 7.0 | Review checklist and recovery guidance. Beginner walkthrough and accessibility audit remain. |
| Performance | 7.5 | Historical API latency above. Real-device performance and Core Web Vitals unmeasured. |
| Reliability | 8.0 | Duplicate-guard unit tests and 429 handling. Interrupted live requests and multi-replica recovery unverified. |
| Security | 7.5 | Existing validation and isolation tests plus owner-scoped image checks. Independent security review remains. |
| Cost efficiency | 8.5 | Historical token estimate above. No new paid calls or provider billing reconciliation. |

## Regression and journey

Local backend build, frontend build, lint and 286 backend tests passed. Two suites and two tests were skipped. The isolated browser suite uses a synthetic provider and disposable PostgreSQL. It covers generation, page preview, AI edit, undo/redo, manual name editing, saving and reopening, mobile preview, publishing and public navigation. It seeds verified synthetic accounts and therefore does not establish registration email delivery or verification. The local isolated Playwright journey passed (1 test, 5.6 minutes). Its development console emitted repeated React duplicate-key warnings during the journey; the source needs investigation. See the latest CI run for its result and full screenshot artifacts.

The earlier staging API run covered synthetic registration, login, generation, editing, save/reopen and publication. Browser inspection of the earlier staging deployment covered the five public education pages listed above. Live testing of every site, button, form, booking and commerce flow on the new code remains outstanding. No real payment was activated or submitted.

## Image and model options

Merchant-owned uploads are preferred where rights are confirmed. The existing upload system can serve a selected ready hero image. SVG artwork is a useful fallback and lacks the detail expected for luxury jewelry, fashion and food.

- [Pexels license](https://www.pexels.com/license/) allows commercial website use at no photo-license charge, subject to restrictions. Avoid standalone redistribution, implied endorsement and prohibited uses. Review [API terms](https://www.pexels.com/terms-of-service/) before integration.
- [Unsplash license](https://unsplash.com/license) allows many commercial uses. Its [API guidelines](https://help.unsplash.com/en/articles/2511245-unsplash-api-guidelines) require hotlinking and attribution guidance applies. Check rights for recognizable people and trademarks.
- Curated licensed stock needs a vendor quote and a license covering merchant publication. Generated images have [usage-based pricing](https://developers.openai.com/api/docs/pricing) and require a separate budget and review. No provider was enabled.

GPT-4o mini remains the configured default. The [model pricing page](https://developers.openai.com/api/docs/pricing) lists GPT-5.4 mini as another candidate for an approved comparison. At the historical token volume, its listed US$0.75 and US$4.50 per million rates imply about US$0.140 before any additional reasoning tokens. Quality improvement is unverified. No model was changed.

## Next acceptance gate

Deploy the reviewed commit to existing staging only with authorization. Capture live desktop, tablet and mobile screenshots for all 26 newly generated synthetic sites, measure first attempts and recovery separately, and test configured components and the full browser journey. Obtain explicit approval for the new provider calls and spending cap first. Complete keyboard and screen-reader review, rights-cleared imagery evaluation and cost reconciliation before considering 9.5/10.

## Reproduce

Run `node tests/ai-website-quality/generate.cjs`, start Vite, then run `node tests/ai-website-quality/inspect.mjs`. Set `CYB_QA_URL`, `CYB_QA_OUTPUT` and optionally `CHROMIUM_PATH` as needed. The isolated workflow uses a disposable local database and a synthetic provider. Live scripts require separate authorization and an expiring spending cap.
