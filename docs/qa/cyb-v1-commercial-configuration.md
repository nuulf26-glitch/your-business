# Production commercial configuration

The production release uses the existing CYB Stripe account. Staging verified the account in test mode and completed both card checkout journeys. Use the same account's live environment for production configuration. The live key and signing secret must be supplied through secure custody and verified against that account and destination before activation. The verified staging credentials remain test-only.

| Setting | Prepared production value |
| --- | --- |
| `CYB_PLATFORM_BILLING_MODE` | `live` |
| `CYB_PLATFORM_BILLING_ENABLED` | `false` during preparation |
| `CYB_PLATFORM_STRIPE_SECRET_KEY` | Existing CYB platform live secret from the approved vault |
| `CYB_PLATFORM_STRIPE_WEBHOOK_SECRET` | Signing secret for the exact production platform endpoint |
| Stripe event destination | `https://getcyb.fit/api/v1/platform-billing/webhook` |
| Events | `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `customer.subscription.updated`, `customer.subscription.deleted` |

Inspect the existing live destinations before creating or changing one. Preserve merchant webhooks. Confirm the production reverse proxy passes Stripe signatures and request bytes through to the commercial API. The Stripe signing secret belongs to its destination. Keep secrets in the approved vault and Render secret settings.

The server sets USD 20.00 for monthly subscription Checkout and USD 246.00 for one-time lifetime Checkout. The signed settlement verifies provider amount, currency, ownership, checkout mode and paid state before assigning entitlements. The staging lifecycle already verified both amounts, duplicate handling, failure, cancellation and entitlement behavior. Customers select a plan and give explicit consent before Checkout. Monthly consent covers subsequent automatic renewals until cancellation. Lifetime authorizes one payment. The free promotion creates no subscription, payment method or charge. Customers who later choose a paid plan must start checkout and consent themselves.

The promotion uses the actual commercial launch time in Asia/Dubai. Build the API and run `node backend/scripts/preview-launch-window.mjs YYYY-MM-DDTHH:mm:ss+04:00` from the repository root. The preview computes the exclusive end one Dubai calendar month later. Save the approved timestamps as `CYB_LAUNCH_START` and `CYB_LAUNCH_END` only when the date is confirmed. Use `CYB_ACCESS_MODE=PAID_ONLY` for the inactive state. Setting it to `LAUNCH` is a separate activation step.

The owner must confirm the actual launch timestamp and securely supply any required production Stripe settings that cannot be accessed from the existing vault. Live payment activation and promotion activation require explicit approval.
