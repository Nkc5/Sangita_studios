/*
  Warnings:

  - You are about to drop the column `approved` on the `Products` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Products" DROP COLUMN "approved",
ADD COLUMN     "admin_user_id" TEXT,
ADD COLUMN     "reason_for_rejection" TEXT,
ADD COLUMN     "return_policy" BOOLEAN,
ADD COLUMN     "status" TEXT;

-- AddForeignKey
ALTER TABLE "Products" ADD CONSTRAINT "Products_admin_user_id_fkey" FOREIGN KEY ("admin_user_id") REFERENCES "AdminUser"("admin_user_id") ON DELETE CASCADE ON UPDATE CASCADE;
