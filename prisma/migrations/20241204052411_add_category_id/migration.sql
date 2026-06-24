/*
  Warnings:

  - A unique constraint covering the columns `[product_id]` on the table `ProductVariant` will be added. If there are existing duplicate values, this will fail.
  - Made the column `fabric` on table `Products` required. This step will fail if there are existing NULL values in that column.
  - Made the column `discounted_percentage` on table `Products` required. This step will fail if there are existing NULL values in that column.

*/
-- DropForeignKey
ALTER TABLE "CartProduct" DROP CONSTRAINT "CartProduct_product_id_fkey";

-- AlterTable
ALTER TABLE "Products" ALTER COLUMN "fabric" SET NOT NULL,
ALTER COLUMN "discounted_percentage" SET NOT NULL;

-- AlterTable
ALTER TABLE "SubCategory" ALTER COLUMN "categoryId" DROP NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "ProductVariant_product_id_key" ON "ProductVariant"("product_id");

-- AddForeignKey
ALTER TABLE "CartProduct" ADD CONSTRAINT "CartProduct_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "ProductVariant"("product_id") ON DELETE CASCADE ON UPDATE CASCADE;
