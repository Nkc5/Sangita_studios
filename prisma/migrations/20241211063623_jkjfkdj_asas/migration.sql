/*
  Warnings:

  - The `new_arrival` column on the `Products` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `luxury_product` column on the `Products` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- CreateEnum
CREATE TYPE "YESNO" AS ENUM ('yes', 'no');

-- AlterTable
ALTER TABLE "Products" DROP COLUMN "new_arrival",
ADD COLUMN     "new_arrival" "YESNO",
DROP COLUMN "luxury_product",
ADD COLUMN     "luxury_product" "YESNO";

-- DropEnum
DROP TYPE "ReturnPolicy";
