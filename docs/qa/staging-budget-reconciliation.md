# AI budget reconciliation

The authorized synthetic Arabic restaurant generation, correction attempt and one successful scoped edit are complete. One earlier edit was rejected by the validator. A pre-dispatch failure did not reach the provider. The local paid service was stopped and its run authorization expired. The historical pause remains in place.

| Measure | USD |
| --- | ---: |
| Cumulative cap | 27.000000 |
| Provider settled estimate | 11.775296 |
| Provider unresolved holds, 12 | 9.853026 |
| Job settled estimate | 8.101130 |
| Job unresolved holds | 0.438587 |
| Matched overlap deducted | 5.864448 |
| Conservative combined exposure | 24.303591 |
| Remaining under cap | 2.696409 |
| Increase from 24.231914 | 0.071677 |

The calculation adds provider and job exposure and subtracts only matched overlap. These are local estimates, not an invoice. No historical hold was released. The unmatched $0.128464 technology job hold remains counted. Obtain request-correlated provider billing evidence before any reconciliation that releases a hold.

The remaining amount is not a new authorization. Do not remove the pause or restart the expired run. The read-only full audit is `NODE_ENV=test DATABASE_URL=postgresql://cyb_e2e@127.0.0.1:55440/cyb_live_qa node scripts/local-qa/audit-spend.cjs` on the existing isolated QA host only. Do not substitute staging or production.
