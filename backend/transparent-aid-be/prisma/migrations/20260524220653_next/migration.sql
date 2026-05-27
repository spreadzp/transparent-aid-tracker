-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('DONOR', 'MODERATOR', 'ADMIN');

-- AlterTable
ALTER TABLE "campaigns" ADD COLUMN     "blockchainAddress" TEXT;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "preferences" JSONB,
ADD COLUMN     "role" "UserRole" NOT NULL DEFAULT 'DONOR';

-- CreateIndex
CREATE INDEX "campaigns_blockchainAddress_idx" ON "campaigns"("blockchainAddress");

-- CreateIndex
CREATE INDEX "users_role_idx" ON "users"("role");
