/*
  Warnings:

  - You are about to drop the column `endDate` on the `ProductVariant` table. All the data in the column will be lost.
  - You are about to drop the column `startDate` on the `ProductVariant` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "ProductVariant" DROP COLUMN "endDate",
DROP COLUMN "startDate";

-- AlterTable
ALTER TABLE "Products" ADD COLUMN     "endDate" TEXT,
ADD COLUMN     "startDate" TEXT;
