# Visual correction workflow

The durable job endpoint can run one correction followed by a fresh render and review. The local renderer uses the shared editable WebsiteRenderer. The demo uses a mock reviewer and makes no provider calls.

Build the frontend and backend, then start the local renderer with a randomly generated CYB_VISUAL_RENDERER_TOKEN and CYB_CHROMIUM_PATH pointing to a sandbox-capable Chromium executable. The renderer requires the Playwright package installed with the root development dependencies. The demo is scripts/visual-builder/demo-correction.cjs.

Live review is disabled by default. A staging operator must configure CYB_VISUAL_CORRECTION_ENABLED=true, CYB_VISUAL_RENDERER_URL=http://127.0.0.1:4781/render, the same renderer token, CYB_VISUAL_PRIOR_EXPOSURE_MICROS, CYB_VISUAL_BUDGET_MICROS (at most 27000000), and CYB_VISUAL_OWNER_BUDGET_MICROS. The prior exposure must include unresolved holds and be reconciled with the existing cumulative ledger. Do not enable until all generation paths share the same budget authority and the renderer is deployed and security reviewed.

The job ledger reserves before each stage and retains uncertain costs. A verified provider usage response can settle a reservation. Running jobs are never automatically redispatched. The current local renderer blocks external requests and cannot yet resolve private merchant uploads. It captures page compositions, including catalog sections, but does not capture every standalone product detail route. These limitations prevent full commercial acceptance. Human review, authentic merchant imagery and full accessibility validation remain necessary.
