import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
});
try {
  for (const [width, height, plan] of [
    [1440, 1000, "Free launch"],
    [820, 1180, "Monthly"],
    [390, 844, "None"],
  ]) {
    const page = await browser.newPage({ viewport: { width, height } });
    let cancelled = false;
    await page.route("**/api/v1/**", (route) => {
      const path = new URL(route.request().url()).pathname;
      if (path.endsWith("/cancel")) cancelled = true;
      const now = Date.now();
      return route.fulfill({
        json: path.includes("/subscription")
          ? {
              plan,
              expired: plan === "None",
              cancelled,
              serverTime: new Date(now),
              endsAt:
                plan === "None"
                  ? null
                  : new Date(now + 11 * 86400000 + 43210000),
              history:
                plan === "Monthly"
                  ? [
                      {
                        id: "mock",
                        amountCents: 2000,
                        currency: "USD",
                        status: "COMPLETED",
                        createdAt: new Date(now - 19 * 86400000),
                      },
                    ]
                  : [],
            }
          : { id: "qa", emailVerified: true },
      });
    });
    await page.goto("http://127.0.0.1:5173/platform-payment");
    await page.getByText("Payment history").waitFor({ timeout: 10000 });
    await page.evaluate(() => document.fonts.ready);
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page.screenshot({
      path: "docs/subscriptions/" + width + ".png",
      fullPage: true,
    });
    if (plan === "Monthly") {
      await page.getByText("Cancel renewal", { exact: true }).click();
      await page.getByText("Keep Monthly").click();
      await page.getByText("Cancel renewal", { exact: true }).click();
      await page.screenshot({
        path: "docs/subscriptions/cancel.png",
        fullPage: true,
      });
      await page.getByText("Confirm cancellation").click();
      await page.getByText("Renewal cancelled").waitFor();
    } else {
      await page.getByText("Choose Lifetime").click();
      await page.getByText(/Lifetime selected for review/).waitFor();
    }
    console.log(width, "passed");
    await page.close();
  }
} finally {
  await browser.close();
}
