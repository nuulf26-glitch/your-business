# Structural quality review

**Commercial decision — NO-GO.** The acceptance threshold remains 9.5/10 for every website. No paid generation or image calls were made for this revision. The new screenshots are offline recompilations of the saved pilot plans, not fresh model outputs.

## Evidence and comparison

The [previous pilot](../fresh-pilot-20261221/README.md) contains the original screenshots, scores and token ledger. The [original screenshots](../fresh-pilot-20261221/screenshots/) provide the before view. The accompanying screenshots in this directory show the new compiler on desktop, tablet and mobile, with desktop journey views. The structural comparison records hand-authored briefs separately.

| Site | Original | Previous offline replay | Current evidence and remaining weaknesses |
| --- | ---: | ---: | --- |
| ورشة إرث | 7.77 | 7.77 | [Desktop](screenshots/0-desktop.jpg), [journey](screenshots/0-journey.jpg). Stone imagery replaces unrelated filigree artwork. Inquiry steps have individual headings. The photograph is illustrative and does not establish the workshop's actual work. The Arabic wording still needs fluent review. |
| Silver Angle | 7.38 | 7.73 | [Desktop](screenshots/1-desktop.jpg), [journey](screenshots/1-journey.jpg). The earring illustration matches the subject, and the journey separates its introduction from the steps. It still lacks authentic product photography and a distinctive collection of actual pieces. |
| Mezze Table | 7.81 | 7.81 | [Desktop](screenshots/2-desktop.jpg), [journey](screenshots/2-journey.jpg). The menu path and centered journey remain clear. The image is editorial and the real menu requires merchant data. The page rhythm remains close to other dining sites. |
| Review Lane | 7.38 | 7.73 | [Desktop](screenshots/3-desktop.jpg), [journey](screenshots/3-journey.jpg). The workflow illustration matches the brief. The numbered sequence remains a conventional list and has no authentic software screenshots. |

Current numeric scores are **not established**. The previous scores are historical single-reviewer judgments and are not scores for this revision. No site is accepted. The screenshots and technical checks support the observations above, but cannot establish a calibrated visual score or prove fresh model behavior.

## Review method

The 13 criteria retain equal weight and the 9.5 threshold. Record evidence per criterion before assigning a new score. Prompt adherence and industry relevance require checking the brief against each page. Originality requires comparison with other sites and structures. Layout, typography and imagery require inspection at all three sizes. Brand consistency requires checking the supplied identity. Responsiveness and accessibility require viewport and interaction checks, with human assistive-technology review. Navigation and functionality require exercising routes and forms. Content quality requires factual support and distinct page purposes. Editing requires checking the requested target and persistence. SEO requires inspecting page titles, descriptions and heading structure. Do not award points for the mere existence of a feature. Where evidence is missing, mark the criterion unverified and withhold the aggregate.

The deterministic review reports observable checks and corrections. It cannot establish visual originality, factual accuracy, semantic image recognition or human accessibility. The structural comparison measures section types, layouts, item counts, destinations and catalog sources. Identical signatures reveal shared structures. Different signatures alone do not establish originality.

## Architecture and limits

The compiler now separates inquiry guidance from the contact form, uses task-specific journey structures, and puts pickup menus ahead of the business story where requested. Process chapters have contextual labels. The review checks internal targets, explicit feature requests, repeated or thin copy, unsupported numeric claims and editorial subject selection. Unsupported numeric claims and missing explicitly requested functionality block the draft. Planning commentary is removed where safe. The editor rejects clearly misdirected or unchanged operations. No automatic paid corrections are made.

The strongest evidence points to constrained section rendering and limited authentic assets. The model supplies structured copy and layout intent, while the compiler determines most page structures. The prompt cannot create layouts the renderer cannot express. The small editorial library can match known subjects but does not verify a photograph's provenance or represent a merchant's actual products. The model's contribution cannot be isolated from the compiler without a controlled fresh-output comparison. Real product photos, logos, menus, availability, prices, credentials and customer evidence must come from the merchant.

## Cost alternatives

Illustrative standard API rates from the [GPT-5.4 mini](https://developers.openai.com/api/docs/models/gpt-5.4-mini) and [GPT-5.4](https://developers.openai.com/api/docs/models/gpt-5.4) model pages. Assume 3,500 input and 3,000 output tokens per generation, plus 7,000 input and 800 output tokens per edit, without caching, retries or regional uplift.

| Approach | Illustrative API cost | Trade-off |
| --- | ---: | --- |
| Deterministic compiler and review | $0 additional model calls | Reliable checks, limited to supported structures and assets. |
| GPT-5.4 mini generation and edit | $0.024975 per pair | Existing model at $0.75 input and $4.50 output per million tokens. |
| GPT-5.4 generation and edit | $0.08325 per pair | $2.50 input and $15 output per million tokens. Better outputs are unproven. |
| Optional mini correction | $0.009 per call | Assumes 3,000 input and 1,500 output tokens. Disabled in this implementation. |

Actual usage and reasoning tokens can increase costs. Storage, asset licensing, human review and engineering costs are excluded. For lifetime customers, multiply measured usage by the observed frequency and account lifetime before setting any safeguards. No model change or paid pilot is authorized by this report.

## Hosted storage and accessibility

The authorized staging SSH check passed signed synthetic upload, byte-integrity read, cross-owner completion and attachment rejection, owner attachment and cleanup. This used the deployed MediaStorage class with an in-memory ownership database. The separate commercial QA lifecycle exercises real session guards and a real isolated database with a synthetic READY asset and disabled external storage. Together they cover storage and application authorization, but do not prove an authenticated browser upload to the real bucket in one transaction.

The [VoiceOver procedure](../final-quality-preparation/voiceover.md) remains applicable. Automated axe and focus checks do not verify spoken output. Human listening, Arabic pronunciation and rotor review remain open.

## Comparative limitations

The hand-authored comparison includes 12 briefs across jewelry, fashion, restaurants, beauty and technology. Aster Atelier and Loom Archive differ on home and journey structure. Folio Rain and Hem Room differ on home, offering and journey structure. Early Table and Green Relay differ on home and offering. Loom Archive and دار اللؤلؤ share all compared signatures, as do Early Table and بيت الصباح. Beauty and technology pairs differ only on the home signature. These are remaining design-system limitations. They are not evidence of 9.5/10 quality.

## Local verification

The backend passed 401 tests with 3 skipped, and the frontend passed 67 Node tests, build and lint. The mock commercial lifecycle passed against a disposable PostgreSQL database. It covered monthly and lifetime test billing, generation and editing, save and reopen, publish and republish, authenticated media authorization, checkout, booking and merchant isolation. Twelve synthetic sites passed 36 viewport checks. The four saved plans were rendered at three viewport sizes with no observed overflow, broken images or axe violations. The browser checks do not establish screen-reader compliance.

## Hosted verification

The isolated commercial QA service deployed commit `756ab80`. Its health endpoint reported the authenticated mock acceptance passed. The lifecycle uses real sessions and database ownership checks, with mock AI and billing providers. The [hosted browser results](hosted-browser.json) cover 36 viewport checks across 12 synthetic sites. One initial mobile check reported a broken image while the same asset passed on desktop and tablet. The affected site and remaining sites passed on the bounded rerun. No production service was deployed and no paid provider calls were made.

The signed staging storage check returned upload, read integrity, cross-owner completion denial, cross-owner attachment denial, owner attachment and cleanup as true. Its ownership store was an in-memory fixture. The authenticated hosted lifecycle separately verified session guards and database ownership against a synthetic asset with external storage disabled.
