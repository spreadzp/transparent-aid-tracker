-- CreateTable
CREATE TABLE "recipients" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "did" TEXT NOT NULL,
    "verified" BOOLEAN NOT NULL DEFAULT false,
    "region" TEXT,
    "avatar" TEXT,
    "description" TEXT,
    "totalReceived" DECIMAL(65,30) NOT NULL DEFAULT 0,
    "donationCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "recipients_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "recipients_did_key" ON "recipients"("did");

-- CreateIndex
CREATE INDEX "recipients_did_idx" ON "recipients"("did");

-- CreateIndex
CREATE INDEX "recipients_verified_idx" ON "recipients"("verified");

-- CreateIndex
CREATE INDEX "recipients_region_idx" ON "recipients"("region");
