BEGIN;
CREATE TABLE "PlatformSubscriptionBinding" (
  "userId" TEXT PRIMARY KEY,
  "customerId" TEXT NOT NULL UNIQUE,
  "subscriptionId" TEXT UNIQUE,
  "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE TABLE "PlatformBillingEvent" (
  "id" TEXT PRIMARY KEY,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
COMMIT;
