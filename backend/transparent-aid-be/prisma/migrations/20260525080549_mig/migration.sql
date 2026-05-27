/*
  Warnings:

  - Added the required column `recipientId` to the `donations` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "campaigns" ADD COLUMN     "recipientId" TEXT;

-- AlterTable
ALTER TABLE "donations" ADD COLUMN     "recipientId" TEXT NOT NULL;

-- CreateIndex
CREATE INDEX "campaigns_recipientId_idx" ON "campaigns"("recipientId");

-- CreateIndex
CREATE INDEX "donations_recipientId_idx" ON "donations"("recipientId");

-- AddForeignKey
ALTER TABLE "campaigns" ADD CONSTRAINT "campaigns_recipientId_fkey" FOREIGN KEY ("recipientId") REFERENCES "recipients"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "donations" ADD CONSTRAINT "donations_recipientId_fkey" FOREIGN KEY ("recipientId") REFERENCES "recipients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
