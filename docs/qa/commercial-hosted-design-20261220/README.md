# PR #124 design acceptance

**NO-GO. No website meets 9.5/10.** Scores below are provisional reviewer judgments of matched local replays of saved pilot copy. They are not fresh model-generation scores. The hosted checks use separate, hand-authored synthetic briefs. Neither establishes commercial acceptance.

Staging runs commit `6b52402`. The 33-viewport screenshot set was captured at `8d4330a`. The subsequent backend-only change applies composition to merchant-owned hero images and leaves the synthetic preview rendering unchanged. Hosted lifecycle acceptance was checked again at `6b52402`.

## Matched pilot review

Before links show the previous editorial revision. After links show the same saved copy with the current renderer and brief-based composition selection. Tablet and mobile screenshots sit beside each desktop image in [pilot-replay/screenshots](pilot-replay/screenshots/). The replay uses a fixed provider suggestion and does not reproduce a fresh provider response.

| Site | Before | After | Before / after | Remaining weakness |
|---|---|---|---|---|
| Fashion 1 | [Before](../commercial-design-20261220/screenshots/fashion-1-desktop-home.jpg) | [After](pilot-replay/screenshots/fashion-1-desktop.jpg) | 7.69 / 7.69 | The eveningwear image shows finished garments rather than alteration work. The journal rule improves hierarchy, but the service story still lacks process imagery. |
| Fashion 2 | [Before](../commercial-design-20261220/screenshots/fashion-2-desktop-home.jpg) | [After](pilot-replay/screenshots/fashion-2-desktop.jpg) | 7.62 / 7.62 | The portrait now leads on the left and retains the outfit. The collection has no merchant inventory or size information. |
| Jewelry 3 | [Before](../commercial-design-20261220/screenshots/jewelry-3-desktop-home.jpg) | [After](pilot-replay/screenshots/jewelry-3-desktop.jpg) | 7.77 / 7.77 | The gold still life fits the brief. The commission process remains text-heavy and the red secondary image competes with the restrained hero. |
| Jewelry 4 | [Before](../commercial-design-20261220/screenshots/jewelry-4-desktop-home.jpg) | [After](pilot-replay/screenshots/jewelry-4-desktop.jpg) | 7.69 / 7.69 | The catalogue composition separates it from commissions. Stock imagery cannot show actual inventory, and the wide crop limits product detail. |
| Beauty 5 | [Before](../commercial-design-20261220/screenshots/beauty-5-desktop-home.jpg) | [After](pilot-replay/screenshots/beauty-5-desktop.jpg) | 7.69 / 7.69 | Bridal imagery fits appointments. The secondary brushes image adds little detail about the service, and availability needs configuration. |
| Beauty 6 | [Before](../commercial-design-20261220/screenshots/beauty-6-desktop-home.jpg) | [After](pilot-replay/screenshots/beauty-6-desktop.jpg) | 7.69 / 7.69 | The serum scene is relevant. The blue secondary photograph clashes with the warm hero and consultation content remains broad. |
| Restaurant 7 | [Before](../commercial-design-20261220/screenshots/restaurant-7-desktop-home.jpg) | [After](pilot-replay/screenshots/restaurant-7-desktop.jpg) | 7.69 / 7.69 | The scene-first layout supports dining. The stock table does not establish Italian cuisine, and menu and reservation data remain necessary. |
| Restaurant 8 | [Before](../commercial-design-20261220/screenshots/restaurant-8-desktop-home.jpg) | [After](pilot-replay/screenshots/restaurant-8-desktop.jpg) | 7.77 / 7.77 | The café counter is relevant. The secondary café scene is repetitive and the seasonal menu needs merchant details. |
| Technology 15 | [Before](../commercial-design-20261220/screenshots/technology-15-desktop-home.jpg) | [After](pilot-replay/screenshots/technology-15-desktop.jpg) | 7.46 / 7.46 | The wider copy column improves line breaks. The blue structure remains abstract and the service cards lack concrete examples. |
| Technology 16 | [Before](../commercial-design-20261220/screenshots/technology-16-desktop-home.jpg) | [After](pilot-replay/screenshots/technology-16-desktop.jpg) | 7.54 / 7.54 | The product composition differs from cloud consulting. Abstract artwork does not demonstrate a workflow or product interface. |

The same integer criterion scores remain appropriate after review. The targeted layout changes did not resolve the content, imagery, editing and business-data limitations enough to raise the overall ratings. The [previous criterion scores](../commercial-design-20261220/quality-scores.json) remain the scorecard for these replays. Criteria are equally weighted across prompt adherence, industry relevance, originality, layout, typography, imagery, brand consistency, responsive design, accessibility, navigation and functionality, content, editing and SEO.

## Other historical cases

These 16 cases have no new industry artwork or matched review. Their scores remain historical and are not current acceptance scores. The [previous review](../commercial-design-20261220/README.md#unchanged-cases) links each screenshot and records each weakness.

| Site | Historical score | Unresolved issue |
|---|---:|---|
| Fitness 9 | 7.00 | Large headline and limited class details |
| Fitness 10 | 7.08 | Dominant headline and unconfigured booking |
| Real estate 11 | 7.15 | Missing property inventory |
| Real estate 12 | 6.69 | Generic leasing imagery and service detail |
| Education 13 | 6.77 | Broad book symbol for language tutoring |
| Education 14 | 6.77 | Book art misses hands-on science |
| Retail 17 | 6.54 | Bag symbol misses stationery and inventory is empty |
| Retail 18 | 6.46 | Repeated bag symbol misses home accessories |
| Travel 19 | 7.08 | Booking requires real availability |
| Travel 20 | 6.92 | City and desert layouts remain similar |
| Creative 21 | 6.69 | Generic image symbol and missing portfolio work |
| Creative 22 | 7.00 | Actual photography portfolio needed |
| Wellness 23 | 6.77 | Leaf symbol is generic for meditation |
| Wellness 24 | 6.92 | Breathwork and meditation layouts repeat |
| Home 25 | 6.54 | Furniture symbol is broad for styling |
| Home 26 | 6.46 | Maintenance activity and booking remain underrepresented |

## Architecture and review

The structured plan now requests a composition based on the visitor's purpose. Brief signals select gallery, catalogue, journal, feature or product presentations for the five priority industries. The renderer respects manual hero variant changes. Fallback palettes vary by brief when the provider supplies no usable palette or generic navy. Explicit merchant colors and usable provider palettes retain priority. Existing published sites retain their stored design system.

The matched replay exposed a cropped fashion catalogue image and cramped cloud headline. The final CSS adjusts those two compositions. The workflow product still needs real interface evidence. The wider industry library and page-level content remain launch blockers.

The hosted synthetic preview is read-only and contains build-time examples. It uses the production renderer and builder without merchant records. Different prompts within each priority industry produce different compositions and imagery. Unit tests exercise the same selection on new builder output. The preview does not establish that a live provider will select or write equally well.

Review covered desktop, tablet and mobile crops, reading order, contrast appearance, typography and navigation. Keyboard checks covered skip-to-content, main focus, mobile menu Escape and focus return, contact labels and RTL direction for English and Arabic. Automated checks cover WCAG A/AA rules through 2.2. Screen-reader and physical-device testing remain open. Arabic checkout and booking behavior have existing functional coverage, with hosted lifecycle acceptance using mocks.

## Evidence and launch blockers

- [Hosted browser checks](browser-results.json), [hosted screenshots](screenshots/), [keyboard checks](keyboard-results.json), [final revision sample](final-sample/browser-results.json), [matched replay browser checks](pilot-replay/browser-results.json) and [individual score data](quality-scores.json).
- Hosted staging uses mock billing and AI. Its acceptance script verifies monthly and lifetime entitlements, signed webhook replay, generation, editing, saving, reopening, publishing and republishing, server-priced checkout, merchant isolation, availability, booking and cancellation.
- No live AI generation or paid payment processing was run. Real generation quality, merchant-owned imagery, actual catalogue and availability data, remaining industries, and assistive-technology review still require work.
- Production revision 4d7cd58 and rollback PR #123 remain protected. PR #124 remains unmerged.

## Consolidated paid test proposal

Approval is required before any paid calls. Use `gpt-5.4-mini-2026-03-17` through the Responses API for 10 generations and 10 conversational edits, with at most 2 text retries. Test two distinct briefs per priority industry, including Arabic in two of the ten. Use existing licensed imagery and no image-generation calls.

At 3,000 input and 1,500 output tokens per attempt, 22 attempts cost approximately $0.20 at the published $0.75 and $4.50 per million tokens. The proposed maximum approved budget is **$1.21**, using the existing $0.055 reservation per attempt and a staging-only cap. Actual usage can differ. [OpenAI model and pricing documentation](https://developers.openai.com/api/docs/models/gpt-5.4-mini).

Accept each site only at 9.5/10 or higher across the same 13 criteria, with no critical accessibility, content, navigation, checkout, booking or isolation failures. Review desktop, tablet and mobile evidence and editing results individually. Stop on budget exhaustion, an unexpected model or price, data exposure, repeated provider errors or a failed safety check. Any image-generation pilot needs separate approval.

## Estimate

Allow roughly 2–4 engineering days for broader industry design, page content and accessibility work, plus 0.5–1 day for an approved live pilot and review. This is a planning estimate, not a guarantee of reaching 9.5. Commercial launch remains blocked until every accepted site passes.
