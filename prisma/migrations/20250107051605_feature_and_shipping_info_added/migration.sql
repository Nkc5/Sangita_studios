-- CreateTable
CREATE TABLE "feature_info" (
    "id" SERIAL NOT NULL,
    "feature_id" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "feature_info_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shipping_info" (
    "id" SERIAL NOT NULL,
    "shipping_id" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "shipping_info_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "feature_info_id_key" ON "feature_info"("id");

-- CreateIndex
CREATE UNIQUE INDEX "feature_info_feature_id_key" ON "feature_info"("feature_id");

-- CreateIndex
CREATE UNIQUE INDEX "shipping_info_id_key" ON "shipping_info"("id");

-- CreateIndex
CREATE UNIQUE INDEX "shipping_info_shipping_id_key" ON "shipping_info"("shipping_id");
