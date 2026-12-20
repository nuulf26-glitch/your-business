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
import {
  configuredLaunch,
  requireCommerce,
  nextMonth,
} from "../src/subscriptions";
import { exportFields } from "../src/business-export";
import { MockBilling } from "../src/mock-subscription";

describe("production access policy", () => {
  const original = process.env;
  beforeEach(() => {
    process.env = { NODE_ENV: "production" };
  });
  afterEach(() => {
    process.env = original;
  });
  const owner = (subscriptions: any[], verified = true) =>
    ({
      user: {
        findUnique: async () => ({
          emailVerifiedAt: verified ? new Date() : null,
          subscriptions,
        }),
      },
    }) as any;
  const lifetime = { status: "ACTIVE", billingType: "ONE_TIME" };
  test.each([
    {},
    { CYB_ACCESS_MODE: "OPEN" },
    { CYB_ACCESS_MODE: "LAUNCH" },
    {
      CYB_ACCESS_MODE: "LAUNCH",
      CYB_LAUNCH_START: "invalid",
      CYB_LAUNCH_END: "invalid",
    },
    { CYB_ACCESS_MODE: "PAID_ONLY" },
  ])(
    "invalid or removed launch settings default to paid only %j",
    async (env) => {
      Object.assign(process.env, env);
      expect(configuredLaunch()).toBeNull();
      await expect(requireCommerce(owner([]), "merchant")).rejects.toThrow(
        "Subscription required",
      );
      await expect(
        requireCommerce(owner([lifetime]), "merchant"),
      ).resolves.toBeUndefined();
      await expect(
        requireCommerce(owner([lifetime, lifetime]), "merchant"),
      ).rejects.toThrow();
      await expect(
        requireCommerce(owner([lifetime], false), "merchant"),
      ).rejects.toThrow();
      expect(() => new MockBilling({} as any, Buffer.alloc(32))).toThrow(
        "disabled",
      );
    },
  );
  test("removing either date immediately removes the promotion", () => {
    Object.assign(process.env, {
      CYB_ACCESS_MODE: "LAUNCH",
      CYB_LAUNCH_START: "2028-01-31T00:15:00+04:00",
      CYB_LAUNCH_END: "2028-02-29T00:15:00+04:00",
    });
    expect(access(null, window.begins).plan).toBe("Free launch");
    delete process.env.CYB_LAUNCH_END;
    expect(access(null, window.begins).plan).toBe("None");
    expect(nextMonth(new Date("2026-01-31T23:30:00+04:00")).toISOString()).toBe(
      "2026-02-28T19:30:00.000Z",
    );
  });
  test("export projects approved fields only", () => {
    expect(
      exportFields({
        data: {
          items: [{ name: "demo", token: "private", credentials: "hidden" }],
          customerActionTokenHash: "private",
          secret: "private",
          text: "https://example.test/a?token=private",
        },
      }),
    ).toEqual({ data: { items: [{ name: "demo" }], text: "[redacted]" } });
  });
});
