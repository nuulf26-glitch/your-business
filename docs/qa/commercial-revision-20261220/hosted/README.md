# Hosted staging evidence

The protected [Render staging service](https://cyb-commercial-qa-pr124-u2j5.onrender.com) runs a separate free-plan web service and private PostgreSQL database. The approved plan created new resources in My Workspace. Existing staging and production resources were preserved.

The real application HTTP routes passed the automated lifecycle on Render with synthetic provider responses. Checks covered monthly and lifetime entitlements, signed webhook replay, generation, conversational editing, draft save and reopen, publish and republish, server-priced checkout, idempotency, manual payment confirmation, merchant isolation, booking availability and cancellation.

A protected browser session also passed login, generation, conversational editing, draft save, reload and publication on commit e98bddb. The model and payment provider were mocked. Browser screenshots show the published synthetic site at [desktop](desktop.jpg), [tablet](tablet.jpg) and [mobile](mobile.jpg) widths. Hero images were decoded before capture.

The hosted jewelry site remains below acceptance. Its simple illustrative hero and sparse sections need further design work and real merchant content. Automated smoke testing does not establish live provider reconciliation, full accessibility conformance or production readiness.

## Hosted jewelry review

The hosted synthetic jewelry site scores 7.54/10, below the required 9.5. The criteria follow the same order as the [main review](../README.md), with scores of 8, 9, 7, 8, 8, 7, 8, 8, 7, 7, 6, 8 and 7. These are provisional reviewer judgments. The ring illustration and sparse collection and booking sections still limit the experience. Actual merchant inventory, imagery and availability were not supplied.

The browser checked image decoding and horizontal overflow at each captured width. The hosted lifecycle passed with mock providers. The live payment provider and paid model were never called.
