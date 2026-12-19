import { ForbiddenException } from "@nestjs/common";
import type { Subscription } from "@prisma/client";
import type { DbService } from "./database";

// Asia/Dubai uses UTC+04 year-round. Do calendar arithmetic in local wall time.
const offset = 4 * 3600000;
export function nextMonth(date: Date) {
  const wall = new Date(date.getTime() + offset);
  const day = wall.getUTCDate();
  wall.setUTCMonth(wall.getUTCMonth() + 2, 0);
  wall.setUTCDate(Math.min(day, wall.getUTCDate()));
  return new Date(wall.getTime() - offset);
}
function dubai(value: string) {
  const date = new Date(value);
  if (
    !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\+04:00$/.test(value) ||
    !Number.isFinite(+date) ||
    new Date(+date + offset).toISOString().slice(0, 19) !== value.slice(0, 19)
  )
    throw new Error(
      "Expected Asia/Dubai ISO timestamp with seconds and +04:00",
    );
  return date;
}
export function launch(
  start = process.env.CYB_LAUNCH_START,
  end = process.env.CYB_LAUNCH_END,
) {
  if (!start && !end) return null;
  const begins = dubai(start || ""),
    expires = nextMonth(begins);
  if (end && +dubai(end) !== +expires)
    throw new Error("Launch must last one Dubai calendar month");
  return { begins, expires };
}
type Plan = Pick<
  Subscription,
  "billingType" | "status" | "currentPeriodEndsAt" | "cancelAtPeriodEnd"
>;
export function access(s: Plan | null, now = new Date(), window = launch()) {
  const active = s?.status === "ACTIVE";
  const lifetime = active && s.billingType === "ONE_TIME";
  const monthly =
    active &&
    s.billingType === "MONTHLY" &&
    s.currentPeriodEndsAt &&
    s.currentPeriodEndsAt > now;
  const promo = window && now >= window.begins && now < window.expires;
  const plan = lifetime
    ? "Lifetime"
    : monthly
      ? "Monthly"
      : promo
        ? "Free launch"
        : "None";
  const endsAt = lifetime
    ? null
    : monthly
      ? s.currentPeriodEndsAt
      : promo
        ? window.expires
        : null;
  return {
    plan,
    endsAt,
    serverTime: now,
    cancelled: !!monthly && s.cancelAtPeriodEnd,
    expired:
      plan === "None" &&
      !!(
        (window && now >= window.expires) ||
        (s?.billingType === "MONTHLY" &&
          s.currentPeriodEndsAt &&
          s.currentPeriodEndsAt <= now)
      ),
    launch: window,
  };
}
export async function requireCommerce(db: DbService, ownerId: string) {
  // Preserve pre-rollout commerce on installations without a launch configuration.
  if (!launch()) return;
  const owner = await db.user.findUnique({
    where: { id: ownerId },
    select: { emailVerifiedAt: true, subscriptions: true },
  });
  if (
    !owner?.emailVerifiedAt ||
    access(owner.subscriptions[0] ?? null).plan === "None"
  )
    throw new ForbiddenException(
      "Subscription required. New orders, bookings and publishing are paused.",
    );
}
export function mockReminders(
  userId: string,
  window: NonNullable<ReturnType<typeof launch>>,
) {
  return [7, 3, 1].map((days) => ({
    key: [userId, +window.expires, days].join("/"),
    at: new Date(+window.expires - days * 86400000),
    message:
      "Your free CYB launch access ends in " +
      days +
      (days === 1 ? " day." : " days.") +
      " Choose Monthly or Lifetime to continue publishing and receiving orders and bookings. No automatic charge.",
  }));
}

// Mock sink only. A future scheduled worker must persist these keys in its outbox.
export function deliverMockReminders(
  userId: string,
  subscription: Plan | null,
  now: Date,
  outbox: Map<string, string>,
  window = launch(),
) {
  if (!window || access(subscription, now, window).plan !== "Free launch")
    return;
  for (const notice of mockReminders(userId, window)) {
    if (
      +now >= +notice.at &&
      +now < +notice.at + 86400000 &&
      !outbox.has(notice.key)
    )
      outbox.set(notice.key, notice.message);
  }
}
