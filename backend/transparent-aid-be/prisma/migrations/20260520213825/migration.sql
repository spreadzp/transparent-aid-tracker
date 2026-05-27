-- CreateEnum
CREATE TYPE "DonationCurrency" AS ENUM ('USD', 'EUR', 'GBP', 'USDT', 'USDC', 'ETH', 'BTC', 'SOL');

-- AlterEnum
ALTER TYPE "DonationStatus" ADD VALUE 'CONFIRMED';

-- AlterTable
ALTER TABLE "campaigns" ADD COLUMN     "metadata" JSONB,
ADD COLUMN     "moderatorId" TEXT;

-- AlterTable
ALTER TABLE "donations" ADD COLUMN     "currency" "DonationCurrency" NOT NULL DEFAULT 'USDT';

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "password" TEXT;

-- CreateIndex
CREATE INDEX "donations_currency_idx" ON "donations"("currency");

-- AddForeignKey
ALTER TABLE "campaigns" ADD CONSTRAINT "campaigns_moderatorId_fkey" FOREIGN KEY ("moderatorId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
