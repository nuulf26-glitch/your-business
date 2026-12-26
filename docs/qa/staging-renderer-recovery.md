# Staging renderer recovery

The existing loopback renderer is running inside the staging API container at `127.0.0.1:4781`. The staging-only Dockerfile builds the same frontend renderer, installs Chromium and launches the existing render service as an unprivileged user with its Chromium sandbox enabled. A random process-lifetime token is shared only with the API. The browser process receives no database, provider, mail or storage credentials. The startup wrapper rejects other services, database names and public origins. The production Dockerfile is unchanged.

## Deployment evidence

- Render service `getcyb-staging-api`, deploy `dep-dcng9iqvcj2c73dkkqs0`, commit `1d1ea14975dff66fae7cc6dff1221f8a1bf873ac` reached live status.
- A synthetic loopback request without authorization returned 403. The authenticated request returned 200 and JPEG frames at desktop, tablet and mobile sizes, respectively 24,713, 17,890 and 13,505 bytes.
- The deployed startup probe launched Chromium with sandboxing before starting the API. No AI provider or payment request was made. The synthetic render verifies transport and rendering, and does not establish independent visual acceptance or a live correction result.
- Two earlier staging attempts failed safely. The first omitted the Vite isolation entry and the second generated a Prisma client without the required OpenSSL runtime. The final image includes both corrections.

## Configuration and rollback

The staging API is pinned to the candidate branch with auto-deploy off, Docker context `.` and Dockerfile `backend/Dockerfile.staging`. The Render blueprint is sync-paused and points to a different branch. Reconcile its staging definitions before any future sync, which could overwrite these service settings. Do not sync the existing blueprint as part of this procedure.

For a staging-only rollback, restore the previous Docker context `./backend` and Dockerfile `./backend/Dockerfile`, then deploy the previously healthy `3a5a85a` revision explicitly. Keep the staging database and existing migration history intact. Verify health and record the rollback. No production deployment or merge is authorized.
