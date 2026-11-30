import { expect, test } from "@playwright/test";

const user = { id: "synthetic-booking-owner", email: "booking-owner@example.test", emailVerified: true, role: "owner", paid: true };
const nextBusinessDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dubai", year: "numeric", month: "2-digit", day: "2-digit" }).format(Date.now() + 48 * 60 * 60_000);
const booking = { id: "booking-qa-1", name: "Synthetic confirmed booking", email: "booking@example.test", phone: "+971500000001", kind: "appointment", serviceId: "service-1", serviceName: "QA service", staffId: "staff-1", start: `${nextBusinessDate}T06:00:00.000Z`, end: `${nextBusinessDate}T06:30:00.000Z`, status: "confirmed" };
const catalog = {
  businessCategory: "salon", timeZone: "Asia/Dubai", reservationDuration: 90, closures: [],
  hours: { 2: { open: "09:00", close: "18:00", closed: false } },
  services: [{ id: "service-1", name: "QA service", duration: 30, price: 0, active: true }],
  staff: [{ id: "staff-1", name: "QA staff", active: true, serviceIds: ["service-1"], hours: { 2: { open: "09:00", close: "18:00", closed: false } } }],
};

test("reschedule time input enables confirmation and submits Dubai-local time", async ({ page }) => {
  const calls = [];
  await page.addInitScript((account) => {
    sessionStorage.setItem("getcyb_session_user", JSON.stringify(account));
    localStorage.setItem("getcyb_account_id", account.id);
  }, user);
  await page.route("**/api/v1/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace(/^\/api\/v1/, "");
    calls.push({ path, method: request.method(), body: request.postDataJSON?.() });
    let body = {};
    if (path === "/auth/me") body = user;
    else if (path === "/businesses/mine") body = { id: "business-qa-1", ownerId: user.id, name: "QA booking business", slug: "qa-booking", category: "salon", settings: { businessName: "QA booking business", storeName: "QA booking business", storeUrl: "qa-booking", businessCategory: "salon" } };
    else if (path === "/businesses/mine/catalog" && request.method() === "GET") body = catalog;
    else if (path === "/businesses/mine/records" && url.searchParams.get("type") === "bookings") body = [booking];
    else if (path === "/businesses/mine/records/booking-qa-1/reschedule" && request.method() === "PATCH") body = { ...booking, start: request.postDataJSON().data.start };
    else if (path.startsWith("/businesses/mine/records")) body = [];
    else if (path === "/businesses/mine/analytics") body = { days: [], pages: [], sources: [] };
    else if (path === "/businesses/mine/clients") body = [];
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
  });

  await page.goto("/business");
  await page.getByRole("button", { name: "Appointments", exact: true }).click();
  await expect(page.getByText("Synthetic confirmed booking")).toBeVisible();
  await page.getByRole("button", { name: "Change time", exact: true }).click();
  const time = page.getByLabel("New time (Asia/Dubai)");
  const confirm = page.getByRole("button", { name: "Confirm new time", exact: true });
  await expect(confirm).toBeDisabled();
  await time.fill(`${nextBusinessDate}T11:00`);
  await expect(time).toHaveValue(`${nextBusinessDate}T11:00`);
  await expect(confirm).toBeEnabled();
  await confirm.click();
  await expect.poll(() => calls.find((call) => call.path === "/businesses/mine/records/booking-qa-1/reschedule")?.body?.data?.start).toBe(`${nextBusinessDate}T07:00:00.000Z`);
});
