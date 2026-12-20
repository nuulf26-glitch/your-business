# Hosted staging evidence

The protected [Render staging service](https://cyb-commercial-qa-pr124-u2j5.onrender.com) runs a separate free-plan web service and private PostgreSQL database. The approved plan created new resources in My Workspace. Existing staging and production resources were preserved.

The real application HTTP routes passed the automated lifecycle on Render with synthetic provider responses. Checks covered monthly and lifetime entitlements, signed webhook replay, generation, conversational editing, draft save and reopen, publish and republish, server-priced checkout, idempotency, manual payment confirmation, merchant isolation, booking availability and cancellation.

A protected browser session also passed login, generation, conversational editing, draft save, reload and publication on commit f0ee01e. The model and payment provider were mocked. Browser screenshots show the published synthetic site at [desktop](desktop.jpg), [tablet](tablet.jpg) and [mobile](mobile.jpg) widths. Hero images were decoded before capture.

The hosted jewelry site remains below acceptance. Its simple illustrative hero and sparse sections need further design work and real merchant content. Automated smoke testing does not establish live provider reconciliation, full accessibility conformance or production readiness.
