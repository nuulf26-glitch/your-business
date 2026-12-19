import { access, configuredLaunch, mockReminders } from "./subscriptions";
import type { DbService } from "./database";

// Invoke on a periodic worker. There is no SMTP transport or public endpoint.
export async function runMockNotices(
  db: DbService,
  now = new Date(),
  simulateFailure = false,
) {
  const window = configuredLaunch();
  if (!window || now < window.begins || now >= window.expires) return [];
  const expiresAt = window.expires;
  // Backfill reminders for newly verified accounts. A unique key makes restarts safe.
  await db.$executeRaw`
 INSERT INTO "LaunchNotice" ("userId","expiresAt",days,"dueAt","nextAttempt")
 SELECT u.id,(${expiresAt}::timestamptz AT TIME ZONE 'UTC'),d,(${expiresAt}::timestamptz AT TIME ZONE 'UTC')-d*interval '1 day',(${expiresAt}::timestamptz AT TIME ZONE 'UTC')-d*interval '1 day'
 FROM "User" u CROSS JOIN (VALUES(7),(3),(1)) AS offsets(d)
 WHERE u."emailVerifiedAt" IS NOT NULL
 AND u."emailVerifiedAt" <= (${expiresAt}::timestamptz AT TIME ZONE 'UTC')-d*interval '1 day'
 AND (${expiresAt}::timestamptz AT TIME ZONE 'UTC')-d*interval '1 day' > (${now}::timestamptz AT TIME ZONE 'UTC')-interval '1 day'
 ON CONFLICT DO NOTHING`;
  const candidates = await db.launchNotice.findMany({
    where: {
      expiresAt,
      deliveredAt: null,
      attempts: { lt: 5 },
      nextAttempt: { lte: now },
      dueAt: { gt: new Date(+now - 86400000) },
    },
    orderBy: [{ nextAttempt: "asc" }, { userId: "asc" }],
    take: 100,
  });
  const sent = [];
  for (const candidate of candidates) {
    const { userId, days, attempts } = candidate;
    const notice = await db.$transaction(async (tx) => {
      const claim = await tx.launchNotice.updateMany({
        where: { userId, expiresAt, days, attempts, deliveredAt: null },
        data: {
          attempts: { increment: 1 },
          nextAttempt: new Date(+now + 60000 * 2 ** attempts),
        },
      });
      if (!claim.count) return;
      const user = await tx.user.findUnique({
        where: { id: userId },
        select: { emailVerifiedAt: true },
      });
      const plan = await tx.subscription.findUnique({ where: { userId } });
      if (
        !user?.emailVerifiedAt ||
        access(plan, now, window).plan !== "Free launch"
      ) {
        await tx.launchNotice.updateMany({
          where: { userId, expiresAt, days },
          data: { nextAttempt: expiresAt },
        });
        return;
      }
      if (simulateFailure) return;
      const message = mockReminders(userId, window).find(
        (m) => +m.at === +candidate.dueAt,
      );
      if (!message) throw Error("Invalid notice deadline");
      await tx.launchNotice.updateMany({
        where: { userId, expiresAt, days },
        data: { deliveredAt: now },
      });
      return message;
    });
    if (notice) sent.push(notice);
  }
  return sent;
}
