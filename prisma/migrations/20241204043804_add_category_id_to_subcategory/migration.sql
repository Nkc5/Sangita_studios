/*
  Warnings:

  - You are about to drop the column `contact_name` on the `AdminUser` table. All the data in the column will be lost.
  - You are about to drop the column `category_id` on the `SubCategory` table. All the data in the column will be lost.
  - Added the required column `categoryId` to the `SubCategory` table without a default value. This is not possible if the table is not empty.
  - Added the required column `order_status` to the `TrackOrder` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "SubCategory" DROP CONSTRAINT "SubCategory_category_id_fkey";

-- AlterTable
ALTER TABLE "AdminUser" DROP COLUMN "contact_name";

-- AlterTable
ALTER TABLE "Products" ADD COLUMN     "manufacturer" TEXT,
ALTER COLUMN "fabric" DROP NOT NULL,
ALTER COLUMN "discounted_percentage" DROP NOT NULL;

-- AlterTable
ALTER TABLE "SubCategory" DROP COLUMN "category_id",
ADD COLUMN     "categoryId" INTEGER NOT NULL;

-- AlterTable
ALTER TABLE "TrackOrder" ADD COLUMN     "order_status" "OrderStatus" NOT NULL;

-- AddForeignKey
ALTER TABLE "SubCategory" ADD CONSTRAINT "SubCategory_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE CASCADE ON UPDATE CASCADE;
