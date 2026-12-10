-- CreateEnum
CREATE TYPE "SceneRightsStatus" AS ENUM ('DRAFT', 'REVIEW', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "ScenePracticeStatus" AS ENUM ('ACTIVE', 'COMPLETED', 'ABANDONED');

-- CreateTable
CREATE TABLE "series_scenes" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(100) NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "series_title" VARCHAR(160) NOT NULL,
    "youtube_video_id" VARCHAR(20) NOT NULL,
    "start_seconds" INTEGER NOT NULL,
    "end_seconds" INTEGER NOT NULL,
    "cefr_min" "CefrLevel" NOT NULL,
    "cefr_max" "CefrLevel" NOT NULL,
    "locale" VARCHAR(10) NOT NULL DEFAULT 'en-US',
    "context_es" TEXT NOT NULL,
    "agent_name" VARCHAR(60) NOT NULL DEFAULT 'Maya',
    "agent_role" VARCHAR(160) NOT NULL,
    "opening_line" TEXT NOT NULL,
    "learning_goals" JSONB NOT NULL,
    "rights_status" "SceneRightsStatus" NOT NULL DEFAULT 'DRAFT',
    "rights_notes" TEXT,
    "embed_validated_at" TIMESTAMPTZ(3),
    "is_published" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "series_scenes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scene_lines" (
    "id" UUID NOT NULL,
    "scene_id" UUID NOT NULL,
    "speaker" VARCHAR(80) NOT NULL,
    "text" TEXT NOT NULL,
    "translation_es" TEXT NOT NULL,
    "start_ms" INTEGER NOT NULL,
    "end_ms" INTEGER NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "scene_lines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scene_terms" (
    "id" UUID NOT NULL,
    "scene_id" UUID NOT NULL,
    "line_id" UUID,
    "term" VARCHAR(100) NOT NULL,
    "translation_es" VARCHAR(240) NOT NULL,
    "ipa" VARCHAR(160),
    "note_es" VARCHAR(400),
    "position" INTEGER NOT NULL,

    CONSTRAINT "scene_terms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scene_practice_sessions" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "scene_id" UUID NOT NULL,
    "status" "ScenePracticeStatus" NOT NULL DEFAULT 'ACTIVE',
    "started_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ended_at" TIMESTAMPTZ(3),

    CONSTRAINT "scene_practice_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scene_practice_turns" (
    "id" UUID NOT NULL,
    "session_id" UUID NOT NULL,
    "sequence" INTEGER NOT NULL,
    "user_transcript" TEXT NOT NULL,
    "agent_reply" TEXT NOT NULL,
    "feedback" JSONB NOT NULL,
    "word_timestamps" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "scene_practice_turns_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "saved_words" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "scene_id" UUID,
    "term" VARCHAR(100) NOT NULL,
    "normalized_term" VARCHAR(100) NOT NULL,
    "translation_es" VARCHAR(240) NOT NULL,
    "ipa" VARCHAR(160),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "saved_words_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "series_scenes_slug_key" ON "series_scenes"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "scene_lines_scene_id_position_key" ON "scene_lines"("scene_id", "position");

-- CreateIndex
CREATE UNIQUE INDEX "scene_terms_scene_id_term_key" ON "scene_terms"("scene_id", "term");

-- CreateIndex
CREATE INDEX "scene_practice_sessions_user_id_status_idx" ON "scene_practice_sessions"("user_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "scene_practice_turns_session_id_sequence_key" ON "scene_practice_turns"("session_id", "sequence");

-- CreateIndex
CREATE INDEX "saved_words_user_id_created_at_idx" ON "saved_words"("user_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "saved_words_user_id_normalized_term_key" ON "saved_words"("user_id", "normalized_term");

-- AddForeignKey
ALTER TABLE "scene_lines" ADD CONSTRAINT "scene_lines_scene_id_fkey" FOREIGN KEY ("scene_id") REFERENCES "series_scenes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scene_terms" ADD CONSTRAINT "scene_terms_scene_id_fkey" FOREIGN KEY ("scene_id") REFERENCES "series_scenes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scene_terms" ADD CONSTRAINT "scene_terms_line_id_fkey" FOREIGN KEY ("line_id") REFERENCES "scene_lines"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scene_practice_sessions" ADD CONSTRAINT "scene_practice_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scene_practice_sessions" ADD CONSTRAINT "scene_practice_sessions_scene_id_fkey" FOREIGN KEY ("scene_id") REFERENCES "series_scenes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scene_practice_turns" ADD CONSTRAINT "scene_practice_turns_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "scene_practice_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saved_words" ADD CONSTRAINT "saved_words_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saved_words" ADD CONSTRAINT "saved_words_scene_id_fkey" FOREIGN KEY ("scene_id") REFERENCES "series_scenes"("id") ON DELETE SET NULL ON UPDATE CASCADE;
