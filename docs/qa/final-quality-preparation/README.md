# Final quality preparation

No paid generation or image calls were made. The 9.5/10 acceptance gate remains open. This review uses hand-authored synthetic plans and offline replay of saved pilot models. Neither is evidence of fresh model output.

## Implementation and validation

The builder now normalizes Arabic navigation labels when adding pages, including optional diacritics and spacing. The instructions explicitly describe the preview and journey schema. Design profiles prioritize the visitor task for restaurant and software briefs and avoid routing every beauty consultation into the same process layout.

The isolated S3 protocol test exercises signed uploads, checksum verification, decoding, immutable copies, four image roles, retrieval and cross-owner rejection with synthetic images. It uses an ephemeral loopback storage fixture and an in-memory asset database. Hosted S3 storage is not configured in the mock-only QA service, so this does not establish hosted object-storage availability. Existing hosted data and production services were untouched.

The 12 synthetic plans cover paired briefs in jewelry, fashion, restaurants, beauty and technology, plus Arabic jewelry and food. Each compiles to editable pages with a journey, distinct navigation labels and valid section targets. Browser checks cover desktop, tablet and mobile, image decoding, overflow, a single primary heading, navigation and focus, and axe WCAG checks. See [browser results](synthetic-results.json) and [VoiceOver procedure and limitations](voiceover.md).

## Saved pilot comparison

These scores are the historical single-reviewer scores from the [previous report](../commercial-root-causes-20261221/quality-scores.json). The original pilot had a different calibration, including the reported 7.46–7.77 range. The screenshots below replay saved models with the current renderer. The after view applies current art direction and composition to those models. It does not regenerate copy or add the new journey schema. No new comparable 13-criterion score is assigned.

| Saved site | Historical score | Before / after desktop | Remaining weakness observed |
| --- | ---: | --- | --- |
| Pearl Thread Studio | 7.54 | [Before](screenshots/replay/0-desktop-before.jpg) · [After](screenshots/replay/0-desktop-after.jpg) | Pearl image and wider composition improve subject fit. Restoration steps and actual examples still need review. |
| Northline Metal Studio | 7.54 | [Before](screenshots/replay/1-desktop-before.jpg) · [After](screenshots/replay/1-desktop-after.jpg) | Silver cuff replaces unrelated gold imagery. The commission experience remains sparse. |
| Mendline Atelier | 7.62 | [Before](screenshots/replay/2-desktop-before.jpg) · [After](screenshots/replay/2-desktop-after.jpg) | Sewing image fits alterations. Garment-specific case detail is limited. |
| Little Layer Studio | 7.31 | [Before](screenshots/replay/3-desktop-before.jpg) · [After](screenshots/replay/3-desktop-after.jpg) | Rainwear illustration is recognizable. Product photography, sizes and inventory require merchant input. |
| Green Counter | 7.23 | [Before](screenshots/replay/4-desktop-before.jpg) · [After](screenshots/replay/4-desktop-after.jpg) | Ingredient still life is relevant but does not depict a configured takeaway menu. |
| Morning Courtyard | 7.15 | [Before](screenshots/replay/5-desktop-before.jpg) · [After](screenshots/replay/5-desktop-after.jpg) | RTL presentation is legible. The historical model retains duplicate booking labels; new extra pages are deduplicated. Native Arabic review remains open. |
| Quiet Skin Studio | 7.38 | [Before](screenshots/replay/6-desktop-before.jpg) · [After](screenshots/replay/6-desktop-after.jpg) | Serum image supports skincare. It cannot substantiate fragrance-free product claims. |
| Stage Color Studio | 7.54 | [Before](screenshots/replay/7-desktop-before.jpg) · [After](screenshots/replay/7-desktop-after.jpg) | Palette is relevant but lacks a performance context or actual portfolio. |
| Access Signal | 7.38 | [Before](screenshots/replay/8-desktop-before.jpg) · [After](screenshots/replay/8-desktop-after.jpg) | Dashboard image illustrates reporting, without demonstrating this product. |
| Stock Pulse | 7.38 | [Before](screenshots/replay/9-desktop-before.jpg) · [After](screenshots/replay/9-desktop-after.jpg) | Warehouse photo establishes context but cannot show the software workflow. |

Mobile comparisons for every saved site are in [screenshots/replay](screenshots/replay/).

## Synthetic comparison

The paired briefs test compiler choices, not independent model creativity. Desktop, tablet, mobile and journey images are in [screenshots/synthetic](screenshots/synthetic/).

| Cases | Observable distinction | Remaining limitation |
| --- | --- | --- |
| [Aster](screenshots/synthetic/0-desktop.jpg) and [Loom](screenshots/synthetic/1-desktop.jpg) | Commission gallery versus restoration journal and wide pearl image | Aster's short hero column wraps heavily. Both need actual work examples. |
| [Folio](screenshots/synthetic/2-desktop.jpg) and [Hem](screenshots/synthetic/3-desktop.jpg) | Rainwear catalogue versus alteration process | Rainwear uses an illustration. Sewing imagery is generic. |
| [Early](screenshots/synthetic/4-desktop.jpg) and [Green](screenshots/synthetic/5-desktop.jpg) | Breakfast journal versus takeaway catalogue | Food stills are editorial. Real menus need merchant verification. |
| [Still](screenshots/synthetic/6-desktop.jpg) and [Stage](screenshots/synthetic/7-desktop.jpg) | Skincare gallery versus stage makeup journal | Palette image lacks performance context. |
| [Stock](screenshots/synthetic/8-desktop.jpg) and [Flow](screenshots/synthetic/9-desktop.jpg) | Warehouse feature versus software product composition | Neither image represents a verified product interface. |
| [Arabic jewelry](screenshots/synthetic/10-mobile.jpg) and [Arabic café](screenshots/synthetic/11-desktop.jpg) | RTL layout, Arabic labels and no duplicate extra navigation | A fluent reviewer should assess phrasing and spoken navigation. |

## Rating method

Keep all 13 criteria and the 9.5/10 per-site threshold. Score only evidence available for the specific site. The previous repeated ratings for originality, brand, editing and SEO reflected shared renderer behavior and limited evidence, so they cannot establish independent visual originality.

| Criterion | Evidence for a new review |
| --- | --- |
| Prompt adherence | Map each stated requirement to a page or mark it missing. |
| Industry relevance | Compare subject, terminology and visitor tasks with the brief. |
| Originality | Compare composition, page rhythm and imagery against the paired brief. |
| Layout | Inspect hierarchy, spacing and crop at all three widths. |
| Typography | Inspect line breaks, legibility, language and hierarchy. |
| Image quality | Inspect subject match, resolution, crop and attribution. |
| Brand consistency | Compare palette, type and voice across pages. |
| Responsive | Inspect mobile, tablet and desktop screenshots and interactions. |
| Accessibility | Record axe, keyboard, focus and real assistive-technology results separately. |
| Navigation and functionality | Follow each link and test configured forms, booking and checkout. |
| Content quality | Check unique page purpose, useful detail and factual support. |
| Editing | Make and undo a manual edit, save and reopen, then verify published test snapshots. |
| SEO | Inspect per-page titles, descriptions, headings and canonical behavior. |

Merchant readiness is a separate record. Verified product photos, logos, actual menus, staff availability, prices, portfolio evidence and software screenshots require merchant input. Their absence limits commercial readiness and cannot be treated as a failure of visual composition. Stock imagery remains illustrative. Synthetic plans demonstrate compiler behavior only.

## Launch blockers

Fresh live outputs and conversational edits still need the [proposed pilot](pilot-proposal.md). No site has demonstrated 9.5/10. Human VoiceOver speech and fluent Arabic review remain open. Hosted object storage requires an independently configured isolated bucket before a real hosted upload test can be claimed. No production activation is authorized.
