-- CreateEnum
CREATE TYPE "LessonStatus" AS ENUM ('LOCKED', 'UNLOCKED', 'IN_PROGRESS', 'COMPLETED');

-- CreateEnum
CREATE TYPE "ActivityType" AS ENUM ('VOCABULARY', 'GRAMMAR', 'LISTENING', 'READING');

-- CreateEnum
CREATE TYPE "PlacementStatus" AS ENUM ('IN_PROGRESS', 'COMPLETED', 'ABANDONED');

-- CreateTable
CREATE TABLE "curriculum_sections" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(80) NOT NULL,
    "title" VARCHAR(120) NOT NULL,
    "subtitle" VARCHAR(160) NOT NULL,
    "description" VARCHAR(500) NOT NULL,
    "cefr_level" "CefrLevel" NOT NULL,
    "position" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "curriculum_sections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "curriculum_units" (
    "id" UUID NOT NULL,
    "section_id" UUID NOT NULL,
    "slug" VARCHAR(80) NOT NULL,
    "title" VARCHAR(120) NOT NULL,
    "description" VARCHAR(500) NOT NULL,
    "position" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "curriculum_units_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lessons" (
    "id" UUID NOT NULL,
    "unit_id" UUID NOT NULL,
    "slug" VARCHAR(80) NOT NULL,
    "title" VARCHAR(120) NOT NULL,
    "description" VARCHAR(500) NOT NULL,
    "position" INTEGER NOT NULL,
    "estimated_minutes" INTEGER NOT NULL DEFAULT 5,
    "content_version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lessons_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lesson_activities" (
    "id" UUID NOT NULL,
    "lesson_id" UUID NOT NULL,
    "code" VARCHAR(80) NOT NULL,
    "type" "ActivityType" NOT NULL,
    "position" INTEGER NOT NULL,
    "content" JSONB NOT NULL,
    "correct_answer" JSONB NOT NULL,
    "explanation" VARCHAR(500) NOT NULL,

    CONSTRAINT "lesson_activities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_lesson_progress" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "lesson_id" UUID NOT NULL,
    "status" "LessonStatus" NOT NULL DEFAULT 'LOCKED',
    "best_score" INTEGER,
    "last_score" INTEGER,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "started_at" TIMESTAMPTZ(3),
    "completed_at" TIMESTAMPTZ(3),
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "user_lesson_progress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "review_cards" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "source_activity_id" UUID,
    "skill_key" VARCHAR(40) NOT NULL,
    "error_key" VARCHAR(100) NOT NULL,
    "content" JSONB NOT NULL,
    "due_at" TIMESTAMPTZ(3) NOT NULL,
    "interval_days" INTEGER NOT NULL DEFAULT 0,
    "ease_factor" DOUBLE PRECISION NOT NULL DEFAULT 2.5,
    "repetitions" INTEGER NOT NULL DEFAULT 0,
    "lapses" INTEGER NOT NULL DEFAULT 0,
    "last_reviewed_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "review_cards_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "placement_items" (
    "id" UUID NOT NULL,
    "code" VARCHAR(80) NOT NULL,
    "skill" VARCHAR(40) NOT NULL,
    "cefr_level" "CefrLevel" NOT NULL,
    "difficulty" DOUBLE PRECISION NOT NULL,
    "content" JSONB NOT NULL,
    "correct_answer" JSONB NOT NULL,
    "explanation" VARCHAR(500) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "placement_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "placement_sessions" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "status" "PlacementStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "ability" DOUBLE PRECISION NOT NULL DEFAULT 2,
    "standard_error" DOUBLE PRECISION NOT NULL DEFAULT 1,
    "estimated_cefr" "CefrLevel",
    "questions_answered" INTEGER NOT NULL DEFAULT 0,
    "started_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMPTZ(3),

    CONSTRAINT "placement_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "placement_responses" (
    "id" UUID NOT NULL,
    "session_id" UUID NOT NULL,
    "item_id" UUID NOT NULL,
    "selected_option_id" VARCHAR(40) NOT NULL,
    "is_correct" BOOLEAN NOT NULL,
    "ability_before" DOUBLE PRECISION NOT NULL,
    "ability_after" DOUBLE PRECISION NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "placement_responses_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "curriculum_sections_slug_key" ON "curriculum_sections"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "curriculum_sections_cefr_level_position_key" ON "curriculum_sections"("cefr_level", "position");

-- CreateIndex
CREATE UNIQUE INDEX "curriculum_units_slug_key" ON "curriculum_units"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "curriculum_units_section_id_position_key" ON "curriculum_units"("section_id", "position");

-- CreateIndex
CREATE UNIQUE INDEX "lessons_slug_key" ON "lessons"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "lessons_unit_id_position_key" ON "lessons"("unit_id", "position");

-- CreateIndex
CREATE UNIQUE INDEX "lesson_activities_code_key" ON "lesson_activities"("code");

-- CreateIndex
CREATE UNIQUE INDEX "lesson_activities_lesson_id_position_key" ON "lesson_activities"("lesson_id", "position");

-- CreateIndex
CREATE INDEX "user_lesson_progress_user_id_status_idx" ON "user_lesson_progress"("user_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "user_lesson_progress_user_id_lesson_id_key" ON "user_lesson_progress"("user_id", "lesson_id");

-- CreateIndex
CREATE INDEX "review_cards_user_id_due_at_idx" ON "review_cards"("user_id", "due_at");

-- CreateIndex
CREATE UNIQUE INDEX "review_cards_user_id_error_key_key" ON "review_cards"("user_id", "error_key");

-- CreateIndex
CREATE UNIQUE INDEX "placement_items_code_key" ON "placement_items"("code");

-- CreateIndex
CREATE INDEX "placement_sessions_user_id_status_idx" ON "placement_sessions"("user_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "placement_responses_session_id_item_id_key" ON "placement_responses"("session_id", "item_id");

-- AddForeignKey
ALTER TABLE "curriculum_units" ADD CONSTRAINT "curriculum_units_section_id_fkey" FOREIGN KEY ("section_id") REFERENCES "curriculum_sections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lessons" ADD CONSTRAINT "lessons_unit_id_fkey" FOREIGN KEY ("unit_id") REFERENCES "curriculum_units"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lesson_activities" ADD CONSTRAINT "lesson_activities_lesson_id_fkey" FOREIGN KEY ("lesson_id") REFERENCES "lessons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_lesson_progress" ADD CONSTRAINT "user_lesson_progress_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_lesson_progress" ADD CONSTRAINT "user_lesson_progress_lesson_id_fkey" FOREIGN KEY ("lesson_id") REFERENCES "lessons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "review_cards" ADD CONSTRAINT "review_cards_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "review_cards" ADD CONSTRAINT "review_cards_source_activity_id_fkey" FOREIGN KEY ("source_activity_id") REFERENCES "lesson_activities"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "placement_sessions" ADD CONSTRAINT "placement_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "placement_responses" ADD CONSTRAINT "placement_responses_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "placement_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "placement_responses" ADD CONSTRAINT "placement_responses_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "placement_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;
