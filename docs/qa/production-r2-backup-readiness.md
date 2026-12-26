# Production backup readiness

The approved host is the existing Mac. The destination is the existing private `cyb-prod-backups` bucket. The bucket lists encrypted database and media pairs from December 19 and 20. Both local December 20 ciphertext checksums match the recorded hashes of the R2 downloads. The prior isolated recovery from those downloads verified 19 database table row sets, 55 valid indexes, 13 validated foreign keys, pg_amcheck and three media objects against database references and SHA-256. See the workspace CYB-release.md entry for December 20. The pair predates the final two production migrations.

## Daily execution proposal

Run a per-user LaunchAgent at 06:00 Mac local time, on login and at a 30-minute interval while the session is active. Each invocation checks the last verified R2 manifest and exits if the daily pair is current. Hold an exclusive lock for capture, upload and readback. If the Mac wakes, reconnects or restarts after a missed run, take one current capture at the next available check and record the missed window. Never create historical timestamps for snapshots that could not run. A Mac that is powered off or unable to log in after reboot cannot run the job. Support a manual catch-up from the approved host and record when the latest verified copy exceeds 24 hours.

Use the pinned private database connection and read-only media access. Reconcile the database references and media object checksums before sealing. Store the encryption key in the Mac's protected credential store and escrow a separately controlled recovery copy. Use a dedicated R2 credential scoped to this bucket. Upload encrypted database and media objects under a unique run path, download both and compare ciphertext hashes, and write a completion manifest only after both checks succeed. Validate restoration in a fresh isolated database and private media directory. Check database integrity, object sizes, hashes and ownership references.

Use seven-day expiry on the approved backup paths. Confirm the actual lifecycle configuration and that it covers both files in each pair. A seven-day outage can leave the bucket without a usable daily copy. Record this limit and define the operator response before activation. Preserve existing objects and policies during preparation.

## Costs and remaining inputs

At the observed historical size of roughly 1.0 MB per pair, seven retained pairs would occupy roughly 0.007 GB. One pair plus manifest per day accounts for about 93 object writes in a 31-day month, excluding retries. Expected incremental R2 cost is $0 if account usage stays within the Standard free allowance. Above it, storage is $0.015 per GB-month. Render public outbound overage is $0.15 per GB above the included allowance. Confirm current account-level headroom and measured transfer volume before enabling the schedule.

The dashboard session supports manual bucket access. The Mac has no configured AWS CLI profile for R2. The historical production key uses a separate passphrase-protected envelope, and unattended key access and independent custody have not been established. A fresh post-migration production capture, independently downloaded restore and unattended execution test are still pending. Keep scheduling disabled. The owner needs to make the existing bucket-scoped credential and production recovery key available through secure local custody and name the independent custodian. Do not put key material in chat, the bucket or the repository.

## December 26 verification update

The existing production recovery key and R2 credential passed a no-input Mac preflight. A one-shot capture uploaded two encrypted files and a completion manifest to the private bucket. The three objects totaled 1,194,573 bytes. Both archives were fetched from R2 and authenticated before restore. The isolated PostgreSQL restore passed pg_amcheck, with 11 completed migrations, zero invalid or unready indexes and zero unvalidated constraints. All three media files were restored and matched database object keys, byte counts and SHA-256 checksums. The database target and temporary scratch files were removed. The pair reconciles the database and media by content after capture.

Cloudflare showed the enabled seven-day expiry rule with no prefix restriction and current-period billable usage of $0.00. At the verified run size, seven retained pairs and manifests would use about 8.4 MB. Render egress headroom remains a separate confirmation before activation.

The Mac has a disabled LaunchAgent template and a wrapper with a freshness check and overlap lock in its private operations directory. The no-input preflight passed. No launchd job was installed. The test did not run across a Mac reboot or locked Keychain session. Independent custody still needs a named custodian and a retrieval test.

## Mac execution and bandwidth follow-up

Render Billing showed 690 MB used of 5 GB included for the current workspace period, leaving approximately 4.31 GB. At the tested backup size, the route is expected to stay within the current allowance if other workspace traffic stays comparable. The billing totals can change during the month.

The owner confirmed custody of the recovery envelope, which currently resides on the Mac. Independent offline storage and its verification are deferred at the owner’s direction. The local offline verification helper compares the unlocked offline key with the active Keychain key without displaying either. Custodian confirmation of that comparison remains pending.

macOS blocked launchd from executing scripts inside Documents. The runner was staged in the owner's private Application Support directory and the temporary launchd credential and R2 preflight passed there. The disabled scheduling template points to that directory. The job depends on an available logged-in Mac session. Following a missed window, it takes one current backup once service is available.

The temporary launchd job subsequently completed the full encrypted backup, R2 download and isolated database and media restore at 03:52 UTC. The verification manifest is under `daily/2026-12-26T03-51-56-083Z-b56cbf59/`. The run again verified 11 migrations and three media files. The one-shot job was unloaded after the run. The recurring schedule remains disabled.
