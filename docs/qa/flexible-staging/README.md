# Flexible builder staging acceptance

## Scope

The flexible engine is opt-in and disabled by default. The server permits mock execution only in the isolated commercial QA service or a loopback test database. Live execution additionally requires the dedicated AI staging service, an explicit live gate and a separately authorized, expiring QA reservation. Production cannot enable this path. No live calls or payments were made for this change.

The draft stage compiles bounded section and asset references. A separate layout stage compiles nested responsive grids without executing generated HTML, CSS or JavaScript. Existing editor operations, persistence and publishing remain authoritative. Uploaded assets are verified against the signed-in account. When no uploads are supplied, the server can select licensed illustrative editorial assets for recognized industries. These are identified as editorial imagery and are not merchant inventory.

## Verification

Local backend regression passed 417 tests with 3 skipped. Frontend lint and both builds passed. The isolated commercial lifecycle and authenticated browser test cover generation, nested AI edits, manual editing, undo/redo, save/reopen, preview, publish and republish. The commercial lifecycle tests session authorization, cross-merchant asset denial, upload authorization guards, mock billing, orders and bookings. Its storage records are synthetic and storage is disabled, so it does not prove object-byte upload or retrieval on hosted storage.

The [browser results](browser-results.json) contain 15 rendered checks across desktop, tablet and mobile. All reported zero automated axe violations, broken images and horizontal overflow, and keyboard navigation passed. The Arabic fixture checks RTL and distinct navigation labels. These are deterministic mock outputs and do not establish live model quality or 9.5/10 acceptance. Manual VoiceOver listening and real merchant asset verification remain outstanding.

## Screenshots

These are new mock renders, not fresh AI outputs. The historical live scores remain the comparison baseline.

| Fixture | Desktop | Tablet | Mobile |
| --- | --- | --- | --- |
| Jewelry | [0](screenshots/0-desktop.jpg) | [0](screenshots/0-tablet.jpg) | [0](screenshots/0-mobile.jpg) |
| Fashion | [1](screenshots/1-desktop.jpg) | [1](screenshots/1-tablet.jpg) | [1](screenshots/1-mobile.jpg) |
| Restaurant | [2](screenshots/2-desktop.jpg) | [2](screenshots/2-tablet.jpg) | [2](screenshots/2-mobile.jpg) |
| Technology | [3](screenshots/3-desktop.jpg) | [3](screenshots/3-tablet.jpg) | [3](screenshots/3-mobile.jpg) |
| Arabic restaurant | [4](screenshots/4-desktop.jpg) | [4](screenshots/4-tablet.jpg) | [4](screenshots/4-mobile.jpg) |

## Review findings

The renderer supports different hero placements and nested grids, but the mock still repeats the same typography and palette. Jewelry and fashion fixture galleries can dominate the page vertically. The restaurant overlay retains a solid text panel for contrast. Technology needs richer workflow explanation and authentic software screenshots. Real catalogue, menu, booking and contact data must be supplied by the merchant. No live visual quality scores are assigned to these fixtures.

## Human accessibility review

On an authorized Mac, enable VoiceOver and open each published staging page. Use the rotor to inspect headings and landmarks, traverse navigation and controls in reading order, activate links and forms, check announcements for validation errors, and repeat in Arabic with right-to-left reading. Inspect editor layer selection and undo/redo announcements as well. Record browser and OS versions, observed speech, failures and retest results. Automated checks cannot certify screen-reader usability.

## Proposed fresh pilot

Separate owner approval is required. Use `gpt-5.4-mini-2026-03-17` with the Responses API, structured output and no paid image generation. [Model pricing and capabilities](https://developers.openai.com/api/docs/models/gpt-5.4-mini) list $0.75 per million input tokens and $4.50 per million output tokens. API access and exact schema acceptance still require the authorized live run.

Run four fresh website generations, four layout calls and four conversational edits. No automatic retries. Supply the same verified, appropriately licensed asset set available to each brief. Use isolated staging accounts and keep production disabled. Proposed briefs

1. Jewelry — Create an appointment-led studio website for a designer who resets heirloom gemstones. Emphasize the commission process, material details and inquiry journey. Do not invent prices or credentials.
2. Fashion — Create an editorial website for a modest eveningwear label. Emphasize silhouette studies, collection navigation and an inquiry route. Do not invent inventory or shipping promises.
3. Restaurant — Create a welcoming neighborhood restaurant website focused on seasonal vegetarian plates. Prioritize menu discovery, visit planning and table booking when configured. Do not invent dishes, hours or availability.
4. Technology — Create a website for a document approval workflow product. Explain request, review and decision through a visual sequence and a contact journey. Do not invent metrics or customer logos.

After generation request one edit per site, respectively

1. On the home page, make the commission introduction more concise and preserve the other pages.
2. On the collection page, adjust the layout to emphasize the first image on desktop while keeping mobile stacked.
3. On the visit page, clarify the booking action without changing availability or business details.
4. On the workflow page, make the review step heading clearer and preserve the other steps.

Estimated tokens per call are 6,000 input and 3,000 output for drafts, 6,000 input and 1,800 output for layouts, and 7,000 input and 500 output for edits. At standard rates the estimated total is $0.1524. The proposed maximum is $0.66, using twelve durable reservations of $0.055 each. Each reservation is conservative and nonrefundable. Configure the approved run ID, owner, expiration, model and cap before execution. Stop on an unexpected model or price, budget exhaustion, unsafe output, data exposure, provider errors or rejected schemas. Do not retry without a new decision.

Review each rendered site independently at desktop, tablet and mobile against the existing 13 criteria. Require at least 9.5/10 for every site and no critical accessibility, content, security, navigation, checkout or booking failures. Verify edit targeting and untouched content, record screenshots, latency and provider usage, and retain failures. The pilot is not authorization to deploy or merge.
