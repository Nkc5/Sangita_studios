-- CreateTable
CREATE TABLE "Coupon" (
    "coupon_id" TEXT NOT NULL,
    "coupon_code" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "eligibilityAmount" INTEGER NOT NULL,
    "from" TIMESTAMP(3) NOT NULL,
    "to" TIMESTAMP(3) NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL
);

-- CreateTable
CREATE TABLE "UserCoupon" (
    "user_id" TEXT NOT NULL,
    "coupon_code" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserCoupon_pkey" PRIMARY KEY ("user_id","coupon_code")
);

-- CreateIndex
CREATE UNIQUE INDEX "Coupon_coupon_id_key" ON "Coupon"("coupon_id");

-- CreateIndex
CREATE UNIQUE INDEX "Coupon_coupon_code_key" ON "Coupon"("coupon_code");

-- AddForeignKey
ALTER TABLE "UserCoupon" ADD CONSTRAINT "UserCoupon_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserCoupon" ADD CONSTRAINT "UserCoupon_coupon_code_fkey" FOREIGN KEY ("coupon_code") REFERENCES "Coupon"("coupon_code") ON DELETE RESTRICT ON UPDATE CASCADE;
