# Independent visual and screen-reader acceptance

**Decision pending.** The 9.5/10 threshold applies to each complete site. No independent reviewer has scored the current candidate. Automated checks and model scores cannot grant acceptance.

## Current evidence

The authorized live run generated a synthetic Arabic restaurant site with four pages. A correction changed the rendering but was rejected because brand consistency and content regressed. The original was retained. A scoped conversational edit succeeded and the synthetic merchant catalog remained unchanged. The model reported crowded menu labels and excess whitespace. Menu heading order and dietary label spacing were corrected in the candidate renderer. The original live correction is still unaccepted.

The [review evidence](staging-arabic-review/) contains the synthetic model, 12 screenshots and automated results for four pages at 1280×800, 768×1024 and 390×844. After the targeted correction, axe reported zero violations, no horizontal overflow and no broken images. The `label-content-name-mismatch` check remains incomplete in some views. Inspect it manually. These are local candidate renders of saved material, not independent acceptance or proof of deployment. Verify file integrity with `cd docs/qa/staging-arabic-review && shasum -a 256 -c SHA256SUMS`.

For interactive review, install the repository dependencies, run `npm run build`, then `node scripts/local-qa/serve-authorized-review.cjs` from the repository root. Open [the local review](http://127.0.0.1:4796/review). The server is loopback-only and uses the saved synthetic site without an API or paid calls. Navigate all four pages using the menu. Resize the browser to each target size. Stop the server with Control–C. Set `CYB_REVIEW_PORT` if the port is occupied. The preview does not provide the full authenticated editor.

Earlier accepted staging journeys and historical screenshots are recorded in [the staging report](cyb-v1-staging-acceptance.md) and [the earlier packet](staging-acceptance-evidence/). Their revisions differ from this candidate. Review current evidence and mark unavailable coverage unscored.

## Independent visual review

1. Record reviewer identity, independence from the implementation, date, candidate commit, browser version and evidence source. Review the entire site at all three sizes, including each navigation destination and the menu’s bilingual labels, prices, allergens and dietary badges.
2. Score each criterion below from 0 to 10 with a concrete page and viewport observation. Check typography, spacing, contrast, image relevance, RTL flow, mobile wrapping and the contact form. Record original and corrected evidence for any defects.
3. Record the overall score and rationale separately. Require at least 9.5/10 for each complete site and no material unresolved defects. Mark missing evidence unscored. Confirm merchant names, prices, currency, stock and approved content against the synthetic fixture. Review earlier English evidence separately and mark any uncovered current site unscored.

## Independent screen-reader and keyboard review

1. On macOS use Safari and VoiceOver. Command–F5 toggles VoiceOver. Control–Option–Right Arrow reads forward, Control–Option–U opens the rotor, and Control–Option–Space activates an item. Record OS, browser and screen-reader versions. Test Firefox with NVDA on Windows where available.
2. In the local preview, navigate headings and landmarks, open the mobile menu, follow category links and read the menu and contact form. Check the Arabic reading order, mixed-direction prices, focus visibility and announced control names. Inspect the incomplete label/name findings manually. Test text zoom at 200% and reflow at 400%.
3. In the authorized staging synthetic account, use the existing guided flow, skip optional fields, edit a product and image, review confirmation, save and reopen the draft. Check the direct-prompt entry without dispatching a paid request. Check dialog focus, Escape and focus return, validation, upload and save announcements. Publish only with the existing authorized test entitlement. Verify published navigation and merchant values. Do not enable payments or generate paid AI for this review.
4. Record pass, fail or blocked for every step, exact speech or behavior, reproduction steps and evidence. Independent listening and visual scoring require a human reviewer. Automated scans cannot replace them.

## Reviewer worksheet

| Field | Entry |
| --- | --- |
| Reviewer and independence | Pending |
| Date, commit, environment and versions | Pending |
| Site, page, viewport and language | Pending |
| Overall score and rationale | Unscored |
| Keyboard and speech results | Pending |
| Defects, evidence and decision | Pending |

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
