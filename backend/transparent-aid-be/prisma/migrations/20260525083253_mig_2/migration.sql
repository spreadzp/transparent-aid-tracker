-- DropForeignKey
ALTER TABLE "donations" DROP CONSTRAINT "donations_recipientId_fkey";

-- AlterTable
ALTER TABLE "donations" ALTER COLUMN "recipientId" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "donations" ADD CONSTRAINT "donations_recipientId_fkey" FOREIGN KEY ("recipientId") REFERENCES "recipients"("id") ON DELETE SET NULL ON UPDATE CASCADE;
