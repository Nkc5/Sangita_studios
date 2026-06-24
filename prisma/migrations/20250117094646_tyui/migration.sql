/*
  Warnings:

  - A unique constraint covering the columns `[cart_id,product_id,variant_id]` on the table `CartProduct` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "CartProduct_cart_id_product_id_variant_id_key" ON "CartProduct"("cart_id", "product_id", "variant_id");
