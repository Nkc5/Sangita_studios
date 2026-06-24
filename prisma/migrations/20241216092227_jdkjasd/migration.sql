/*
  Warnings:

  - The values [PLACED,SHIPPED,DELIVERED,CANCELLED,PENDING] on the enum `OrderStatus` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `email` on the `Address` table. All the data in the column will be lost.
  - You are about to drop the column `first_name` on the `Address` table. All the data in the column will be lost.
  - You are about to drop the column `last_name` on the `Address` table. All the data in the column will be lost.
  - You are about to drop the column `location_mark` on the `Address` table. All the data in the column will be lost.
  - Added the required column `payable_amount` to the `order` table without a default value. This is not possible if the table is not empty.
  - Added the required column `pointsRedeemed` to the `order` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "RewardType" AS ENUM ('FIRST_LOGIN', 'PURCHASE', 'REDEMPTION', 'MAHARANI_MEMBERSHIP');

-- AlterEnum
BEGIN;
CREATE TYPE "OrderStatus_new" AS ENUM ('Pending', 'Order_Placed', 'Ready_for_Ship', 'Scheduled_for_pickup', 'In_Transit', 'Out_for_Delivery', 'Delivered', 'Cancelled', 'Failed');
ALTER TABLE "TrackOrder" ALTER COLUMN "order_status" TYPE "OrderStatus_new" USING ("order_status"::text::"OrderStatus_new");
ALTER TYPE "OrderStatus" RENAME TO "OrderStatus_old";
ALTER TYPE "OrderStatus_new" RENAME TO "OrderStatus";
DROP TYPE "OrderStatus_old";
COMMIT;

-- AlterTable
ALTER TABLE "Address" DROP COLUMN "email",
DROP COLUMN "first_name",
DROP COLUMN "last_name",
DROP COLUMN "location_mark";

-- AlterTable
ALTER TABLE "Payment" ADD COLUMN     "error_code" TEXT,
ADD COLUMN     "error_description" TEXT,
ADD COLUMN     "error_reason" TEXT,
ADD COLUMN     "error_source" TEXT,
ADD COLUMN     "error_step" TEXT,
ALTER COLUMN "amount" DROP NOT NULL,
ALTER COLUMN "method" DROP NOT NULL,
ALTER COLUMN "currency" DROP NOT NULL;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "reward_points" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "order" ADD COLUMN     "payable_amount" DOUBLE PRECISION NOT NULL,
ADD COLUMN     "payment_initiated" "YESNO" DEFAULT 'no',
ADD COLUMN     "pointsRedeemed" INTEGER NOT NULL;

-- CreateTable
CREATE TABLE "Membership" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "first_name" TEXT,
    "last_name" TEXT,
    "email" TEXT,
    "mobile_number" TEXT,
    "street" TEXT,
    "city" TEXT,
    "state" TEXT,
    "zipcode" TEXT,
    "country" TEXT,
    "address" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Membership_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Reward" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "points" INTEGER NOT NULL,
    "type" "RewardType" NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Reward_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Membership_user_id_key" ON "Membership"("user_id");

-- AddForeignKey
ALTER TABLE "Membership" ADD CONSTRAINT "Membership_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Reward" ADD CONSTRAINT "Reward_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;
