-- CreateTable
CREATE TABLE "did_verifications" (
    "id" TEXT NOT NULL,
    "did" TEXT NOT NULL,
    "walletAddress" TEXT NOT NULL,
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "verificationDate" TIMESTAMP(3),
    "verificationMethod" TEXT,
    "publicKey" TEXT,
    "authentication" JSONB,
    "serviceEndpoints" JSONB,
    "attributes" JSONB,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "did_verifications_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "did_verifications_did_key" ON "did_verifications"("did");

-- CreateIndex
CREATE UNIQUE INDEX "did_verifications_walletAddress_key" ON "did_verifications"("walletAddress");

-- CreateIndex
CREATE INDEX "did_verifications_did_idx" ON "did_verifications"("did");

-- CreateIndex
CREATE INDEX "did_verifications_walletAddress_idx" ON "did_verifications"("walletAddress");

-- CreateIndex
CREATE INDEX "did_verifications_isVerified_idx" ON "did_verifications"("isVerified");
