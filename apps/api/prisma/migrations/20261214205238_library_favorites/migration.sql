-- CreateTable
CREATE TABLE "library_favorites" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "topic_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "library_favorites_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "library_favorites_user_id_created_at_idx" ON "library_favorites"("user_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "library_favorites_user_id_topic_id_key" ON "library_favorites"("user_id", "topic_id");

-- AddForeignKey
ALTER TABLE "library_favorites" ADD CONSTRAINT "library_favorites_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "library_favorites" ADD CONSTRAINT "library_favorites_topic_id_fkey" FOREIGN KEY ("topic_id") REFERENCES "library_topics"("id") ON DELETE CASCADE ON UPDATE CASCADE;
