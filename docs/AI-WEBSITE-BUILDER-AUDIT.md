# CYB AI Website Builder audit and staging plan

## Baseline

The original authenticated `/websites/ai/design` endpoint uses the OpenAI Responses API with `OPENAI_MODEL` or `gpt-4o-mini`. It returns one homepage with a small section list. The existing AI editor supports site styles and section operations. The website editor already supports multiple pages, navigation, responsive overrides, media uploads, products, a business catalogue, booking, inquiry forms, versioned drafts and explicit publishing. Public rendering connects to the existing commerce, booking and inquiry APIs.

The original generator did not construct multiple pages, page metadata, booking or menu interfaces, or reliable links between pages. Gallery placeholders were the main image strategy. AI edits lacked page creation and page metadata operations. There was no durable conversation history.

## Changes on this branch

The authenticated Create flow requests a structured plan and compiles it into CYB's existing page and section model. The AI selects relevant capabilities, copy, palette and home section order. The compiler adds navigable pages, page metadata, internal page links and industry illustrations. It uses the merchant's actual catalogues for products, menus and projects. Booking uses the existing widget and requires merchant setup. Contact forms use the existing inquiry endpoint. The editor can change internal links and all generated sections.

The AI editing flow retains recent proposed edits in the open dialog, supports adding pages and changing page metadata, and handles nested sections. Changes are previewed before applying. The existing publishing and entitlement checks remain in place. Payment activation, domain configuration and publishing are never performed by the generator.

The illustrations are original SVG artwork bundled with the frontend. They are illustrative and can be replaced through the existing media controls. No image service or new paid provider is enabled. The merchant must verify copy, business name, capabilities, imagery and catalogue data. The review checklist identifies setup work. Existing drafts and public websites are unchanged until a merchant explicitly applies and publishes a draft.

## Cost assumptions

The checked-in default is `gpt-4o-mini`. OpenAI lists it as deprecated and publishes standard text rates of USD 0.15 per million input tokens and USD 0.60 per million output tokens. Check the configured model and current rates before rollout.
https://developers.openai.com/api/docs/models/gpt-4o-mini

An illustrative generation using 2,500 input and 5,000 output tokens costs USD 0.003375, approximately AED 0.0124 at 3.6725 AED per USD. One thousand such generations cost about USD 3.38. A modification using 12,000 input and 1,200 output tokens costs USD 0.00252. Actual usage varies with the website size, model, retries and output length. The builder caps output at 5,500 tokens and edits at 2,400 tokens. These estimates exclude hosting, taxes and any separately enabled image services. The existing per-route rate limit remains enabled. No live provider calls were made for this work.

## Effort and remaining verification

For one developer, a reasonable planning estimate for the full feature is 3–6 weeks. Allow roughly 1–2 weeks for generation and editor integration, 1–2 weeks for responsive visual refinement and accessibility, and 1–2 weeks for live-provider evaluation, staging QA and rollout preparation. This is an estimate, not a delivery guarantee.

The isolated QA workflow uses an ephemeral PostgreSQL database, the real API and browser, and a synthetic provider. It exercises 13 industries, creation, editing, draft persistence, explicit publishing, page navigation, image loading and mobile navigation. No real merchant records, payment credentials or provider keys are used. It runs on pull requests. The existing shared Render staging services are pinned to another branch with automatic deploys disabled. Deployment to those services and live-provider quality evaluation require a separate controlled staging rollout and an agreed spending limit. Production deployment is outside this change.
