// Isolated provider simulator only. No HTTP handler, network or production credentials.
import { createHmac, timingSafeEqual } from "node:crypto";
import type { DbService } from "./database";
import { nextMonth } from "./subscriptions";

export async function reconcileMock(
  db: DbService,
  raw: Buffer,
  signature: string,
  key: Buffer,
  now = new Date(),
) {
  if (process.env.NODE_ENV !== "test" || key.length < 32)
    throw Error("Mock disabled");
  const expected = createHmac("sha256", key).update(raw).digest();
  if (
    !/^[a-f0-9]{64}$/.test(signature) ||
    !timingSafeEqual(expected, Buffer.from(signature, "hex"))
  )
    throw Error("Invalid signature");
  const event = JSON.parse(raw.toString());
  if (
    !Number.isSafeInteger(event.timestamp) ||
    Math.abs(+now - event.timestamp) > 300000 ||
    event.status !== "settled" ||
    typeof event.capture !== "string" ||
    !event.capture ||
    typeof event.order !== "string" ||
    !event.order
  )
    throw Error("Invalid settlement");
  return db.$transaction(
    async (tx) => {
      const payment = await tx.paymentReference.findUnique({
        where: { providerOrderId: event.order },
        include: { user: true },
      });
      if (
        !payment?.user?.emailVerifiedAt ||
        payment.provider !== "mock" ||
        payment.userId !== event.userId
      )
        throw Error("Invalid owner");
      const intent = payment.metadata as Record<string, unknown>;
      const monthly = intent.plan === "MONTHLY";
      if (
        intent.consent !== true ||
        (!monthly && intent.plan !== "ONE_TIME") ||
        payment.amountCents !== (monthly ? 2000 : 24600) ||
        payment.currency !== "USD" ||
        event.amount !== payment.amountCents ||
        event.currency !== payment.currency
      )
        throw Error("Invalid intent");
      if (
        payment.status === "COMPLETED" &&
        payment.providerCaptureId === event.capture
      )
        return false;
      const userId = payment.user.id;
      const sub = await tx.subscription.findUniqueOrThrow({
        where: { userId },
      });
      if (sub.status === "ACTIVE" && sub.billingType === "ONE_TIME")
        throw Error("Already lifetime");
      const boundary = sub.currentPeriodEndsAt;
      if (monthly && intent.renewal) {
        if (
          sub.billingType !== "MONTHLY" ||
          sub.status !== "ACTIVE" ||
          sub.cancelAtPeriodEnd ||
          !boundary ||
          intent.renewal !== boundary.toISOString()
        )
          throw Error("Invalid renewal");
      } else if (
        monthly &&
        sub.status === "ACTIVE" &&
        boundary &&
        boundary > now
      )
        throw Error("Already monthly");
      const result = await tx.paymentReference.updateMany({
        where: { id: payment.id, status: "PENDING", providerCaptureId: null },
        data: { status: "COMPLETED", providerCaptureId: event.capture },
      });
      if (result.count !== 1) throw Error("Duplicate settlement");
      await tx.subscription.update({
        where: { userId },
        data: {
          status: "ACTIVE",
          billingType: monthly ? "MONTHLY" : "ONE_TIME",
          currentPeriodEndsAt: monthly
            ? nextMonth(boundary && boundary > now ? boundary : now)
            : null,
          cancelAtPeriodEnd: false,
        },
      });
      return true;
    },
    { isolationLevel: "Serializable" },
  );
}
