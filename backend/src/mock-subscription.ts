// Isolated provider simulator only. No HTTP handler, network or production credentials.
import { createHmac, timingSafeEqual } from "node:crypto";
import type { DbService } from "./database";
import { nextMonth } from "./subscriptions";

import {
  BillingProvider,
  Purchase,
  Settlement,
  cancelRenewal,
} from "./billing";
export class MockBilling implements BillingProvider {
  constructor(
    private db: DbService,
    private key: Buffer,
  ) {
    if (process.env.NODE_ENV !== "test" || key.length < 32)
      throw Error("Mock disabled");
  }
  async create(input: Purchase) {
    const { order, userId, plan, termsVersion, renewal } = input;
    if (
      input.consent !== true ||
      !termsVersion.trim() ||
      !order ||
      !["MONTHLY", "ONE_TIME"].includes(plan) ||
      (renewal && plan !== "MONTHLY")
    )
      throw Error("Explicit consent required");
    const sub = await this.db.subscription.findUniqueOrThrow({
      where: { userId },
      include: { user: { select: { emailVerifiedAt: true } } },
    });
    if (!sub.user.emailVerifiedAt) throw Error("Invalid owner");
    await this.db.paymentReference.create({
      data: {
        provider: "mock",
        providerOrderId: order,
        userId,
        status: "PENDING",
        currency: "USD",
        amountCents: plan === "MONTHLY" ? 2000 : 24600,
        metadata: {
          plan,
          renewal: renewal ?? null,
          termsVersion,
          consent: true,
          consentedAt: new Date().toISOString(),
          previous: sub.sourcePaymentId,
        },
      },
    });
    return order;
  }
  cancel(userId: string) {
    return cancelRenewal(this.db, userId);
  }
  async refund(userId: string, order: string) {
    return this.db.$transaction(async (tx) => {
      const payment = await tx.paymentReference.findUnique({
        where: { providerOrderId: order },
      });
      if (!payment || payment.userId !== userId || payment.provider !== "mock")
        throw Error("Invalid owner");
      const result = await tx.paymentReference.updateMany({
        where: { id: payment.id, status: "COMPLETED" },
        data: { status: "REFUNDED" },
      });
      if (!result.count) return false;
      await tx.subscription.updateMany({
        where: { userId, sourcePaymentId: payment.id },
        data: { status: "INACTIVE", cancelAtPeriodEnd: true },
      });
      return true;
    });
  }
  verifyWebhook(raw: Buffer, signature: string, now: Date): Settlement {
    const key = this.key;
    if (raw.length > 16384) throw Error("Oversized event");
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
      !["settled", "failed"].includes(event.status) ||
      typeof event.capture !== "string" ||
      !event.capture ||
      typeof event.order !== "string" ||
      !event.order
    )
      throw Error("Invalid settlement");
    return event;
  }
  async reconcile(
    raw: Buffer,
    signature: string,
    now = new Date(),
  ): Promise<boolean> {
    const event = this.verifyWebhook(raw, signature, now);
    for (let attempt = 0; ; attempt++) {
      try {
        return await this.db.$transaction(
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
            if (payment.status !== "PENDING") return false;
            if (event.status === "failed") {
              await tx.paymentReference.updateMany({
                where: { id: payment.id, status: "PENDING" },
                data: { status: "FAILED" },
              });
              return false;
            }
            if (
              +now - +payment.createdAt > 86400000 ||
              event.timestamp < +payment.createdAt - 300000
            )
              throw Error("Expired payment intent");
            const userId = payment.user.id;
            const sub = await tx.subscription.findUniqueOrThrow({
              where: { userId },
            });
            if (sub.status === "ACTIVE" && sub.billingType === "ONE_TIME")
              throw Error("Already lifetime");
            if (intent.previous !== sub.sourcePaymentId)
              throw Error("Superseded payment");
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
              where: {
                id: payment.id,
                status: "PENDING",
                providerCaptureId: null,
              },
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
                sourcePaymentId: payment.id,
              },
            });
            return true;
          },
          { isolationLevel: "Serializable" },
        );
      } catch (error) {
        if ((error as { code?: string }).code !== "P2034" || attempt >= 3)
          throw error;
      }
    }
  }
}
