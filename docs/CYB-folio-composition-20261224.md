# Editorial composition acceptance

## Decision

NO-GO for 9.5/10 acceptance. The fresh technology and fashion sites completed the authenticated generation, editing and publication journey. Their automated screenshot reviews remain below target. Human visual and screen-reader acceptance is outstanding.

## Root causes and changes

- The compiler assigned similar catalog, service and plan structures to different page purposes. Opt-in folio treatments now give catalog previews, full catalogs, menus, services, stories and plans distinct presentations. The editor exposes the treatment per section. Existing sites keep their current rendering.
- Fixed desktop dimensions made mobile comparisons cramped. The comparison now has a labeled, keyboard-accessible horizontal scroll region. Catalog collections can be selected directly, and responsive treatments retain product imagery and links.
- Generated catalog records were repeated as narrative sections. The compiler removes only exact unlinked duplicates of supplied catalog records and preserves unique copy and links. This change was checked against a saved technology output and unit tests.
- A homepage plan preview could be mistaken for the destination of a conversational pricing edit. Page alias resolution now prefers the unique dedicated page. The interrupted live edit was recovered without another provider request.
- Screenshot corrections can select only validated treatments for the section type. Existing candidate rejection safeguards remain in force.

## Evidence

The local comparison viewer at http://127.0.0.1:4784/ serves full-page desktop and mobile screenshots. Saved-site pairs compare the original rendering with the deterministic composition replay. Fresh-site pairs compare the generated candidate with the automatically selected version. Both fresh jobs retained candidate 0, so their paired images do not establish a successful automatic correction. The technology replay includes the later mobile comparison and duplicate-copy fixes. It is not a new AI generation.

Fresh automated review results from the actual generated screenshots, before the final deterministic fixes:

| Criterion | Technology | Fashion |
| --- | ---: | ---: |
| Prompt adherence | 9.5 | 9.6 |
| Industry relevance | 8.5 | 9.27 |
| Originality | 7.0 | 7.2 |
| Layout | 7.0 | 8.2 |
| Typography | 7.5 | 8.53 |
| Imagery | 8.5 | 9.0 |
| Brand consistency | 8.5 | 9.07 |
| Responsive design | 6.0 | 8.8 |
| Accessibility | Unscored | Unscored |
| Navigation and functionality | 7.5 | Unscored |
| Content | 7.0 | 8.93 |
| Editing | Unscored | Unscored |
| SEO | Unscored | Unscored |

The partial scored-criterion averages are 7.70 and 8.73 respectively. These are automated assessments, with varying screenshot coverage, and are not complete 13-criterion or human acceptance scores. Technology still has familiar SaaS composition, repeated section titles and generic interface imagery. Fashion has limited variation between collection arrangements and illustrative imagery that cannot establish real product authenticity. The final deterministic fixes have not received a new multimodal score.

Local screenshot checks cover 76 after images with no reported axe violations, broken images or page overflow. Published navigation and metadata were checked on nine fresh pages. Authenticated editor, undo/redo, save/reopen, preview and republish checks passed on both fresh sites. Keyboard checks passed on the tested fresh pages. These checks do not replace manual screen-reader, visual or full accessibility acceptance.

Backend regression tests passed 500 with 3 skipped. Frontend tests passed 77. The local dashboard at http://127.0.0.1:4176/ runs with paid calls disabled. The original dashboard remains at http://127.0.0.1:4175/.

## Spending and limits

The isolated fresh comparison used 30 provider requests with estimated settled cost $0.282158. The cumulative conservative exposure was $15.779884 against the $27 cap, leaving $11.220116. Historical uncertain holds were retained. No paid image generation was used in this comparison. The local evidence and private ledgers remain outside Git.

The next acceptance step is independent human visual and accessibility review, including a screen reader and complete-page mobile inspection. Do not treat the 9.5 target as achieved until each site meets it on complete evidence.
