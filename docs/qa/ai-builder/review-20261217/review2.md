# AI Builder visual review · 12 of 26 sites

**Hold approval.** The 9.5/10 target is unsupported. At least two sites explicitly promise online booking while displaying its unavailability. Across these twelve sites, six booking pages lack active booking, two shops have empty collections, three service pages display empty project portfolios, and both menus omit items. These observations describe the test merchants. Missing data alone cannot establish a platform outage.

Reviewed six contact sheets and their ZIPs in [live-20261216](https://github.com/nuulf26-glitch/your-business/tree/1753c559f4c5acf15b1d1666d59c9493e7d6a821/docs/qa/ai-builder/live-20261216). The review covered 55 published browser captures and 165 local responsive snapshots via thumbnails, enlarged crops and selected original captures. The mobile layouts stacked and the tablet layouts retained columns without obvious collisions at review scale. Small text, menu interaction, keyboard operation, transactions and form delivery require separate browser checks. This evidence predates any new fixes.

| ID and business | Evidence and required correction |
|---|---|
| 07 Italian restaurant | The warm food illustration fits. The menu has only introductory text. Booking promises “a simple online booking form” beside an unavailable notice. Direct guests to reservation inquiries when unavailable. |
| 08 Seasonal bakery | The cream background suits the brand. The plate icon repeats on Home and About. The menu describes bakery creations without showing any. Use supplied bakery imagery and link to current selections or an inquiry. |
| 11 Residential real estate | The house outline repeats across pages. Viewing has a contact fallback but the one-line Services page offers little guidance. Make viewing requests the primary action. |
| 12 Commercial leasing | A residential house icon misrepresents the specialty. The Work page says “Our Services” and shows an empty project notice. Use commercial imagery and route visitors to leasing advice. |
| 15 Cloud consulting | The grid and italic headline distinguish the hero. About shifts to synthetic quality testing and Services ends at an empty portfolio. Keep the cloud service proposition consistent. |
| 16 Software QA | Moving the same laptop graphic left provides little differentiation from 15. The long heading wraps across several lines. Shorten it and replace the empty work prompt with a QA consultation action. |
| 17 Stationery | A generic bag conveys little about stationery. Shop offers no products, and a small square follows CART in the published capture. Verify the icon in a clean browser and offer a stock inquiry while empty. |
| 18 Home accessories | The vase illustration is specific and useful. About contains “synthetic quality tests” and Shop has no merchandise. Remove test language from customer copy and route empty inventory to inquiries. |
| 19 Desert excursions | The green mountain artwork suggests a different landscape. Services lacks excursion details. Booking promises “easy online booking” while unavailable. Use the existing contact path until inventory is configured. |
| 20 City walks | Three named tours and a two-question FAQ give this site the clearest structure. The mountain icon misses the city setting. Confirm the FAQ and booking action both lead to a usable inquiry when scheduling is unavailable. |
| 23 Guided meditation | The stone illustration fits, but Services is just one sentence and the booking page lacks a scheduler. Lead with the guided session format and a request action. |
| 24 Breathwork | Nearly identical arch, stones, lavender band, page order and “Transform Your” opening to 23. Distinguish breathwork through composition, imagery and class-specific copy. Make the unavailable booking state explicit before navigation. |

## Acceptance checks after fixes

1. Compare empty and populated merchants. Show only supplied menu, product and service details. Verify each advertised action reaches a working destination and no unsupported booking promise survives.
2. Compare paired sites side by side at mobile and desktop widths. Check that imagery and section order reflect the business. Verify cart rendering, collapsed navigation, contact submission and FAQ behavior with browser interactions.
3. Reassess the revised output using retained model data where available. Do not infer an updated score from historic images or fixtures.
