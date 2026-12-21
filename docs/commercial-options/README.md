# Commercial builder options

Research checked 21 December 2026. Decision status remains **NO-GO for commercial launch**. No vendor was purchased or provisioned, no paid generation was run, and no production changes were made. All timelines below are solo-founder engineering estimates, excluding vendor contracting and design procurement.

## Recommendation

Start with a short, reversible CYB-native design-system sprint and seek a written Duda quote in parallel when authorized. The native route retains merchant isolation, checkout, bookings, CMS, CRM and existing editing. It is the fastest credible path to *testing* the 9.5 target without adding a second platform. It cannot guarantee the target. Use a small set of art-directed, responsive page families, merchant-owned imagery and screenshot review, with a clear stop if quality stays below threshold.

Duda is the strongest documented turnkey API candidate to evaluate if the native sprint fails. Its conventional AI site endpoint retains template structure, while Vibe supports code and chat through partner APIs. Vibe has important portability and language limitations. 10Web is the alternative when portable WordPress sites and a branded editor matter more. Neither is a drop-in replacement for CYB business operations. Obtain written commercial terms, per-site and per-credit pricing, and proof of Arabic and CYB integration before committing.

## Ranked integration options

Ranks prioritize a solo founder's time to a credible, reversible CYB integration, then control, operating exposure and documented APIs. These are complementary technologies, not thirteen independent turnkey builders. Quality describes design potential and documented product capabilities. No fresh vendor-generated sites were tested and no vendor has a verified 9.5 score.

| Rank | Technology | Design and integration fit | Rights, ownership and dependency | Editing and business fit | Estimated effort |
| --- | --- | --- | --- | --- | --- |
| 1 | CYB native design system | Existing flexible pilot scored 6.62–6.85, with one incomplete output. Curated art direction and real assets could improve composition. | CYB controls its code and data, subject to existing dependency and asset licenses. | Existing visual/chat editing and CYB business services. Improve Arabic typography and logical CSS, retest all integrations. | 2–4 weeks for a narrow evidence gate, 4–8 for broader coverage |
| 2 | Duda Partner API and Vibe | AI site creation and prompt iteration are documented. Conventional AI retains template structure; Vibe offers more freedom. | Proprietary SaaS, white label on eligible plans. Editor-site export is static and cannot be reimported. Vibe has no site export. High dependency. | Visual editor, Vibe chat and code. Duda offers commerce and bookings with plan conditions. CYB sync and transaction ownership need custom work. Arabic UI localization is documented, but Vibe is single-language. | 2–5 weeks for limited integration after access, 5–10 for full parity |
| 3 | 10Web Website Builder API | Full WordPress generation, visual and chat editing, multi-page output. Art direction quality unverified. | Proprietary service and plugins, WordPress files and database portable in its WordPress offering. Output terms exclude vendor IP. White-label rights and hosting terms require contract review. | WordPress editing and plugins. CYB commerce and bookings require bridge or embedding; test duplicate order and customer ownership. WordPress can support RTL with compatible themes and plugins. | 3–6 weeks for narrow integration, 6–12 for parity |
| 4 | Puck | React visual editor with nested slots and viewports. Quality depends on CYB components and design guidance. | MIT core, CYB owns its application and stored data. Preserve notices. Self-hosted. | Visual editing and multi-page data model are CYB work. Chat, RTL and business bindings are CYB work. | 3–6 weeks |
| 5 | GrapesJS core | Flexible HTML/CSS visual editing and storage hooks, useful for richer layouts. Quality depends on blocks and design system. | BSD-3-Clause core, preserve notices. Separate Studio SDK has separate commercial terms. Self-hosted core. | Visual editor and CSS controls; chat, page orchestration, RTL and secure CYB bindings require implementation. | 4–8 weeks |
| 6 | Vercel AI SDK | Model and streaming orchestration, useful behind the native design system. It supplies no finished designs. | Apache-2.0 SDK, model/provider terms separate. CYB owns its app subject to third-party rights. | Chat plumbing and structured outputs; visual editing, pages, RTL and business integrations remain CYB's responsibility. | 1–2 weeks for adapter work |
| 7 | shadcn/ui | Reusable styled components and source distribution. Good primitives, limited art direction by themselves. | MIT core; copied components can be maintained in CYB. Audit third-party registries and assets separately. | No standalone editor or generator. Build page composition, RTL and business bindings around components. | 1–3 weeks as a design-system layer |
| 8 | Radix Primitives | Accessible headless controls, styling is entirely CYB's. | MIT core, self-hosted, retain notices. | No site generation or visual editor. Direction provider helps RTL controls; test complete pages and checkout. | 1–2 weeks as a component layer |
| 9 | Craft.js | React drag-and-drop editor framework with custom components. Design depends on implementation. | MIT core, CYB owns app and data. | Editor primitives require UI, AI orchestration, multiple pages, RTL and business bindings. | 4–8 weeks |
| 10 | v0 Platform API | Code-generating agent with iterative prompts and previews. High composition freedom, quality and editability vary. | Proprietary API, generated code is inspectable. Confirm commercial embedding, output terms and third-party dependencies. No general white-label rights inferred. | Code/chat API; full CYB visual editing needs a constrained mapping. Integrations, Arabic and sandbox security require validation. | 3–6 weeks for a constrained pilot, longer for safe publishing |
| 11 | Webstudio | Full visual web builder with flexible CSS. Design depends on editor choices. | Builder AGPL-3.0, network-source obligations require review. Platform includes proprietary parts. | Self-host and CMS options, significant integration work. Chat, RTL and CYB business integration need validation. | 5–10 weeks |
| 12 | bolt.diy | Open AI coding workspace for full-stack generation. Useful for development experiments, not safe unattended merchant publishing. | MIT source, WebContainers production commercial terms separate. Generated dependencies have their own licenses. | Chat and code preview. Visual editing, multilingual page QA, CYB services and sandbox hardening are substantial work. | 6–12 weeks |
| 13 | ZipWP for Hosts | White-label WordPress AI builder for hosts, multi-page generation. Confirm provisioning interfaces and fit. | Proprietary hosted/host offering, domain branding alone is a different tier. Confirm reseller rights, export and plan terms. | WordPress editing, CYB service bridge and Arabic theme/plugin testing required. Public API scope for embedded generation was not established. | 3–8 weeks conditional on partner access |

Effort ranges are for each technology's stated role and are not additive. None of the libraries supplies a full AI website builder alone. No recommendation assumes a vendor can directly operate CYB's existing transaction records.

## Official evidence

- [CYB flexible pilot and evidence](../qa/flexible-pilot-20261223/README.md)
- [Duda AI generation API](https://developer.duda.co/reference/async-site-tasks-generate-site-with-ai-v2), [AI template restrictions](https://developer.duda.co/docs/building-ai-ready-templates), [Vibe conversation API](https://developer.duda.co/docs/how-to-talk-to-a-vibe-sites-ai-agent), [Vibe file API restrictions](https://developer.duda.co/docs/how-to-read-and-update-vibe-site-files)
- [Duda white label and pricing](https://www.duda.co/pricing), [site export limitations](https://support.duda.co/hc/en-us/articles/26519246857495-Site-Export), [Vibe limitations and billing](https://support.duda.co/hc/en-us/articles/42117372639511-Duda-Vibe-Overview), [Arabic UI language](https://developer.duda.co/reference/getting-started-with-the-duda-api), [SSO](https://developer.duda.co/reference/authentication-get-sso-link)
- [10Web partner API](https://10web.io/website-builder-api/), [white label](https://10web.io/white-label-website-builder/), [API workflow](https://10web.io/blog/how-to-integrate-10web-website-builder-api/), [WordPress portability](https://10web.io/wordpress-ai-builder/), [terms](https://10web.io/legal/terms-of-service/)
- [Puck editor](https://puckeditor.com/docs/editor/overview), [Puck license](https://github.com/puckeditor/puck/blob/main/LICENSE)
- [GrapesJS and license](https://github.com/GrapesJS/grapesjs), [core license text](https://github.com/GrapesJS/grapesjs/blob/dev/packages/core/LICENSE)
- [AI SDK docs](https://ai-sdk.dev/docs/introduction), [Apache license](https://github.com/vercel/ai/blob/main/LICENSE)
- [shadcn/ui license](https://github.com/shadcn-ui/ui/blob/main/LICENSE.md), [Radix license](https://github.com/radix-ui/primitives/blob/main/LICENSE), [Radix direction](https://www.radix-ui.com/primitives/docs/utilities/direction-provider)
- [Craft.js and MIT license](https://github.com/prevwong/craft.js), [v0 Platform API](https://www.v0.build/docs/api/v2), [Vercel API announcement](https://vercel.com/blog/build-your-own-ai-app-builder-with-the-v0-platform-api)
- [Webstudio license](https://github.com/webstudio-is/webstudio/blob/main/LICENSE), [Webstudio licensing FAQ](https://github.com/webstudio-is/webstudio-community/blob/main/docs/basics/FAQ.md), [bolt.diy license and runtime caveat](https://github.com/stackblitz-labs/bolt.diy)
- [ZipWP white-label distinctions](https://zipwp.com/docs/white-labeling-business-vs-hosts/), [ZipWP for hosts setup](https://zipwp.com/docs/setting-up-zipwp-for-hosting/)

## Consumer products and adjacent APIs

| Product | Verified integration surface | Decision |
| --- | --- | --- |
| Lovable | [REST API](https://docs.lovable.dev/api-reference/introduction) manages existing projects. [MCP](https://docs.lovable.dev/integrations/lovable-mcp-server) is the documented AI creation path. Business/Enterprise workspace required for REST keys. | Evaluate MCP access and contract rights separately. REST alone does not expose AI generation or editing. |
| Framer | [Server API](https://www.framer.com/developers/server-api-introduction) updates and publishes projects, [plugins](https://www.framer.com/developers/plugins-quick-start) run in the editor. | Useful for managed project updates. Public documentation reviewed did not establish a turnkey white-label AI generation API. |
| Webflow | [Designer API](https://developers.webflow.com/designer/reference/introduction) creates elements, styles and pages in an extension inside Designer. | Genuine extension surface, with an interactive Designer dependency. White-label AI provisioning was not established. |
| Wix | [Headless](https://dev.wix.com/docs/go-headless) exposes commerce, bookings and CMS, [development paths](https://dev.wix.com/docs/overview/platform-overview/development-paths) describe editors and Vibe. | Genuine business APIs. A general white-label AI site generation endpoint was not established in the reviewed docs. |

These products are excluded from turnkey rankings where the required embedding rights and generation surface were not established. A public API alone does not grant resale rights.

## Quality and evidence

Vendor galleries and product demos are marketing evidence. They establish possible interfaces and examples, not the quality distribution of fresh outputs. Existing CYB pilot scores are provisional single-reviewer ratings. The jewelry output failed, and fashion, restaurant and technology scored 6.85, 6.65 and 6.62. No option has demonstrated 9.5 on CYB briefs.

Use the same briefs and merchant assets for each candidate, including two distinct briefs within each industry. Review each page at desktop, tablet and mobile with the existing 13 criteria. Preserve screenshots, reviewer notes and failed outputs. Require a score of at least 9.5 per site, working navigation and editing, no critical accessibility or security failures, and verified booking or checkout wherever requested. Independent human review and real screen-reader checks remain necessary. Merchant evidence such as product prices, real photos, menus and reviews must come from the merchant.

## Economics

Published prices are indicative and change. [Duda pricing](https://www.duda.co/pricing) shows a white-label platform fee and separate site and AI credit charges. [Business plans](https://www.duda.co/pricing/business-plans) show additional Core projects starting around $14 per month with annual billing. Vibe project creation and publishing require a Custom plan according to [Duda documentation](https://developer.duda.co/docs/dudas-mcp); obtain a quote. [10Web](https://10web.io/website-builder-api/) quotes based on volume, hosting and generation. Its [launch announcement](https://10web.io/press-kit/press-release-website-builder-api/) cited enterprise pricing starting at $5 per site, falling to $3.50 at scale. Treat that historical figure as unconfirmed for CYB. [v0 pricing](https://v0.app/pricing) describes credits, and deployment can incur separate costs. Open-source libraries have no per-site license fee in the cited core licenses, but hosting, model calls, security and support remain CYB costs.

Illustrative sensitivity, in USD per merchant, assumes one site and excludes taxes, payment fees, support and platform fixed costs. These are scenarios, not vendor quotes.

| Initial cost | Monthly variable cost | $20 monthly contribution | $246 lifetime contribution after 60 months | After 120 months |
| --- | --- | --- | --- | --- |
| $2 | $1.50 | $18.50 | $154 | $64 |
| $6 | $5 | $15 | -$60 | -$360 |
| $6 | $14 | $6 | -$600 | -$1,440 |

Subtract allocated platform fees and support as well. A $149 monthly fixed fee adds $14.90 per site at ten active sites, before site charges. At 60 months, $246 covers at most $4.10 per month before any initial costs. At 120 months it covers $2.05. Lifetime access has no guaranteed end date, so recurring vendor costs require a funded reserve and a viable downside plan. Do not change customer entitlements or pricing. Model site creation, edit usage, retries, storage, traffic, hosting, provider minimums, and support separately before approving a contract.

## Staging preparation

The offline acceptance harness in scripts/commercial-staging/acceptance.mjs covers merchant-to-provider site resolution, evidence requirements, critical checks and cost sensitivity. Its tests use synthetic fixtures only. It has no network, credentials, billing or publishing operations. Run the command below.

    node --test tests/commercial-staging/acceptance.test.mjs

This is a planning harness. It does not prove real vendor isolation, generation quality, actual costs or end-to-end publishing. Before any hosted integration, obtain a written quote and rights, map a CYB merchant to a separate vendor account/site server-side, test revoked and foreign IDs, verify webhook signatures and replay protection, and use only isolated staging data. Require explicit publish authorization and a rollback/export procedure. Test Arabic mixed-direction text, checkout, booking, CRM writes, CMS updates, analytics and editing across both platforms. Do not enable payment collection or provision a service without approval.

## Decision gates

1. Run a time-boxed native design sprint using existing approved assets and saved fixtures. Review individual screenshots against the unchanged 9.5 threshold.
2. If it fails, request Duda and 10Web written terms covering API access, white-label rights, export, retention, per-site pricing, AI credits, data processing and support.
3. Only after approval, run a small identical-brief comparison on isolated staging. Require secure tenant isolation, functional parity and a cost model that supports both plans.
4. Keep PR #124 and the experimental branch intact. Production revision 4d7cd58 and rollback PR #123 remain protected. Launch remains blocked until quality and economics are verified.

## Cost and integration details by candidate

| Technology | Cost exposure and operating implications |
| --- | --- |
| CYB | Existing hosting plus model calls, assets and support. No added vendor platform fee. Use measured token usage and storage/traffic per site. |
| Duda | Platform subscription, per-published-site subscription and AI credits. White Label pricing is separate from site charges. Additional Core sites start around $14/month on annual billing, subject to plan conditions. Vibe may need Custom access. At standard rates a $20 plan leaves little room for other CYB costs. |
| 10Web | Partner quote for hosting, volume and generation. Published historical enterprise starting price is not a current contract. Verify per-edit charges and minimum commitments. |
| Puck | MIT core with no per-site license fee. CYB pays hosting, model calls, component development and maintenance. |
| GrapesJS | BSD core with no per-site license fee. Studio SDK is a separate commercial product. Budget for editor customization and HTML/CSS security. |
| AI SDK | Apache-2.0 core with no per-site license fee. Model provider usage and infrastructure are separate. |
| shadcn/ui | MIT core with no per-site license fee. Maintain copied code and audit third-party registry licenses. |
| Radix | MIT core with no per-site license fee. Budget for styling and integration. |
| Craft.js | MIT core with no per-site license fee. Budget for editor UI and long-term maintenance. |
| v0 | Credit-based platform pricing, potential hosting and generation charges. Obtain API-specific rates and embedding rights. Do not infer white-label resale from code export. |
| Webstudio | AGPL builder source; budget for hosting and compliance review, and confirm any proprietary component terms. |
| bolt.diy | MIT source, model usage, hosting and separate WebContainers commercial licensing where applicable. |
| ZipWP | Host program or hosting plan costs and generation credits need confirmation. Standard domain white labeling does not establish full resale rights. |

For a native generation, estimate the sum of input tokens times the input rate, output tokens times the output rate, image licensing, retries and any review calls. For routine edits, record tokens per edit and edits per active site. Allocate shared costs across active sites and keep storage and traffic separate. No new model pricing or actual vendor quote was measured here.

Duda Vibe and conventional Editor sites have different capabilities. Vibe projects currently lack export and multilingual support. Conventional Editor AI template generation preserves the supplied structure and can skip unsupported widgets. A single Arabic UI language listing does not verify RTL rendering of generated pages or transactional forms. The [public template gallery](https://www.duda.co/website-builder/templates) lists restaurant, clothing and SaaS examples, but it does not establish fresh generation quality. Review the actual resulting sites before selection.

## Offline contract verification

The mock workflow in scripts/commercial-staging/mock-workflow.mjs exercises draft creation, targeted edits, readback, publication authorization and republishing with synthetic merchants. It models the server-side ownership boundary and has no external calls. The tests establish only the behavior of this fixture. A real adapter must derive merchant identity from authenticated sessions, enforce ownership in persistent storage and verify vendor-side access controls. A boolean passed to the mock is not a production authorization mechanism.

Before a real staging integration, require a vendor test environment and scoped credentials, written permission for the intended white-label use, a cost ceiling, data processing terms and a documented way to deactivate sites. Keep vendor writes disabled until those conditions are satisfied. Test retries with idempotency, webhook replay protection, credential rotation and deletion/export behavior. Use merchant-owned test assets and verify that CYB remains the system of record for orders, bookings and CRM.
