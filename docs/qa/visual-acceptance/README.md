# AI acceptance decision — NO-GO

The latest corrected models are available through the local preview server.
Run `node scripts/visual-builder/serve.cjs` from the repository root.

| Website | Preview | Desktop | Mobile |
| --- | --- | --- | --- |
| Jewelry | [Open](http://127.0.0.1:4192/scripts/visual-builder/preview.html?site=live-jewelry&version=curated) | [Screenshot](live-jewelry-final-check-viewport.jpg) | [Screenshot](jewelry-mobile.jpg) |
| Fashion | [Open](http://127.0.0.1:4192/scripts/visual-builder/preview.html?site=live-fashion&version=curated) | [Screenshot](live-fashion-final-check-viewport.jpg) | [Screenshot](fashion-mobile.jpg) |
| Restaurant | [Open](http://127.0.0.1:4192/scripts/visual-builder/preview.html?site=live-restaurant&version=cycle3-corrected) | [Screenshot](live-restaurant-final-check-viewport.jpg) | [Screenshot](restaurant-mobile.jpg) |
| Technology | [Open](http://127.0.0.1:4192/scripts/visual-builder/preview.html?site=live-technology&version=cycle3-corrected) | [Screenshot](live-technology-final-check-viewport.jpg) | [Screenshot](technology-mobile.jpg) |

## Evidence-based review

This is an assistant review of the latest screenshots and browser checks, not
independent human acceptance. The observations below are qualitative.
The previous model scores predate these corrections and are not current scores.

| Criterion | Jewelry | Fashion | Restaurant | Technology |
| --- | --- | --- | --- | --- |
| Prompt adherence | Silver forms and inquiry visible | Sleeve and closure assessment visible | Changing breakfast and inquiry visible | Request, review and share visible |
| Industry relevance | Focused material photograph | Hands inspecting a garment | Warm plant-based breakfast concept | Reporting workflow concept |
| Originality | Gallery concept, conventional split hero | Tactile image, conventional split hero | Warm palette, familiar split composition | Specific workflow, familiar SaaS layout |
| Layout | Studies image and inquiry route; generous gaps | Three assessment steps; large hero | RTL image and text order; spacious sections | Three-step row now separate from heading |
| Typography | Restrained serif with large headline | Large serif headline wraps over three lines | Arabic headline and readable body | Clear sans hierarchy |
| Imagery | Relevant single image, limited variety | Relevant tactile image | Concept image, not an actual menu | Custom conceptual panels, not product screenshots |
| Brand consistency | Muted palette and material story | Neutral editorial palette | Warm brown and cream | Indigo interface palette |
| Responsive | Three sizes rendered | Three sizes rendered | Three sizes rendered in RTL | Three sizes rendered |
| Accessibility | Axe clear; human listening pending | Axe clear; human listening pending | Axe clear; Arabic listening pending | Axe clear; human listening pending |
| Navigation and functionality | Inquiry action opens form | Contact route opens form | Menu action opens inquiry route | Workflow action opens target page |
| Content quality | Material study and commission guidance | Assessment and discussion explained | Menu availability requires merchant facts | Workflow described without performance claims |
| Editing | Isolated mock editor journey passed; live journey incomplete | Same limitation | Same limitation | Same limitation |
| SEO | Published metadata review pending | Published metadata review pending | Published Arabic metadata review pending | Published metadata review pending |

No independent reviewer has certified 9.5/10 for any site. Browser checks
cover 12 pages at three sizes with no observed overflow, broken images or axe
violations. They cannot certify full accessibility or design quality.

## End-to-end test

The authenticated disposable PostgreSQL/browser test passed generation,
conversational editing, manual layout and name editing, undo/redo, save,
reopen, preview, publish and republish using a mock AI provider.

The separate live-provider attempt did not return a draft before the test
failed. Therefore the complete live journey is unverified. The test timeout
has been extended and automatic test retries disabled. No production or hosted
merchant was published.

## Spending

The local ledger records $1.168320 in estimated completed usage and $1.089660
in unresolved reservations, for $2.257980 conservative exposure against the
$27 cap. The five unresolved holds include the latest live acceptance attempt.
Staging checkpoint metadata was inspected, but could not be matched reliably
to the unresolved requests. No holds were released. Provider billing or
request-correlated usage is still needed for reconciliation.

## Fastest safe path

Recover or conclusively reconcile the failed live draft using its request
identity and provider usage before retrying. Then run the single live
generation/edit journey with the extended timeout. Obtain independent review
of these screenshots and published SEO and complete Arabic and English
screen-reader listening. Add merchant-approved menu and product assets where
available. Keep the 9.5 threshold and production approval gate unchanged.
