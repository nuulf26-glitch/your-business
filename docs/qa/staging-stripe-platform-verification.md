# Staging Stripe platform verification

The owner authorized isolated test-mode verification on 2026-12-26. The existing CYB test key and dedicated platform webhook were used. No live key, production deployment, merge or real payment was used.

## Results

| Check | Result |
| --- | --- |
| Failed monthly payment | Stripe’s declining test card displayed a decline. A test failure event was found. Checkout remained unpaid and the staging subscription stayed inactive with no binding. |
| Monthly purchase | Stripe test checkout completed. The staging payment record was completed for USD 20.00 and the monthly subscription became active with a period end. |
| Signed delivery | The actual Stripe checkout event was recorded by the staging webhook. |
| Duplicate delivery | Replayed the recorded event with a fresh valid signature. The endpoint returned 201 and the event remained a single database record. |
| Cancellation | The application scheduled cancellation and preserved access through the period. The synthetic Stripe subscription was then canceled immediately to exercise the deletion webhook. The staging subscription became inactive. |
| Lifetime purchase | Stripe test checkout completed for USD 246.00. The staging subscription became active lifetime with no period end. The entitlement API returned Lifetime. |
| Lifetime duplicate | The signed replay returned 201 and the event remained a single database record. |
| Charge modes | The synthetic customer’s Stripe charge records were all test-mode. The read-only check found zero live-mode charges in that customer’s test data. No live credentials were used. |

## Restored state

The staging API used an exact synthetic-account allowlist with a one-hour expiry for the test. The guard is in commit `e7c53bb` and the staging service rejects public test billing without a valid scope. After verification, the platform webhook was disabled, staging billing was set to false and redeployed, and the temporary allowlist values were cleared. The final deployed staging status returned billing disabled. Stripe confirmed the platform webhook disabled and the merchant webhook enabled. The synthetic account’s sessions and sign-in credentials were revoked while retaining audit records.

The test deployment was `dep-dcnifkuk1f9s7392t8r0`. The final disabled deployment was `dep-dcnim2ivcj2c73drmtc0`. No production service or merchant payment configuration was changed.
