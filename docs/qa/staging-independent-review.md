# Independent V1 acceptance packet

Decision remains NO-GO until independent review is recorded. The threshold is 9.5/10 for each complete site. Automated scans, assistant assessments and historical model scores do not establish acceptance.

## Evidence

- [Staging recovery and verified checks](cyb-v1-staging-acceptance.md) records the accepted staging journeys, axe results and remaining manual checks.
- [Evidence directory](staging-acceptance-evidence/) contains synthetic staging guided and published screenshots at desktop, tablet and mobile sizes. Guided screenshots show a dialog state, and published screenshots show a synthetic site. They do not prove AI quality.
- The same directory contains historical live-generation screenshots of the jewelry and technology examples from the final local QA run. These are local renders, not proof of the staging renderer or of current live generation. Review all pages in the saved local QA session if available, and mark any unavailable page unscored.
- [Historical fashion and restaurant evidence](visual-acceptance/README.md) links earlier screenshots. Their older candidates must not be treated as current acceptance.
- Verify the files with `cd docs/qa/staging-acceptance-evidence && shasum -a 256 -c SHA256SUMS`. Evidence has no independent scores.

## Independent visual review

1. Record reviewer, date, candidate commit, source and URL or evidence file for every page. Confirm the reviewer did not create the candidate.
2. Review each complete site at 1280×800, 768×1024 and 390×844. Open each page, product detail, navigation, contact and checkout where applicable. Check actual published metadata separately. Review both English and Arabic where supplied.
3. For each site score each criterion from 0 to 10 with a specific observation and page/viewport. Mark missing evidence unscored. Criteria are prompt adherence, industry relevance, originality, layout, typography, imagery, brand consistency, responsive design, accessibility, navigation and functionality, content, editing and SEO.
4. Record the overall site score and rationale. Any material defect or missing required evidence prevents acceptance. Require at least 9.5/10 for each site, and preserve before/after evidence for corrections. Confirm merchant names, prices, currency, stock and approved content remain unchanged. Escalate any regression.

## Independent screen-reader and keyboard review

1. Use Safari with VoiceOver on macOS. Start or stop VoiceOver with Command–F5. Use Control–Option–Right Arrow to read forward, Control–Option–Command–H to move by heading, and Control–Option–U to open the rotor for headings and landmarks. Use Control–Option–Space to activate the focused control. Where available also test Firefox with NVDA on Windows. Record exact versions and language. Use a synthetic staging account and avoid paid generation and payment activation.
2. Navigate by headings and landmarks. Tab through the skip link, menus, dialog, media controls and editor. Verify visible focus, logical order, Escape behavior and return to the invoking control.
3. Complete guided entry, skip optional fields, add and edit a synthetic product and image, review confirmation, save and reopen a draft, and publish only with the existing authorized test entitlement. Check direct-prompt entry without dispatching a paid request. Listen for labels, validation, upload and save status. Check confirmation and error announcements.
4. Read published navigation and forms, verify names and errors, and inspect product prices and currency. Test Arabic reading order and mixed-direction numbers. Check text zoom and reflow at 200%, and use the browser at 400% where feasible. Manually inspect the incomplete contrast, icon and file-label cases noted in the staging report.
5. Record pass/fail/blocked per step, exact speech or behavior, reproduction steps and evidence. Automated axe and accessibility trees are supporting evidence only.

## Reviewer record

| Field | Entry |
| --- | --- |
| Reviewer and independence | Pending |
| Date, commit and environment | Pending |
| Browser, screen reader and versions | Pending |
| Site, page, viewport and language | Pending |
| Criterion scores and observations | Unscored |
| Overall score and rationale | Unscored |
| Keyboard and speech results | Pending |
| Defects and evidence | Pending |
| Decision | Pending |

No paid request is authorized by this packet. If current live evidence cannot be obtained without one, record the gap and request a bounded owner decision.

## Review worksheet

Copy this table for each site and record one row per criterion. Link the page and viewport evidence in each observation.

| Criterion | Score / 10 | Observation and evidence |
| --- | --- | --- |
| Prompt adherence | | |
| Industry relevance | | |
| Originality | | |
| Layout | | |
| Typography | | |
| Imagery | | |
| Brand consistency | | |
| Responsive design | | |
| Accessibility | | |
| Navigation and functionality | | |
| Content | | |
| Editing | | |
| SEO | | |

Record the overall score separately. Do not infer a passing score from an average when evidence or critical checks are missing.
