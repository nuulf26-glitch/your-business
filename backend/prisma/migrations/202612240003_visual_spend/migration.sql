CREATE TABLE "WebsiteJobSpend" (
 "ownerId" TEXT NOT NULL, "requestId" TEXT NOT NULL, "stage" TEXT NOT NULL,
 "reservedMicros" INTEGER NOT NULL, "settledMicros" INTEGER,
 PRIMARY KEY ("ownerId","requestId","stage")
);
