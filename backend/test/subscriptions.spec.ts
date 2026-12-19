import { deliverMockReminders } from "../src/subscriptions";
import { access, launch, mockReminders } from "../src/subscriptions";
const window = launch("2028-01-31T00:15:00+04:00")!;
test("one shared Dubai calendar month, including leap day", () => {
  expect(window.expires.toISOString()).toBe("2028-02-28T20:15:00.000Z");
  expect(access(null, new Date(+window.begins - 1), window).plan).toBe("None");
  for (const instant of [window.begins, new Date(+window.expires - 1)])
    expect(access(null, instant, window)).toMatchObject({
      plan: "Free launch",
      endsAt: window.expires,
    });
  expect(access(null, window.expires, window).expired).toBe(true);
  expect(
    mockReminders("qa", window).map(
      (r) => (+window.expires - +r.at) / 86400000,
    ),
  ).toEqual([7, 3, 1]);
});
test("invalid or extended promotion rejected", () => {
  expect(() => launch("2028-02-30T00:00:00+04:00")).toThrow();
  expect(() =>
    launch("2028-01-31T00:15:00+04:00", "2028-03-01T00:15:00+04:00"),
  ).toThrow();
  expect(() => launch("2028-01-31T00:15:00Z")).toThrow();
});
test("mock delivery skips paid accounts and repeated runs", () => {
  const outbox = new Map<string, string>();
  for (const { at } of mockReminders("qa", window)) {
    deliverMockReminders("qa", null, at, outbox, window);
    deliverMockReminders("qa", null, at, outbox, window);
    deliverMockReminders(
      "paid",
      {
        status: "ACTIVE",
        billingType: "ONE_TIME",
        currentPeriodEndsAt: null,
        cancelAtPeriodEnd: false,
      },
      at,
      outbox,
      window,
    );
  }
  expect(outbox.size).toBe(3);
});
