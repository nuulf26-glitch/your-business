BEGIN;
ALTER TABLE "Subscription" ADD COLUMN "cancelAtPeriodEnd" BOOLEAN NOT NULL DEFAULT false;
CREATE TABLE "SubscriptionAudit" (
  id BIGSERIAL PRIMARY KEY,
  "userId" TEXT NOT NULL,
  "before" JSONB,
  "after" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "SubscriptionAudit_userId_createdAt_idx" ON "SubscriptionAudit" ("userId","createdAt");
CREATE FUNCTION cyb_subscription_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO "SubscriptionAudit" ("userId","before","after")
  VALUES (NEW."userId", to_jsonb(OLD), to_jsonb(NEW));
  RETURN NEW;
END;
$$;
CREATE TRIGGER subscription_changes AFTER INSERT OR UPDATE ON "Subscription"
FOR EACH ROW EXECUTE FUNCTION cyb_subscription_change();
COMMIT;
