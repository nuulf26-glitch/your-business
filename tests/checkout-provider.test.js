import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("restricted launch excludes new sales and directs inquiries to support with online checkout disabled", async () => {
  const [main, paymentPage, appModule, routes] = await Promise.all([
    read("../src/main.jsx"),
    read("../src/pages/PlatformPayment.jsx"),
    read("../backend/src/module.ts"),
    read("../backend/src/routes.ts"),
  ]);

  assert.doesNotMatch(main, /paypal/i);
  assert.doesNotMatch(paymentPage, /paypal/i);
  assert.doesNotMatch(paymentPage, /\$246|Pay once/);
  assert.match(paymentPage, /New purchases are unavailable/);
  assert.match(paymentPage, /Contact CYB support/);
  assert.doesNotMatch(paymentPage, /stripe|checkout-sessions|confirm-checkout/i);
  assert.match(appModule, /StripeController/);
  assert.doesNotMatch(appModule, /PayPalController/);
  assert.doesNotMatch(routes, /payments\/paypal/i);
});

test("store checkout presents cash on delivery without unavailable payment providers", async () => {
  const [paymentPage, settingsPage, payments] = await Promise.all([
    read("../src/pages/Payment.jsx"),
    read("../src/pages/Settings.jsx"),
    read("../backend/src/merchant-payments.ts"),
  ]);
  assert.match(paymentPage, /Cash on delivery/);
  assert.match(paymentPage, /payment\/tap/);
  assert.match(settingsPage, /Payment providers/);
  assert.match(settingsPage, /0% commission/);
  assert.match(payments, /TAP_PLATFORM_TEST_APPROVED==='true'/);
  assert.match(payments, /sk_test_/);
  assert.match(payments, /encryptMerchantPaymentSecret/);
  assert.match(payments, /id:'paypal',name:'PayPal',enabled:false/);
  assert.match(payments, /id:'payd',name:'Payd',enabled:false/);
  assert.match(payments, /bank_transfer/);
  assert.match(payments, /external_payment_link/);
  assert.match(paymentPage, /payment\/manual/);
  assert.match(settingsPage, /manual-options/);
});

test("Stripe integration remains dormant and cannot be configured or started by the frontend", async () => {
  const [paymentPage, settingsPage, payments, routes] = await Promise.all([
    read("../src/pages/Payment.jsx"),
    read("../src/pages/Settings.jsx"),
    read("../backend/src/merchant-payments.ts"),
    read("../backend/src/routes.ts"),
  ]);
  assert.doesNotMatch(payments, /STRIPE_BYOG_TEST_APPROVED/);
  assert.match(payments, /Only UAE Stripe sandbox credentials are accepted/);
  assert.match(payments, /rk_test_/);
  assert.match(payments, /pk_test_/);
  assert.match(payments, /payment_method_types\[0\]/);
  assert.match(payments, /payment_intents/);
  assert.match(payments, /stripeByogWebhookValid/);
  assert.match(payments, /merchantPaymentLock/);
  assert.doesNotMatch(paymentPage, /js\.stripe\.com|payment\/stripe|confirmPayment\(|paymentElement\.mount/);
  assert.doesNotMatch(settingsPage, /providers\/stripe|StripeRestrictedTestKey|Connect restricted test account/);
  assert.match(routes, /cancelPayment\(secret/);
});

test("payment setup retains manual options and hides all Stripe actions", async () => {
  const settings = await read("../src/pages/Settings.jsx");
  assert.match(settings, /Save manual payment/);
  assert.match(settings, /transaction.provider === "tap" && transaction.status === "CAPTURED" && transaction.orderId/);
  for (const page of ["Dashboard", "TryWebsite"]) {
    assert.doesNotMatch(await read("../src/pages/" + page + ".jsx"), /stripe/i);
  }
});
