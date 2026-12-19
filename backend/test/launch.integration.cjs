const assert = require("node:assert/strict");
const { randomUUID, randomBytes, createHmac } = require("node:crypto");
assert.equal(process.env.NODE_ENV, "test");
assert(
  process.env.DATABASE_URL ===
    "postgresql://localuser@127.0.0.1:55432/postgres" ||
    (process.env.GITHUB_ACTIONS === "true" &&
      process.env.DATABASE_URL ===
        "postgresql://getcyb:getcyb@localhost:5432/getcyb?schema=public"),
  "Isolated database required",
);
const { DbService } = require("../dist/database");
const {
  AuthController,
  WebsiteController,
  PublicOrderController,
  PublicBusinessController,
  BusinessController,
} = require("../dist/routes");
const { MockBilling } = require("../dist/mock-subscription");
const { access, requireCommerce } = require("../dist/subscriptions");
const db = new DbService(),
  auth = new AuthController(db, { sendAccountLink: async () => {} }),
  key = randomBytes(32);
const setMonth = (shift) => {
  const date = new Date(Date.now() + 4 * 3600000);
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + shift);
  process.env.CYB_ACCESS_MODE = "LAUNCH";
  process.env.CYB_LAUNCH_START =
    date.toISOString().slice(0, 10) + "T00:00:00+04:00";
  date.setUTCMonth(date.getUTCMonth() + 1);
  process.env.CYB_LAUNCH_END =
    date.toISOString().slice(0, 10) + "T00:00:00+04:00";
};
async function register() {
  const user = await auth.signup(
    {},
    {
      email: randomUUID() + "@example.test",
      password: randomUUID(),
      acceptedTerms: true,
    },
    { clearCookie() {} },
  );
  return db.user.update({
    where: { id: user.id },
    data: { emailVerifiedAt: new Date() },
  });
}
async function run() {
  delete process.env.CYB_LAUNCH_END;
  setMonth(1);
  const user = await register(),
    userId = user.id,
    req = { user, headers: {} };
  const status = () => auth.subscription(req);
  assert.equal((await status()).plan, "None");
  setMonth(0);
  const other = await register();
  assert.deepEqual(
    (await status()).endsAt,
    (await auth.subscription({ user: other })).endsAt,
  );
  const b = await db.business.findFirstOrThrow({ where: { ownerId: userId } });
  const businessId = b.id;
  const publish = () =>
    new WebsiteController(db).publish(req, {
      model: {
        editorVersion: 2,
        brandName: "QA",
        sections: [{ id: "hero", type: "hero", title: "Synthetic" }],
      },
    });
  await publish();
  await publish();
  const product = await db.product.create({
    data: { businessId, name: "Synthetic", data: { sellingPrice: 10 } },
  });
  const checkout = () =>
    new PublicOrderController(db).create({
      idempotencyKey: randomUUID(),
      customerActionToken: randomUUID(),
      data: {
        storeUrl: b.slug,
        customerName: "Synthetic",
        email: "qa@example.test",
        items: [{ productId: product.id, quantity: 1 }],
      },
    });
  const placed = await checkout();
  assert.deepEqual(
    await new PublicOrderController(db).setCashOnDelivery(
      { params: { id: placed.id } },
      { token: placed.cashOnDeliveryToken },
    ),
    { ok: true },
  );
  const hours = Object.fromEntries(
    Array.from({ length: 7 }, (_, i) => [i, { open: "09:00", close: "17:00" }]),
  );
  await db.business.update({
    where: { id: b.id },
    data: {
      settings: {
        businessCatalog: {
          businessCategory: "services",
          timeZone: "Asia/Dubai",
          hours,
          services: [
            { id: "consult", name: "Consultation", duration: 30, price: 50 },
          ],
          staff: [
            {
              id: "staff-1",
              name: "Test",
              active: true,
              serviceIds: ["consult"],
            },
          ],
        },
      },
    },
  });
  const book = () =>
    new PublicBusinessController(db).createBooking({
      data: {
        storeUrl: b.slug,
        name: "Test",
        email: "qa@example.test",
        start:
          new Date(Date.now() + 20 * 86400000).toISOString().slice(0, 10) +
          "T05:00:00Z",
        serviceId: "consult",
        kind: "appointment",
      },
    });
  await book();
  const exporter = new BusinessController(db);
  await assert.rejects(
    () =>
      exporter.exportBusiness({
        user: other,
        headers: { "x-cyb-business-id": businessId },
      }),
    /not found/,
  );
  await assert.rejects(
    db.subscription.create({ data: { userId, trialEndsAt: new Date() } }),
    (e) => e.code === "P2002",
  );
  await db.product.update({
    where: { id: product.id },
    data: {
      data: {
        sellingPrice: 10,
        credentials: "sensitive-workflow-key",
        token: "sensitive-workflow-key",
      },
    },
  });
  assert(
    !JSON.stringify(await exporter.exportBusiness(req)).includes(
      "sensitive-workflow-key",
    ),
  );
  const large = await db.customer.create({
    data: { businessId, data: { name: "a".repeat(4194305) } },
  });
  await assert.rejects(exporter.exportBusiness(req), /exceeds/);
  await db.customer.delete({ where: { id: large.id } });
  const snapshot = await exporter.exportBusiness(req);
  assert.equal(snapshot.orders.length, 1);
  assert.equal(snapshot.records.length, 1);
  for (const mode of ["PAID_ONLY", "UNKNOWN", "LAUNCH"]) {
    process.env.CYB_ACCESS_MODE = mode;
    delete process.env.CYB_LAUNCH_END;
    for (const fn of [
      publish,
      checkout,
      book,
      () =>
        new PublicBusinessController(db).pickup({ data: { storeUrl: b.slug } }),
      () => new BusinessController(db).createOwnerBooking(req, { data: {} }),
      () =>
        new (require("../dist/routes").OrderController)(db).create(req, {
          data: {},
        }),
    ])
      await assert.rejects(fn, /Subscription required/);
  }
  setMonth(0);
  const expiration = new Date(process.env.CYB_LAUNCH_END);
  const { access: statusAt } = require("../dist/subscriptions");
  const period = await db.subscription.findUnique({ where: { userId } });
  const concurrent = await Promise.all(
    [-1, 0, 1].map(
      async (ms) => statusAt(period, new Date(+expiration + ms)).plan,
    ),
  );
  assert.deepEqual(concurrent, ["Free launch", "None", "None"]);
  setMonth(-2);
  assert.equal(
    (await auth.subscription({ user: await register() })).expired,
    true,
  );
  for (const fn of [publish, checkout, book])
    await assert.rejects(fn, /Subscription required/);
  assert.deepEqual(await exporter.exportBusiness(req), snapshot);
  const bookingRequest = {
    ...req,
    params: { id: snapshot.records[0].id },
    query: { type: "bookings" },
  };
  await exporter.updateRecord(bookingRequest, { status: "completed" });
  await assert.rejects(
    exporter.updateRecord(bookingRequest, { status: "confirmed" }),
    /Subscription required/,
  );
  const cms = await db.businessRecord.create({
    data: { businessId, type: "cmsEntry", status: "draft", data: {} },
  });
  await assert.rejects(
    new (require("../dist/cms").CmsController)(db).publishEntry(
      { ...req, get: () => businessId },
      cms.id,
    ),
    /Subscription required/,
  );
  assert.equal(
    (await new WebsiteController(db).publicSite({ params: { slug: b.slug } }))
      .published,
    true,
  );
  const intent = async (plan, renewal = null) => {
    const order = randomUUID(),
      amount = plan === "MONTHLY" ? 2000 : 24600;
    await new MockBilling(db, key).create({
      order,
      userId,
      plan,
      renewal,
      consent: true,
      termsVersion: "synthetic-v1",
    });
    return {
      userId,
      order,
      amount,
      currency: "USD",
      timestamp: Date.now(),
      capture: randomUUID(),
      status: "settled",
    };
  };
  const pay = (event, secret = key) => {
    const raw = Buffer.from(JSON.stringify(event));
    return new MockBilling(db, key).reconcile(
      raw,
      createHmac("sha256", secret).update(raw).digest("hex"),
    );
  };
  const mock = new MockBilling(db, key);
  await assert.rejects(
    mock.create({
      userId,
      order: randomUUID(),
      plan: "MONTHLY",
      termsVersion: "v1",
      consent: false,
    }),
    /consent/,
  );
  const failed = await intent("MONTHLY");
  assert.equal(await pay({ ...failed, status: "failed" }), false);
  assert.equal(await pay(failed), false);
  const delayed = await intent("MONTHLY");
  await db.paymentReference.update({
    where: { providerOrderId: delayed.order },
    data: { createdAt: new Date(Date.now() - 2 * 86400000) },
  });
  await assert.rejects(pay(delayed), /Expired/);
  const first = await intent("MONTHLY");
  await assert.rejects(pay(first, randomBytes(32)), /signature/);
  await assert.rejects(pay({ ...first, userId: other.id }), /owner/);
  await assert.rejects(pay({ ...first, amount: 1 }), /intent/);
  await assert.rejects(pay({ ...first, timestamp: 0 }), /settlement/);
  await db.user.update({
    where: { id: userId },
    data: { emailVerifiedAt: null },
  });
  await assert.rejects(pay(first), /owner/);
  await db.user.update({
    where: { id: userId },
    data: { emailVerifiedAt: new Date() },
  });
  assert.deepEqual(
    (await Promise.all([pay(first), pay(first), pay(first)])).sort(),
    [false, false, true],
  );
  assert.equal(await pay(first), false);
  await requireCommerce(db, userId);
  await publish();
  const boundary = (await status()).endsAt;
  const renewal = await intent("MONTHLY", boundary.toISOString());
  await assert.rejects(
    pay({ ...renewal, capture: first.capture }),
    /Unique constraint/,
  );
  await pay(renewal);
  const second = (await status()).endsAt;
  assert(second > boundary);
  await auth.cancelMonthly({ user: other });
  assert.equal((await status()).cancelled, false);
  await auth.cancelMonthly(req);
  assert.equal((await status()).cancelled, true);
  await assert.rejects(
    pay(await intent("MONTHLY", second.toISOString())),
    /renewal/,
  );
  const sub = await db.subscription.findUnique({ where: { userId } });
  assert.equal(access(sub, new Date(+second - 1)).plan, "Monthly");
  assert.equal(access(sub, second).expired, true);
  await db.subscription.update({
    where: { userId },
    data: { currentPeriodEndsAt: new Date(0) },
  });
  await assert.rejects(checkout, /Subscription required/);
  const permanent = await intent("ONE_TIME");
  await pay(permanent);
  await assert.rejects(mock.refund(other.id, first.order), /owner/);
  assert.equal(await mock.refund(userId, first.order), true);
  assert.equal(await mock.refund(userId, first.order), false);
  await checkout();
  await assert.rejects(pay(await intent("MONTHLY")), /lifetime/);
  setMonth(0);
  assert.equal((await status()).plan, "Lifetime");
  assert((await db.subscriptionAudit.count({ where: { userId } })) >= 6);
  const { runMockNotices } = require("../dist/launch-notices");
  setMonth(2);
  const expiresAt = new Date(process.env.CYB_LAUNCH_END);
  const due = new Date(+expiresAt - 7 * 86400000);
  await runMockNotices(db, due, true);
  const scheduled = await db.launchNotice.findMany({
    where: { userId: other.id, expiresAt },
  });
  assert.equal(scheduled.length, 3);
  const retry = new Date(+due + 61000);
  const delivered = (
    await Promise.all([runMockNotices(db, retry), runMockNotices(db, retry)])
  ).flat();
  assert.equal(
    delivered.filter((n) => n.key.startsWith(other.id + "/")).length,
    1,
  );
  assert.equal(
    delivered.filter((n) => n.key.startsWith(userId + "/")).length,
    0,
  );
  for (const days of [3, 1])
    await runMockNotices(db, new Date(+expiresAt - days * 86400000));
  assert.equal(
    await db.launchNotice.count({
      where: { userId: other.id, expiresAt, deliveredAt: { not: null } },
    }),
    3,
  );
  assert.deepEqual(await runMockNotices(db, expiresAt), []);
  console.log(
    "Launch, isolation, preservation, settlement and reactivation passed",
  );
}
run().finally(() => db.$disconnect());
