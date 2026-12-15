-- CreateEnum
CREATE TYPE "ArenaGameMode" AS ENUM ('QUIZ', 'SPEAK_REPEAT');

-- AlterTable
ALTER TABLE "arena_rooms" ADD COLUMN "mode" "ArenaGameMode" NOT NULL DEFAULT 'QUIZ';

-- CreateTable
CREATE TABLE "speaking_prompts" (
    "id" UUID NOT NULL,
    "code" VARCHAR(120) NOT NULL,
    "cefr_level" "CefrLevel" NOT NULL,
    "difficulty" DOUBLE PRECISION NOT NULL DEFAULT 1,
    "topic" VARCHAR(120) NOT NULL,
    "topic_es" VARCHAR(160) NOT NULL,
    "context_speaker" VARCHAR(80) NOT NULL,
    "context_en" TEXT NOT NULL,
    "context_es" TEXT NOT NULL,
    "speaker" VARCHAR(80) NOT NULL,
    "target_en" TEXT NOT NULL,
    "translation_es" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "speaking_prompts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "speaking_arena_stats" (
    "user_id" UUID NOT NULL,
    "total_points" INTEGER NOT NULL DEFAULT 0,
    "games_played" INTEGER NOT NULL DEFAULT 0,
    "wins" INTEGER NOT NULL DEFAULT 0,
    "podiums" INTEGER NOT NULL DEFAULT 0,
    "best_score" INTEGER NOT NULL DEFAULT 0,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "speaking_arena_stats_pkey" PRIMARY KEY ("user_id")
);

-- CreateIndex
CREATE INDEX "arena_rooms_mode_status_is_public_idx" ON "arena_rooms"("mode", "status", "is_public");

-- CreateIndex
CREATE UNIQUE INDEX "speaking_prompts_code_key" ON "speaking_prompts"("code");

-- CreateIndex
CREATE INDEX "speaking_prompts_cefr_level_is_active_idx" ON "speaking_prompts"("cefr_level", "is_active");

-- CreateIndex
CREATE INDEX "speaking_arena_stats_total_points_idx" ON "speaking_arena_stats"("total_points" DESC);

-- AddForeignKey
ALTER TABLE "speaking_arena_stats" ADD CONSTRAINT "speaking_arena_stats_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
