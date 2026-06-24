-- CreateTable
CREATE TABLE "header_marqueue" (
    "id" SERIAL NOT NULL,
    "marqueue_id" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "header_marqueue_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "header_marqueue_id_key" ON "header_marqueue"("id");

-- CreateIndex
CREATE UNIQUE INDEX "header_marqueue_marqueue_id_key" ON "header_marqueue"("marqueue_id");
