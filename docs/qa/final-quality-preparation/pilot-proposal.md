# Proposed fresh quality pilot

Status is awaiting separate owner approval. No paid calls were made for this preparation.

## Scope

Use the pinned `gpt-5.4-mini-2026-03-17` snapshot with the current strict builder schema and the current conversational edit route. OpenAI documents structured outputs and prices of $0.75 per million input tokens and $4.50 per million output tokens on the standard endpoint. Verify these again immediately before execution.

Source [OpenAI model documentation](https://developers.openai.com/api/docs/models/gpt-5.4-mini).

Four website generations, four edits, at most two retries total, and no image-generation calls. Use only synthetic briefs and isolated staging. Preserve the saved baseline and all new responses. Do not enable live billing or publishing.

## Fresh briefs and edits

| Site | Generation prompt | Conversational edit |
| --- | --- | --- |
| 1 | Create an Arabic website for a small jewelry workshop that discusses resetting inherited stones. Explain how visitors prepare an inquiry. Use a restrained ivory and deep plum palette. Do not invent prices, credentials or turnaround times. | اجعل خطوات الاستفسار أوضح، وغيّر لون العناوين إلى بنفسجي داكن مع الحفاظ على بقية المحتوى. |
| 2 | Create an English website for an independent jewelry designer who makes geometric silver earrings and accepts design inquiries. Give visitors a clear route from the work overview to contacting the designer. Use cool graphite and pale blue. Avoid invented inventory or testimonials. | Make the design inquiry action more prominent and change the heading to “Discuss a silver design”. Preserve all other pages. |
| 3 | Create an English website for a neighborhood restaurant focused on shared mezze lunches. Help guests browse a menu and ask about ingredients. Use warm terracotta and cream. Do not invent dishes, prices, opening hours or booking availability. | Put the ingredient inquiry guidance before the contact form and use a darker terracotta accent. Keep the menu structure. |
| 4 | Create an English website for a software service that helps small teams review document approvals. Explain the request, review and decision workflow without inventing customers, metrics or features. Use deep navy and restrained mint accents. | Update the home headline to “Review document approvals” and clarify the workflow introduction. Keep the existing navigation and unrelated content. |

## Cost and controls

Planning estimate is $0.10 before retries, assuming 3,500 input and 3,000 output tokens per generation and 7,000 input and 800 output tokens per edit. Actual token usage may differ. Two retries at the existing $0.055 conservative reservation each bring the planning estimate to approximately $0.21. Reserve $0.055 per attempted request, at most 10 attempts, for a maximum approved budget of $0.55. Reservations are conservative estimates, not an invoice guarantee.

Use standard nonregional pricing with no paid tools, no images and no cached-token discount assumed. Cap each serialized request at 32,000 UTF-8 bytes, output at 5,500 tokens for generation and 2,400 for editing. Record model, usage and estimated cost after each response. Count failures against reservations. Retry only transient rate limits, at most twice across the run. Stop on unexpected model, pricing, data exposure, repeated provider errors, missing usage, safety failure, exhausted reservation or scope limit. No automatic fallback to templates.

## Acceptance

Review all four sites individually at desktop, tablet and mobile. Apply the existing 13 criteria with the unchanged 9.5/10 minimum per site. Require distinct brief-specific composition and useful page journeys, relevant imagery with clear editorial attribution, no fabricated claims, editable sections, keyboard and screen-reader checks, RTL and unique navigation labels. Verify edits preserve unrelated content and can be saved and reopened in isolated staging. Record screenshots and criterion-level evidence. Any critical accessibility, security, navigation or functional failure rejects the site regardless of average. Report shortfalls without rounding up.

Approval requested only for the above four generations, four edits, up to two retries and $0.55 maximum. No calls until the owner explicitly approves this new plan.
