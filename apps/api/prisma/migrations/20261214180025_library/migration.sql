-- CreateEnum
CREATE TYPE "LibraryProgressStatus" AS ENUM ('IN_PROGRESS', 'COMPLETED');

-- AlterTable
ALTER TABLE "review_cards" ADD COLUMN     "source_library_question_id" UUID;

-- CreateTable
CREATE TABLE "library_topics" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(80) NOT NULL,
    "title" VARCHAR(120) NOT NULL,
    "summary" VARCHAR(320) NOT NULL,
    "description" VARCHAR(500) NOT NULL,
    "cefr_level" "CefrLevel" NOT NULL,
    "category" VARCHAR(40) NOT NULL,
    "icon" VARCHAR(60),
    "position" INTEGER NOT NULL,
    "estimated_minutes" INTEGER NOT NULL DEFAULT 10,
    "content" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "library_topics_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "library_questions" (
    "id" UUID NOT NULL,
    "topic_id" UUID NOT NULL,
    "code" VARCHAR(100) NOT NULL,
    "type" "ActivityType" NOT NULL,
    "format" "ActivityFormat" NOT NULL DEFAULT 'MULTIPLE_CHOICE',
    "position" INTEGER NOT NULL,
    "content" JSONB NOT NULL,
    "correct_answer" JSONB NOT NULL,
    "explanation" VARCHAR(500) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "library_questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "library_progress" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "topic_id" UUID NOT NULL,
    "status" "LibraryProgressStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "best_score" INTEGER,
    "last_score" INTEGER,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "started_at" TIMESTAMPTZ(3),
    "completed_at" TIMESTAMPTZ(3),
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "library_progress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "library_ai_quizzes" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "topic_id" UUID NOT NULL,
    "questions" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "library_ai_quizzes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "library_topics_slug_key" ON "library_topics"("slug");

-- CreateIndex
CREATE INDEX "library_topics_category_idx" ON "library_topics"("category");

-- CreateIndex
CREATE UNIQUE INDEX "library_topics_cefr_level_position_key" ON "library_topics"("cefr_level", "position");

-- CreateIndex
CREATE UNIQUE INDEX "library_questions_code_key" ON "library_questions"("code");

-- CreateIndex
CREATE UNIQUE INDEX "library_questions_topic_id_position_key" ON "library_questions"("topic_id", "position");

-- CreateIndex
CREATE INDEX "library_progress_user_id_status_idx" ON "library_progress"("user_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "library_progress_user_id_topic_id_key" ON "library_progress"("user_id", "topic_id");

-- CreateIndex
CREATE INDEX "library_ai_quizzes_user_id_topic_id_idx" ON "library_ai_quizzes"("user_id", "topic_id");

-- CreateIndex
CREATE INDEX "library_ai_quizzes_expires_at_idx" ON "library_ai_quizzes"("expires_at");

-- AddForeignKey
ALTER TABLE "library_questions" ADD CONSTRAINT "library_questions_topic_id_fkey" FOREIGN KEY ("topic_id") REFERENCES "library_topics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "library_progress" ADD CONSTRAINT "library_progress_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "library_progress" ADD CONSTRAINT "library_progress_topic_id_fkey" FOREIGN KEY ("topic_id") REFERENCES "library_topics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "library_ai_quizzes" ADD CONSTRAINT "library_ai_quizzes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "library_ai_quizzes" ADD CONSTRAINT "library_ai_quizzes_topic_id_fkey" FOREIGN KEY ("topic_id") REFERENCES "library_topics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "review_cards" ADD CONSTRAINT "review_cards_source_library_question_id_fkey" FOREIGN KEY ("source_library_question_id") REFERENCES "library_questions"("id") ON DELETE SET NULL ON UPDATE CASCADE;
