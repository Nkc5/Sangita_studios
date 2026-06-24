/*
  Warnings:

  - A unique constraint covering the columns `[variant_id]` on the table `ProductVariant` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `productId` to the `wishlistproduct` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "order_product" DROP CONSTRAINT "order_product_product_id_fkey";

-- AlterTable
ALTER TABLE "AdminUser" ADD COLUMN     "contact_name" TEXT;

-- AlterTable
ALTER TABLE "ProductVariant" ADD COLUMN     "variant_id" TEXT;

-- AlterTable
ALTER TABLE "order_product" ADD COLUMN     "variant_id" TEXT;

-- AlterTable
ALTER TABLE "wishlistproduct" ADD COLUMN     "productId" INTEGER NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "ProductVariant_variant_id_key" ON "ProductVariant"("variant_id");

-- AddForeignKey
ALTER TABLE "wishlistproduct" ADD CONSTRAINT "wishlistproduct_productId_fkey" FOREIGN KEY ("productId") REFERENCES "ProductVariant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_product" ADD CONSTRAINT "order_product_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "ProductVariant"("variant_id") ON DELETE SET NULL ON UPDATE CASCADE;
