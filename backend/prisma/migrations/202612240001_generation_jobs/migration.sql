CREATE TABLE "WebsiteGenerationJob" (
  "ownerId" TEXT NOT NULL,
  "requestId" TEXT NOT NULL,
  "fingerprint" TEXT NOT NULL,
  "input" JSONB NOT NULL,
  "result" JSONB,
  "status" TEXT NOT NULL DEFAULT 'queued',
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY ("ownerId", "requestId")
);
CREATE INDEX "WebsiteGenerationJob_owner_created" ON "WebsiteGenerationJob" ("ownerId", "createdAt");
