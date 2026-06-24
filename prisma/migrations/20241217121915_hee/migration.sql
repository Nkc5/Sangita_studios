-- DropForeignKey
ALTER TABLE "UserCoupon" DROP CONSTRAINT "UserCoupon_coupon_code_fkey";

-- AddForeignKey
ALTER TABLE "UserCoupon" ADD CONSTRAINT "UserCoupon_coupon_code_fkey" FOREIGN KEY ("coupon_code") REFERENCES "Coupon"("coupon_code") ON DELETE CASCADE ON UPDATE CASCADE;
