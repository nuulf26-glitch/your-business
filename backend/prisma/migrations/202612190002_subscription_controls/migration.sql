BEGIN;
-- Do not guess which legacy record is valid if an installation has drifted.
DO $$
BEGIN
 IF NOT EXISTS (
  SELECT 1 FROM pg_index i JOIN pg_attribute a
  ON a.attrelid=i.indrelid AND a.attnum=i.indkey[0]
  WHERE i.indrelid='"Subscription"'::regclass AND i.indisunique AND i.indisvalid
    AND i.indpred IS NULL AND i.indnkeyatts=1 AND a.attname='userId' AND a.attnotnull
 ) THEN RAISE EXCEPTION 'Subscription.userId must be unique and non-null before rollout';
 END IF;
END $$;
REVOKE ALL ON "SubscriptionAudit" FROM PUBLIC;
REVOKE ALL ON FUNCTION cyb_subscription_change() FROM PUBLIC;
CREATE TABLE "LaunchNotice" (
 "userId" TEXT NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
 "expiresAt" TIMESTAMP(3) NOT NULL,
 days INTEGER NOT NULL CHECK (days IN (1,3,7)),
 "dueAt" TIMESTAMP(3) NOT NULL,
 "nextAttempt" TIMESTAMP(3) NOT NULL,
 attempts INTEGER NOT NULL DEFAULT 0,
 "deliveredAt" TIMESTAMP(3),
 PRIMARY KEY ("userId","expiresAt",days)
);
CREATE INDEX "LaunchNotice_expiresAt_deliveredAt_nextAttempt_idx"
 ON "LaunchNotice" ("expiresAt","deliveredAt","nextAttempt");
REVOKE ALL ON "LaunchNotice" FROM PUBLIC;
COMMIT;
