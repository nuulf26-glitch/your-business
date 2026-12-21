# PR #124 paid pilot and design review

**NO-GO. No site reaches 9.5/10.** Scores are provisional manual judgments of rendered screenshots. The after views replay saved pilot copy through the revised design engine locally. They do not measure fresh generation from the updated instructions.

## Evidence and individual scores

The previous 7.46–7.77 range came from different historical briefs. See the [historical report](../commercial-hosted-design-20261220/README.md). The paired scores below compare the actual fresh pilot renders with the non-billable replay. Each site was reviewed at desktop, tablet and mobile sizes. The [scorecard](quality-scores.json) contains all 13 equally weighted criteria.

| Site | Before | After | Remaining weakness | Evidence |
|---|---:|---:|---|---|
| Pearl Thread Studio | 7.31 | 7.62 | Pearls now match restoration; no restringing process imagery or actual portfolio. | [Before](screenshots/1-desktop.jpg) · [After](after/screenshots/1-desktop.jpg) · [Mobile](after/screenshots/1-mobile.jpg) |
| Northline Metal Studio | 7.23 | 7.62 | Cuff replaces gold ring; sparse commission journey and no original work samples. | [Before](screenshots/2-desktop.jpg) · [After](after/screenshots/2-desktop.jpg) · [Mobile](after/screenshots/2-mobile.jpg) |
| Mendline Atelier | 7.31 | 7.62 | Sewing detail fits repairs; the page still lacks garment-specific process examples. | [Before](screenshots/3-desktop.jpg) · [After](after/screenshots/3-desktop.jpg) · [Mobile](after/screenshots/3-mobile.jpg) |
| Little Layer Studio | 7.08 | 7.46 | Original rain-jacket illustration replaces adult eveningwear; no actual products or sizing chart. | [Before](screenshots/4-desktop.jpg) · [After](after/screenshots/4-desktop.jpg) · [Mobile](after/screenshots/4-mobile.jpg) |
| Green Counter | 7.15 | 7.46 | Vegetable composition fits the lunch theme; no takeaway packaging or current menu. | [Before](screenshots/5-desktop.jpg) · [After](after/screenshots/5-desktop.jpg) · [Mobile](after/screenshots/5-mobile.jpg) |
| Morning Courtyard | 7.08 | 7.46 | Alcohol-free flatbread scene fits breakfast broadly; regional identity and real availability remain unspecified. | [Before](screenshots/6-desktop.jpg) · [After](after/screenshots/6-desktop.jpg) · [Mobile](after/screenshots/6-mobile.jpg) |
| Quiet Skin Studio | 7.54 | 7.54 | Serum image remains relevant but cannot establish fragrance-free products; appointment details are sparse. | [Before](screenshots/7-desktop.jpg) · [After](after/screenshots/7-desktop.jpg) · [Mobile](after/screenshots/7-mobile.jpg) |
| Stage Color Studio | 7.08 | 7.62 | Color palette replaces skincare imagery; no stage-work portfolio or preparation examples. | [Before](screenshots/8-desktop.jpg) · [After](after/screenshots/8-desktop.jpg) · [Mobile](after/screenshots/8-mobile.jpg) |
| Access Signal | 7.23 | 7.46 | Dashboard photo conveys reporting but is not the product or an accessibility workflow demonstration. | [Before](screenshots/9-desktop.jpg) · [After](after/screenshots/9-desktop.jpg) · [Mobile](after/screenshots/9-mobile.jpg) |
| Stock Pulse | 7.23 | 7.54 | Warehouse scene replaces abstract art; actual software screens and operational examples remain absent. | [Before](screenshots/10-desktop.jpg) · [After](after/screenshots/10-desktop.jpg) · [Mobile](after/screenshots/10-mobile.jpg) |

All tablet, mobile and edited desktop screenshots are in [after/screenshots](after/screenshots/). The original pilot screenshots and edited views are in [screenshots](screenshots/). The synthetic briefs and editable model snapshots are in [pilot fixtures](../../../tests/design-qa/paid-pilot-fixtures.json).

## Findings and changes

Subject selection now distinguishes pearls, silver cuffs, repairs, outerwear, plant-based food, regional breakfast, stage makeup, reporting and warehouses. The outerwear illustration is original CYB artwork. Photo sources and licenses are recorded in [the asset manifest](../../../public/images/editorial/sources.json). Specific subjects take precedence over general industry images. Secondary imagery is omitted when no relevant second asset is available. Brief signals select different compositions within an industry. The restaurant catalogue layout keeps the food in view on desktop. Generation instructions request distinct page purposes and prohibit invented facts. Existing published models retain their stored design.

The pilot produced 10 editable multi-page models and 10 structured edits. The snapshots show the requested section changes. Review remains necessary for repeated copy across home and detail pages, unsupported specificity, and real merchant data. Product, booking, checkout and contact configuration depend on merchant setup. No new live provider outputs were generated after the design changes.

## Verification

- [Original browser results](browser-results.json) and [replay results](after/browser-results.json) each cover 30 views. No reported axe WCAG A/AA violations, broken images, horizontal overflow, page errors or failed hero navigation in these checks.
- Local Chrome screenshots were visually reviewed for composition, reading order, crops, contrast appearance and mobile layout. Automated accessibility checks cover WCAG through 2.2 AA. Real screen-reader and physical-device review remain open.
- Backend regression passed 49 suites and 375 tests with local PostgreSQL and FFmpeg. Frontend build, backend build, lint and the offline budget/retry mock passed. Targeted subject and composition tests passed.
- Revision `c578115` is live on the isolated mock-only staging service. [Hosted browser checks](hosted-c578115/browser-results.json) passed for six representative synthetic sites at three sizes. [Keyboard checks](hosted-c578115/keyboard-results.json) passed for English and Arabic. [Hosted screenshots](hosted-c578115/screenshots/) are included.
- Historical hosted checkout, booking, entitlement and publishing acceptance is recorded in the linked historical report. The revised branch CI reruns the mock lifecycle. The paid pilot did not rerun those hosted journeys.

## Cost and scope

The approved staging pilot used gpt-5.4-mini-2026-03-17 for 10 generations and 10 edits, with zero retries and zero image calls. [Usage](usage.json) records an estimated $0.054984 and $1.10 reserved against the $1.21 cap. This is a token-price estimate, not a provider invoice. No further paid calls were made.

## Launch blockers and estimate

All ten sites remain below 9.5. Improve page-specific depth, real merchant product and portfolio imagery, actual software workflow visuals, and multilingual content review. The remaining historical industries need equivalent subject coverage and review. Complete real assistive-technology testing and fresh live-generation review on the revised commit. Allow approximately 2–4 engineering days plus 0.5–1 day for review and any separately approved fresh generation pilot. This estimate does not guarantee 9.5.

Production revision 4d7cd58 and rollback PR #123 remain untouched. PR #124 remains unmerged. No production deployment, payment activation or promotion is authorized. A fresh live quality pilot or paid image generation needs separate approval.
