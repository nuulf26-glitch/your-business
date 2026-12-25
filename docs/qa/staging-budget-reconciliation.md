# AI budget reconciliation

The owner pause remains in force. No provider requests were made for this reconciliation.

The read-only local provider ledger contains $11.712924 settled estimates and 12 unresolved holds totaling $9.853026. Provider exposure is $21.565950. No provider reservation exceeds its bound. The latest run added $0.123234 in provider settlements after the recorded guard at reservation 610.

The prior [V1 acceptance report](website-creation-v1-acceptance.md) records $24.231914 conservative combined exposure, up $0.143957 from $24.087957. The difference from the provider ledger is $2.665964 in net job exposure after matched overlap. The incremental difference is $0.020723. These job and overlap amounts are derived from the prior combined report, not freshly verified against the isolated job database. The historical job hold and unmatched entries remain counted. No hold was released.

| Measure | USD |
| --- | ---: |
| Cap | 27.000000 |
| Conservative combined exposure | 24.231914 |
| Remaining under cap | 2.768086 |

These are estimates, not an invoice or provider credit balance. Obtain request-correlated usage or billing evidence before releasing historical holds. The older $0.128464 technology job hold remains separate because its request could not be hash-matched. Do not reset the ledger or remove the pause. The remaining amount is not authorization to spend.

Run `node scripts/local-qa/reconcile-budget-readonly.cjs` from the repository root in the existing local QA workspace to inspect the provider ledger without network access. Full job reconciliation requires the isolated QA database and the existing `audit-spend.cjs` correlation procedure. Do not connect it to staging or production.
