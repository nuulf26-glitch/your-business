# AI request reconciliation — 24 December 2026

## Decision

NO-GO for AI design acceptance. No new paid requests were made during this recovery. The five pending provider requests were explicitly rejected with HTTP 429 and credit_balance_exhausted. No completed response or temporary response was present for those identities. The four fresh websites therefore do not exist as new outputs. The older technology job has saved initial and proposed models, but its second review did not complete.

## Evidence and settlement

The authenticated staging checkpoint metadata was read over the existing SSH bridge. Each rejected request had a distinct provider request ID and a pending marker plus a .json.failure.json record. The old lookup looked for .failure.json, which concealed the rejection. The bridge now reports the actual failure metadata and distinguishes it from an unknown pending request. No error body or credential is returned.

Provider reservations 169–172 were matched to the four jobs by reconstructing and hashing the exact generation request. Their job reservations of $2 each and provider reservations totaling $0.195734 were settled at zero based on explicit quota rejections. The jobs remain in needs-review and were not requeued. Provider reservation 168 was matched to its remote rejection and settled at zero. The separate $0.128464 technology job hold remains because the original review payload could not be hash-matched to that job. Timestamp proximity alone was insufficient for releasing it. Evidence is retained in the local SQLite evidence table and the four job checkpoints.

The increase was caused by conservative pre-dispatch reservations and a generic network-failure path. Four jobs each reserved $2, while the provider ledger reserved the same requests separately. Adding both ledgers without matching receipts counted the same work twice. The older error lookup also missed explicit quota failures.

## Reconciled ledger

Amounts are estimates in USD, not a provider invoice or a statement of account credit.

| Item | Amount |
| --- | ---: |
| Provider ledger settled estimate | $3.825413 |
| Provider ledger unresolved holds, 12 entries | $9.853026 |
| Job ledger settled estimate | $0.450382 |
| Job ledger unresolved hold, 1 entry | $0.128464 |
| Matched duplicate settled entries | −$0.450382 |
| Conservative cumulative exposure | $13.806903 |
| Remaining under the $27 cap | $13.193097 |

Of the 46 matched settled job entries, 42 uniquely matched model and input/output token usage. Four uniquely matched the amount and generated home heading in a saved provider response. The 12 historical provider holds remain unresolved. No invoice or organization-level billing export was available. The retained technology job hold may overlap reservation 168, but is counted separately until verified. Run scripts/local-qa/audit-spend.cjs against the isolated QA database to reproduce the calculation.

The provider currently rejects requests for exhausted credit. The local live-provider process has a persistent quota block and was restarted without migrations or reseeding. Do not remove that block or redispatch a request until provider credit and outstanding request states have been verified.

## Visual evidence

The local review packet at .local-qa/reconciliation/review.html contains paired screenshots and a blank 13-criterion human review form. It exports the review to JSON locally. It includes historical fashion, jewelry and restaurant screenshots, and 44 newly rendered screenshots of the saved technology candidates across 11 pages at desktop and mobile widths. These are checkpoint renders, not new AI generations or published-page SEO evidence.

The saved technology candidate has severely low-contrast hero text on a dark background. Its abstract sphere does not demonstrate the requested software workflow. The proposed hero moves the image but retains the contrast problem. The use-case and integration pages remain sparse and repetitive. The renderer found no image decoding failures or horizontal overflow in the 44 captures. Those checks do not establish accessibility or visual acceptance.

The historical fashion screenshots show empty product image areas and repetitive product cards. The jewelry screenshots rely on a wide hero and sparse collection copy. The restaurant screenshots place the menu in a narrow column with substantial unused space. These observations are based on the saved screenshots, not the four rejected fresh requests.

Historical browser audits cover 26 fashion, 16 jewelry and 16 restaurant page/viewport combinations. They recorded no critical or serious axe violations, broken images or horizontal overflow in those saved audits. A human VoiceOver review, editing checks and published SEO checks remain necessary. No site is accepted at 9.5/10. The packet leaves all human scores blank.

## Verification

- Two non-billable Node tests cover explicit quota rejection, unknown pending state and saved usage recovery.
- The isolated dashboard at http://127.0.0.1:4175/dashboard returned HTTP 200. The authenticated endpoint returned 401 without a session.
- The recovered technology screenshots and manifest are in .local-qa/live-provider/evidence/technology/recovered/.
- A human reviewer should use VoiceOver with Safari, inspect headings and landmarks, navigate menus by keyboard, test focus and form errors, and complete the applicable shopping or booking journey. Record observations and browser/assistive technology versions in the review packet.

## Remaining blockers

Provider credit must be restored or the provider account investigated by its owner. The historical holds require provider usage or billing evidence before release. The pending technology job requires a defensible request-to-stage match before its separate hold can be settled. Fresh site quality and the final technology review remain unverified. Human visual and accessibility acceptance remains outstanding. No production or release changes were made.
