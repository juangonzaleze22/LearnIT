-- CreateTable
CREATE TABLE "study_days" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "date" DATE NOT NULL,
    "created_at" TIMESTAMP(3) WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "study_days_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "study_days_user_id_date_key" ON "study_days"("user_id", "date");

-- CreateIndex
CREATE INDEX "study_days_user_id_date_idx" ON "study_days"("user_id", "date");

-- AddForeignKey
ALTER TABLE "study_days" ADD CONSTRAINT "study_days_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
