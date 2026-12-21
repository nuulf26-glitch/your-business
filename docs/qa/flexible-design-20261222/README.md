# Flexible design investigation

## Result

The renderer can support substantially different compositions when given a structured description of them. The experimental compiler now accepts brief-specific pages and nested responsive grids. The existing live generation route still uses the original schema. No live output from the new architecture has been tested, and no site is accepted at 9.5/10.

## Approved jewelry comparison

The additional approved work used an estimated $0.013342 of the $0.10 cap. The staging ledger recorded $0.008996 for the generation, $0.003320 for the layout and $0.001026 for the edit. The first generation response was lost when SSH disconnected. Its charge estimate was recovered from the ledger. The layout was then generated against the saved Mini current draft and the edit was applied to that reconstructed layout. No second generation was made. The recovered result is not the missing original generation and cannot complete the factorial comparison.

[Side-by-side rendered screenshots](pilot/jewelry-side-by-side.jpg) · [Reconstructed site and edit](pilot/reconstructed-site.json) · [Usage evidence](pilot/usage.json) · [Browser checks](pilot/browser-results.json)

The reconstruction preserved the pale blue identity and the requested about-page heading changed to “Design approach”. The hero is still a cuff instead of a sculptural silver designer’s specific work. The heading wraps heavily on desktop, secondary pages have short text blocks, and the same imagery is reused across arms. The edit changed the heading and left the previous SEO title and description in place.

| Jewelry arm | Diagnostic mean | Evidence |
| --- | --- | --- |
| Mini current | 7.08 | [Desktop](pilot/0-home-desktop.jpg) |
| Mini composition reconstruction | 7.08 | [Desktop](pilot/7-home-desktop.jpg) · [Mobile](pilot/7-home-mobile.jpg) · [Edit](pilot/7-edited-about.jpg) |
| Sol current | 7.25 | [Desktop](pilot/2-home-desktop.jpg) |
| Sol composition | 7.00 | [Desktop](pilot/1-home-desktop.jpg) |

The reconstructed review uses the historical single-reviewer 12-criterion diagnostic scale. Prompt 8, industry 8, originality 6, layout 7, typography 8, imagery 6, brand 7, responsive 8, navigation 6, content 7, editing 8 and SEO 6. The mean is 7.08. Human accessibility remains unscored. The small differences cannot establish a model or architecture advantage. Prior scores and the original incomplete experiment remain in the [historical report](../strategic-pilot-20261221/README.md).

## Architecture audit

| Constraint | Effect | Experimental response |
| --- | --- | --- |
| Fixed home, about, offering, contact and journey fields in `ai-builder-schema.ts` | Page purposes and content slots repeat | Variable page list and ordered sections in `flexible-website-generator.ts` |
| Industry and feature enums, fixed hero and section variants | Model choices converge on a few familiar layouts | Per-section surface, typography, scale and spacing, plus three hero arrangements |
| Fixed compiler assembly in `ai-website-builder.ts` | AI cannot directly choose a new page hierarchy | New draft compiler preserves a brief-specific section sequence |
| Five composition labels and pattern selection in `builder-composition.ts` | Composition mostly changes hero placement | Nested grids with independent desktop, tablet and mobile track weights and spans |
| Previous layout compiler only stacked or grouped pairs and trios | No deeply nested layouts or independent breakpoints | Bounded tree compiler with reading-order preservation |
| Existing renderer switches on section type | Rich interaction is limited to implemented components | Reuse native interactive components within flexible layout trees |
| Shared editorial CSS and industry selectors | Shared proportions, spacing and typography recur | Opt-in `flex-grid-v1` styling and editable section controls |
| Curated assets and keyword selection in `builder-editorial.ts` and `ai-website-builder.ts` | Repeated subject matches, occasional wrong product | Merchant-approved asset IDs in the new draft; missing assets remain a review issue |
| Content and factual checks rely on text patterns | Unsupported claims and thin copy can escape detection | Retain deterministic checks and require merchant review of facts and assets |
| Existing editor styles and breakpoints are section based | Limited responsive track control | Editor controls for tracks, spans, spacing, alignment and reduced-motion-aware fade |
| Existing public renderer and publication projection | New fields must survive save and publish | Opt-in system and nested section fields are preserved by the document projection |

The implementation remains a bounded component system. It cannot generate arbitrary DOM, CSS, scripts, bespoke widgets or unrestricted animation. The bounds protect editability, keyboard order, merchant data and publication safety. The design engine still needs a hosted end-to-end integration and a live generation review before any rollout. The new experiment has no network client and is not wired into production.

## Reference sites

Three hand-authored fictional briefs use the production renderer and existing illustrative assets. These are design capability demonstrations, not fresh AI outputs or merchant websites.

| Reference | Structure | Rendered evidence |
| --- | --- | --- |
| Aster Atelier | Masthead and wide image followed by three editorial columns | [Desktop](references/0-desktop.jpg) · [Tablet](references/0-tablet.jpg) · [Mobile](references/0-mobile.jpg) |
| Mode Index | Image-first hero and asymmetric nested lookbook | [Desktop](references/1-desktop.jpg) · [Tablet](references/1-tablet.jpg) · [Mobile](references/1-mobile.jpg) |
| Relay Console | Split interface illustration and a three-step workflow | [Desktop](references/2-desktop.jpg) · [Tablet](references/2-tablet.jpg) · [Mobile](references/2-mobile.jpg) |

All nine local viewport checks found one main heading, no broken images, no horizontal overflow and no automated axe violations. Keyboard navigation and focus were checked. [Browser results](reference-browser-results.json) record the observations. Human screen-reader listening, independent visual scoring, asset licensing and merchant authenticity remain unverified. The reference imagery is illustrative. The screenshots demonstrate layout capability and cannot establish a 9.5 acceptance score.

## Safety and editing

The compiler resolves asset IDs against a caller-supplied merchant asset list, rejects unknown assets and unsupported business features, validates link targets and bounds page and section counts. The layout tree accepts existing section IDs only, checks exact coverage and reading order, limits nesting and track sizes, and rejects raw CSS. The existing renderer handles commerce, booking, forms and catalogue sections. Existing merchant authentication, upload authorization, publishing and payment paths remain unchanged. A future integration must obtain assets and capabilities from the authenticated merchant’s server-side records. The injected experiment is not an authorization boundary.

Manual controls edit responsive grids and hero arrangement. Structured conversational edits can update those fields with validation. Original sites retain their existing rendering unless they opt in. New generation and layout calls have no automatic retries. Provider integration and budget accounting must be added and reviewed before any paid use.

## Gap and implementation sequence

1. Integrate the experimental draft and layout adapters with a staging-only provider and durable budget guard, with authenticated asset lookup and explicit failure reporting. Run mock end-to-end create, edit, save, reopen and publish tests first.
2. Add richer native primitives only where the reference review shows a gap, such as captions, pull quotes, constrained overlays and accessible product detail galleries. Preserve reading order and all existing business integrations.
3. Exercise real merchant-provided images and facts in isolated storage. Verify publishing and authorization, including cross-merchant denial and rollback. Complete human keyboard and screen-reader review in English and Arabic.
4. Review fresh outputs from distinct briefs with the same assets and independent reviewers. Require 9.5/10 for every site with no critical failures. Any paid comparison requires a new itemized approval.

No additional paid calls, production changes, payment activation or merges were performed. Production revision 4d7cd58 and rollback PR #123 remain outside this work.
