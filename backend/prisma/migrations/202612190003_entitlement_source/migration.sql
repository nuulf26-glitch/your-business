BEGIN;
ALTER TABLE "Subscription" ADD COLUMN "sourcePaymentId" TEXT;
CREATE UNIQUE INDEX "Subscription_sourcePaymentId_key" ON "Subscription"("sourcePaymentId");
COMMIT;
