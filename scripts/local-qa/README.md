# Local authenticated QA dashboard

Run `node scripts/local-qa/start.cjs` after building the backend with `cd backend && npm run build`. The stack uses loopback ports 4174, 3002 and 55440. It creates an isolated PostgreSQL database, a verified synthetic owner and a private local inbox. It uses a mock AI provider and has no production credentials or payment integration.

Run `node scripts/local-qa/open-browser.cjs` to open the seeded account in a dedicated Chrome profile. Credentials are stored in the ignored, permission-restricted `.local-qa/credentials.json`. Keep the launcher running while using the dashboard.

For a new local signup, request verification in the app and run `node scripts/local-qa/open-inbox.cjs <local-email>` to open its latest link. Messages and credentials stay in the private local directory. Never copy tokens into a conversation.

The filesystem inbox is available only in test mode with the explicit local QA flag, loopback app URL and the isolated `cyb_e2e` database. Staging and production continue to use their configured SMTP delivery.
