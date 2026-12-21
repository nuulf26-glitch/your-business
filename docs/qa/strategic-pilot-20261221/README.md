# Controlled staging comparison

## Result

No website met the 9.5/10 acceptance target. Seven of eight arms produced reviewable sites. The jewelry Mini composition arm failed validation and its draft was lost. The comparison is incomplete.

[Jewelry comparison](screenshots/brief-0-comparison.jpg) and [Arabic restaurant comparison](screenshots/brief-1-comparison.jpg) show rendered desktop screenshots. The [saved websites and edits](sites.json), [browser results](browser-results.json), [usage](usage.json) and [criterion ratings](reviewer-scores.json) support the review. Screenshots for each page and screen size are in the [screenshots directory](screenshots/).

## Scope and spend

Both model IDs returned HTTP 200 from the staging account. OpenAI lists standard prices of $0.75 and $4.50 per million input and output tokens for [GPT-5.4 mini](https://developers.openai.com/api/docs/models/gpt-5.4-mini), and $2 and $10 for [GPT-6.2 Sol](https://developers.openai.com/api/docs/models/gpt-6.2-sol). Both support structured outputs through Responses. Sol used low reasoning effort and Mini used none.

Eight generations and four layouts were called. Seven edits completed. One edit request returned HTTP 400 and was retried with a structured schema. One layout failed the compiler because it grouped an interactive section. Its draft was not checkpointed, so the arm was left incomplete. Remaining stages were checkpointed and invalid groupings were safely flattened. No additional model call was made to replace the missing arm.

The 19 successful responses total an estimated $0.116601 using reported token usage and standard rates. The failed request retained a $0.017017 reservation. The durable staging ledger ended at $0.133618 against the $1.25 cap. There were 20 HTTP calls and one retry. These are usage based estimates, not an invoice. No image generation was called.

## Individual review

The diagnostic mean averages the 12 observed criteria. Accessibility remains unverified pending human assistive technology review, so a 13 criterion acceptance score is unavailable. Ratings are one reviewer’s judgments. They cannot be directly compared with the earlier 7.38–7.81 scores, which used 13 criteria and different briefs.

| Site | Model and architecture | Diagnostic mean | Main weakness |
| --- | --- | --- | --- |
| [0](screenshots/0-home-desktop.jpg) | Mini, current | 7.08 | Specific headline and pale blue identity, with a generic cuff image and brief secondary pages. |
| Missing | Mini, composition, jewelry | Unavailable | Invalid grouping, draft not saved. |
| [1](screenshots/1-home-desktop.jpg) | Sol, composition, jewelry | 7.00 | Brand name replaces the descriptive headline and the requested blue identity is weak. |
| [2](screenshots/2-home-desktop.jpg) | Sol, current, jewelry | 7.25 | Clear commission path, but the familiar split hero and same image limit distinction. |
| [3](screenshots/3-home-desktop.jpg) | Mini, composition, restaurant | 6.25 | Arabic planning commentary and an edit that instructs the merchant to invite visitors. |
| [4](screenshots/4-home-desktop.jpg) | Mini, current, restaurant | 6.83 | Shared meal headline works, but the contact edit reads like an instruction and the menu is empty. |
| [5](screenshots/5-home-desktop.jpg) | Sol, composition, restaurant | 7.17 | Clear ingredient inquiry and terracotta palette, with a generic brand headline and empty menu. |
| [6](screenshots/6-home-desktop.jpg) | Sol, current, restaurant | 7.42 | Strongest observed Arabic copy and identity, with the same photo and repeated section rhythm. |

The site numbers identify the saved data, score file and screenshot filenames. The missing arm has no screenshot.

The criteria are prompt adherence, industry relevance, originality, layout, typography, imagery, brand consistency, responsiveness, accessibility, navigation and functionality, content, editing and SEO. The score file records each observed judgment. Accessibility is unscored. Navigation covers local preview links and focus. Forms were rendered in preview and were not submitted to a live merchant. Menu entries and commission portfolios require merchant content. SEO review covers generated page titles and descriptions. Publication and search indexing were not verified.

## Visual and functional evidence

The briefs used the same existing silver cuff image or mezze photograph across arms. This controlled imagery, with limited variety and no independent licensing review. The same page renderer and compiler selected the assets. Neither brief supplied real inventory, prices or customer evidence.

The first render exposed overlapping Arabic hero text and imagery. The [earlier comparison](before-rtl-fix/brief-1-comparison.jpg) records the defect. A CSS grid correction separates them. The final screenshots use the corrected renderer for all arms. All 21 home viewports passed checks for image loading, horizontal overflow, hero overlap and automated axe violations. Desktop navigation links and focus were exercised for each completed site. Human screen reader testing and independent Arabic review remain open.

The comparison also exposed instructions in Arabic visitor copy. A new check rejects common instruction text in AI edits and flags it in generated copy. A deterministic repair converts invalid groups to stacks when all section IDs are known. Unknown or duplicate sections still fail validation. The changes apply to future requests through the relevant code paths. The experimental composition pipeline remains outside the production route.

## Cost and time

The table uses successful responses only. Generation time includes the layout call where applicable. The failed arm has no edit. Per-call token counts and timings are in the usage file.

| Brief | Model and architecture | Estimated USD | Generation seconds | Edit seconds |
| --- | --- | --- | --- | --- |
| Jewelry | Mini current | 0.005607 | 6.09 | 2.57 |
| Jewelry | Mini composition | 0.008781 | 12.63 | Unavailable |
| Jewelry | Sol current | 0.014328 | 12.75 | 1.32 |
| Jewelry | Sol composition | 0.025570 | 27.09 | 1.37 |
| Restaurant | Mini current | 0.005923 | 3.51 | 1.84 |
| Restaurant | Mini composition | 0.010400 | 7.02 | 0.90 |
| Restaurant | Sol current | 0.016034 | 14.09 | 2.28 |
| Restaurant | Sol composition | 0.029958 | 35.51 | 2.78 |

## Recommendation

Sol with the current compiler was strongest on these two briefs. The extra layout stage cost more and did not produce a consistent visual gain. Both models used nearly identical hero structures and imagery. The renderer and available section types still constrain originality.

A promising production candidate uses Sol for initial design and Mini for routine edits with narrow, validated context. The pilot did not test that hybrid on the same Sol generated site. Mini’s Arabic edits returned instructions in both observed restaurant arms. Route ambiguous or failed edits to a review path and retain the original website when validation fails. Test the hybrid before rollout.

Observed mean edit cost was about $0.00110 for Mini and $0.00300 for Sol. Observed Sol current generation averaged $0.01214. At 100 edits per month for ten years, the observed Mini edit cost projects to about $13.20 plus initial generation. Larger sites and longer reasoning can cost much more. The earlier [planning estimate](../strategic-composition-20261221/README.md) used $0.008025 per Mini edit and $0.020 per Sol edit. At 100 monthly edits over ten years, those assumptions imply about $96.30 and $240 in edits alone. The latter approaches the $246 lifetime price before hosting, support or taxes. The $20 monthly price and lifetime entitlement remain unchanged. Measure actual usage and retain cost controls before any rollout.

## Limits

The missing arm prevents a complete factorial comparison. Each arm has one sample per brief, and no independent reviewer scored the sites. The layout correction was introduced during the run. These results support a direction for further work and do not establish commercial acceptance. A new paid run needs separate approval for any additional calls. Production revision 4d7cd58 and rollback PR #123 remain untouched.
