/*
  Warnings:

  - The `return_policy` column on the `Products` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- CreateEnum
CREATE TYPE "ReturnPolicy" AS ENUM ('yes', 'no');

-- AlterTable
ALTER TABLE "CartProduct" ADD COLUMN     "variant_id" TEXT;

-- AlterTable
ALTER TABLE "Products" ALTER COLUMN "new_arrival" SET DATA TYPE TEXT,
DROP COLUMN "return_policy",
ADD COLUMN     "return_policy" "ReturnPolicy";
