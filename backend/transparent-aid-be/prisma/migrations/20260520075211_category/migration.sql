-- AlterTable
ALTER TABLE "campaigns" ADD COLUMN     "category" TEXT;

-- CreateIndex
CREATE INDEX "campaigns_category_idx" ON "campaigns"("category");
