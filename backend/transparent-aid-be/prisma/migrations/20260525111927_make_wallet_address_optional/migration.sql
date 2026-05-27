-- DropIndex
DROP INDEX "did_verifications_walletAddress_key";

-- AlterTable
ALTER TABLE "did_verifications" ALTER COLUMN "walletAddress" DROP NOT NULL;
