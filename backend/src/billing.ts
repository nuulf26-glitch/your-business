import type { DbService } from "./database";

export type Purchase = {
  userId: string;
  order: string;
  plan: "MONTHLY" | "ONE_TIME";
  consent: boolean;
  termsVersion: string;
  renewal?: string;
};
export type Settlement = {
  order: string;
  userId: string;
  status: "settled" | "failed";
  capture: string;
  timestamp: number;
  amount: number;
  currency: string;
};
export interface BillingProvider {
  create(input: Purchase): Promise<string>;
  verifyWebhook(raw: Buffer, signature: string, now: Date): Settlement;
  reconcile(raw: Buffer, signature: string, now?: Date): Promise<boolean>;
  cancel(userId: string): Promise<void>;
  refund(userId: string, order: string): Promise<boolean>;
}
export async function cancelRenewal(db: DbService, userId: string) {
  await db.subscription.updateMany({
    where: {
      userId,
      status: "ACTIVE",
      billingType: "MONTHLY",
      currentPeriodEndsAt: { gt: new Date() },
      cancelAtPeriodEnd: false,
    },
    data: { cancelAtPeriodEnd: true },
  });
}
