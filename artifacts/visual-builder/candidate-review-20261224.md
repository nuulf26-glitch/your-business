# Candidate review and local acceptance

Decision: NO-GO for 9.5/10. No paid calls were made for this review.

The correction gate now stores both candidates in the job checkpoints and retains
the original when any comparable criterion declines, scored evidence disappears,
merchant content changes, no improvement is established, or reassessment fails.
The product layout is shared; a change requires agreement for every product.
These checks do not replace human review.

## Existing evidence replay

The saved automated assessments were compared without calling a provider:

| Site | Decision | Regressions |
| --- | --- | --- |
| Fashion | Keep original | Originality 6.86 → 6.29, responsive 8.14 → 7.71, content 7.71 → 7.57, SEO 7.29 → 7.00; other criteria also fell |
| Jewelry | Keep original | Originality 6.67 → 6.33, responsive 8.17 → 8.00; SEO evidence lost |
| Restaurant | Keep original | Originality 6.50 → 6.25, responsive 8.50 → 8.25 |

Scores are batch averages from earlier automated reviews, not new independent
ratings. Criterion coverage varies. Published QA sites were not overwritten.
The technology second review remains unresolved; no redispatch or reservation
release was performed.

## Root causes and limits

The adapter can change spacing, hero variants, sibling order and the shared
product layout. It cannot create new composition or imagery. The reviewer often
recommended spacing changes even when originality, missing imagery and content
were the visible problems. Fashion has irrelevant imagery and blank product
tiles; jewelry repeats commission calls; restaurant has familiar page layouts.
A conservative gate prevents deterioration but does not establish premium quality.
The earlier restaurant HTTP 400 response body was not saved. A regex escaping
bug in page matching was corrected, but the exact cause of that historical
failure remains unverified. No paid edit was repeated.

## Local checks

Synthetic fashion product variant, cart and cash on delivery order submitted
successfully. Synthetic restaurant reservation submitted and confirmed. Keyboard
focus checks passed on desktop and mobile for fashion, jewelry and restaurant;
these are limited checks, not a complete screen reader review. Previous automated
axe results remain available in the local evidence directory. Human visual and
VoiceOver acceptance remain outstanding.

Backend regression suite: 479 passed, 3 skipped. Build passed. No production
changes, merges or paid calls. Existing local previews: http://127.0.0.1:4175/dashboard
and the store links recorded in final-live-acceptance-20261224.md.
