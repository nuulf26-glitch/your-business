# Website composition strategy

## Decision

Keep the current production model and launch gate. The fixed page plan is a demonstrated constraint on structure. The contribution of GPT-5.4 mini to the historical 7.38–7.81 scores remains unmeasured. No fresh model outputs were generated for this work. The 9.5/10 target remains open.

## Architecture

The current generator requests one strict schema containing fixed page roles and a small set of design choices. The compiler decides most section order, and the renderer supplies most layouts. A stronger model can improve interpretation and copy, but cannot express layouts outside that system.

The experimental pipeline in `backend/src/website-composition.ts` accepts an injected provider and makes no network requests itself.

1. The direction stage separates audience, goal, supplied facts, missing facts and art direction from visitor copy. It returns the existing website plan in the same response.
2. The existing compiler creates editable pages and resolves available editorial imagery. Merchant assets remain the preferred source of business evidence.
3. The layout stage receives a page specific inventory of section IDs. It can order sections and create pairs, unequal columns or three columns where the content permits.
4. The compiler validates complete coverage, unique IDs, safe group types and the first and last sections. It preserves the existing sections and links. Columns collapse at narrow widths. The editor can select and edit nested sections.
5. Deterministic validation and the existing content review run before the draft is returned. Human visual and accessibility review remains necessary.

The experiment has no production route or provider adapter. The current schema still limits section types, artwork and typography. A next iteration could add a reviewed library of reusable design primitives and merchant approved font and asset choices. Free form HTML or code would make editing and security harder. This implementation uses the existing CYB document model.

## Model assessment

OpenAI lists the following models for the Responses API. Availability for the CYB account has not been checked. The current production configuration pins GPT-5.4 mini and rejects other model names. A future adapter must explicitly allow and price each model, honor its supported reasoning settings, reserve the full cost before each call, and record usage. GPT-6.2 Sol rejects reasoning effort `none`.

| Model | Standard input / output per million tokens | Role |
| --- | --- | --- |
| GPT-5.4 mini | $0.75 / $4.50 | Existing control and inexpensive editing |
| GPT-6.1 Terra | $1 / $5 | Candidate for visual interpretation and editing |
| GPT-6.2 Sol | $2 / $10 | Proposed candidate for direction and composition |
| GPT-6.3 Astra | $8 / $40 | High cost reference for complex design reasoning |

These descriptions reflect the provider catalog, not measured CYB quality. Test Sol against mini first. Terra is a possible later cost comparison. [Model catalog](https://developers.openai.com/api/docs/models), [mini](https://developers.openai.com/api/docs/models/gpt-5.4-mini), [Sol](https://developers.openai.com/api/docs/models/gpt-6.2-sol), [Terra](https://developers.openai.com/api/docs/models/gpt-6.1-terra), [Astra](https://developers.openai.com/api/docs/models/gpt-6.3-astra).

## Design benchmarks

[Tiffany](https://www.tiffany.com/) organizes imagery and product categories around specific collections and service paths. [Noma](https://noma.dk/) gives reservations a clear route and separates its other offerings. [Linear](https://linear.app/) uses product interface examples and a workflow narrative. These public pages suggest useful principles for CYB, including subject specific imagery, task led navigation and coherent sequences. Their brand assets and claims are proprietary and must not be copied. The review inspected public page content and hierarchy. It did not establish pixel level parity.

[Framer](https://www.framer.com/design/) describes responsive stacks and customizable grids. [Webflow](https://help.webflow.com/hc/en-us/articles/38840145286035-Build-a-site-with-Webflow-s-AI-site-builder) exposes page and section refinement. These are useful editing and composition benchmarks. CYB should measure the quality of the resulting pages and how easily merchants can change them.

## Imagery

| Source | Use | Limits |
| --- | --- | --- |
| Merchant uploads | Actual products, premises, menus, portfolios and software screens | Requires verified ownership, descriptions and permission |
| Licensed editorial stock | Illustrative context and atmosphere | Check license and attribution, subject match and crop. Label illustrative images |
| Generated images | Concept art and illustrative hero alternatives | Cost and review required. Label synthetic imagery. Do not imply it depicts the merchant's products |

Use merchant assets first, then licensed illustrations or photographs. Offer generated art only with a separately authorized budget. Keep asset provenance and alt text with the editable section. Stock licensing and human review costs vary.

## Cost estimates

Standard rates, uncached short requests. Token counts are planning assumptions, including any billed reasoning tokens. Actual usage can exceed them. A baseline generation uses 3,500 input and 4,000 output tokens. Direction uses 4,500 and 5,000. Layout uses 5,000 and 1,800. An edit uses 6,500 and 700. Values exclude hosting, taxes, payment fees and human labor.

| Model | Baseline generation | Direction + layout | One edit |
| --- | ---: | ---: | ---: |
| Mini | $0.020625 | $0.037725 | $0.008025 |
| Terra | $0.0235 | $0.0435 | $0.010 |
| Sol | $0.047 | $0.087 | $0.020 |
| Astra | $0.188 | $0.348 | $0.080 |

A deterministic review has zero incremental model cost. An optional Sol text review at 4,000 input and 800 output tokens costs about $0.016. Screenshot review adds image input tokens and needs separate measurement.

For a hypothetical Sunburst image with 500 text input tokens and 3,000 image output tokens, cost is $0.0925. Reference images add input tokens. The output token count varies with size and quality. Two such images cost $0.185. [Image pricing](https://developers.openai.com/api/docs/models/gpt-image-2.6-sunburst), [image guide](https://developers.openai.com/api/docs/guides/image-generation).

A Sol site with one generation, one edit and one example image costs about $0.1995. At ten edits and one image each month, the first month is about $0.3795 and later months about $0.2925. At 100 edits and two images per month, recurring model cost is about $2.185. For a lifetime account over five years that is about $131.19 including initial generation. Over ten years it is about $262.29, exceeding the $246 gross price before other costs. At ten edits and one image monthly, five year model cost is about $17.64. The $20 monthly price and $246 lifetime price remain unchanged. Measure actual usage, retention, abuse, infrastructure and support before setting fair use limits. Lifetime access needs a funded reserve and cost monitoring.

## Proposed live comparison for approval

No paid calls have been made. Request approval for a maximum of **$1.25** in standard API charges. Use isolated staging only. No image generation or paid model review is included.

Use these two identical briefs in all four arms.

1. “Create an English website for an independent sculptural silver jewelry designer. Visitors should understand the design approach and inquire about a commission. Use a restrained graphite and pale blue identity. Do not invent inventory, prices or testimonials.”
2. “Create an Arabic website for a neighborhood restaurant focused on shared mezze lunches. Help visitors browse the menu and ask about ingredients. Use warm terracotta and cream. Do not invent dishes, prices, hours or booking availability.”

For each brief compare mini and Sol with both the current compiler and the proposed composition pipeline. Use the same licensed assets and merchant facts in every arm. For jewelry, request “Change the About heading to Design approach.” For the restaurant, request “غيّر مقدمة صفحة التواصل لتدعو الزائر إلى السؤال عن المكونات.” Apply the same edit in each arm and verify the intended element changed. Eight sites require eight initial generations, four additional layout calls and eight edits. Allow at most two retries of individual calls. No automatic image calls.

Estimated cost for both briefs is $0.4968. Two retries of the most expensive planned call, Sol direction at $0.059 each, raise the estimate to $0.6148. The $1.25 cap is a hard ceiling. Stop on unexpected pricing, model, data exposure, repeated provider errors, invalid safety checks or the cap. Before any live run, implement a durable reservation for every request, including reasoning tokens, and confirm account access and actual model prices. No live adapter is enabled yet.

Blind reviewers to the arm. Capture desktop, tablet and mobile screenshots of every page and editing result. Score the existing 13 criteria individually with evidence. Require 9.5/10 for each site, no critical accessibility, content, security or functional failure, and a correctly targeted edit. Record disagreements and missing evidence. Two briefs can identify promising differences and failures; they cannot establish commercial acceptance across industries. If results fail, stop and review the specific causes before requesting further spend.

## Verification and limits

The local mock comparison uses two hand authored plans. It demonstrates different editable structure and exercises validation, navigation and responsive rendering. It does not measure model quality. See the accompanying screenshots and browser results.

The backend regression suite passed 404 tests with 3 skipped. Frontend Node tests passed 67. The existing storage authorization tests remain in the backend suite. Previous hosted storage and session isolation evidence is in [the structural review](../structural-quality-20261221/README.md). The experimental pipeline has not been tested with live model outputs or hosted storage. Human VoiceOver listening and fluent Arabic review remain open.

## Rendered evidence

[Browser results](browser-results.json) cover 12 viewports: two hand authored briefs, two layouts and three screen sizes. All 12 passed image loading, page error, horizontal overflow, navigation focus and automated axe checks. The mock comparison preserves the hero and content; it changes the page composition. Unequal columns can still look repetitive, and the experiment does not establish an improvement in the historical quality scores.

| Brief | Desktop | Tablet | Mobile |
| --- | --- | --- | --- |
| Jewelry baseline | [view](screenshots/0-baseline-desktop.jpg) | [view](screenshots/0-baseline-tablet.jpg) | [view](screenshots/0-baseline-mobile.jpg) |
| Jewelry composition | [view](screenshots/0-composition-desktop.jpg) | [view](screenshots/0-composition-tablet.jpg) | [view](screenshots/0-composition-mobile.jpg) |
| Restaurant baseline | [view](screenshots/1-baseline-desktop.jpg) | [view](screenshots/1-baseline-tablet.jpg) | [view](screenshots/1-baseline-mobile.jpg) |
| Restaurant composition | [view](screenshots/1-composition-desktop.jpg) | [view](screenshots/1-composition-tablet.jpg) | [view](screenshots/1-composition-mobile.jpg) |

There is no fresh visual quality score. Historical scores remain 7.38–7.81/10, and no site has been accepted against 9.5/10 in this experiment.
