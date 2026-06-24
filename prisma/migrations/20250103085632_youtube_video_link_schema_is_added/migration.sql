-- CreateTable
CREATE TABLE "youtube_links" (
    "id" SERIAL NOT NULL,
    "video_id" TEXT NOT NULL,
    "video_url" TEXT NOT NULL,
    "main_url" "YESNO" NOT NULL DEFAULT 'no',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "youtube_links_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "youtube_links_id_key" ON "youtube_links"("id");

-- CreateIndex
CREATE UNIQUE INDEX "youtube_links_video_id_key" ON "youtube_links"("video_id");
