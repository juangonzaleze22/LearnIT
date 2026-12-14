-- CreateEnum
CREATE TYPE "ArenaRoomStatus" AS ENUM ('WAITING', 'LIVE', 'CLOSED');

-- CreateEnum
CREATE TYPE "ArenaMatchStatus" AS ENUM ('LIVE', 'FINISHED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "GameQuestionFormat" AS ENUM ('TEXT_MCQ', 'AUDIO_MCQ', 'IMAGE_MCQ', 'TRUE_FALSE', 'WORD_ORDER', 'MATCH_PAIRS');

-- CreateTable
CREATE TABLE "arena_rooms" (
    "id" UUID NOT NULL,
    "code" VARCHAR(8) NOT NULL,
    "host_id" UUID NOT NULL,
    "level" "CefrLevel" NOT NULL,
    "is_public" BOOLEAN NOT NULL DEFAULT true,
    "max_players" INTEGER NOT NULL DEFAULT 8,
    "round_count" INTEGER NOT NULL DEFAULT 10,
    "status" "ArenaRoomStatus" NOT NULL DEFAULT 'WAITING',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "closed_at" TIMESTAMPTZ(3),

    CONSTRAINT "arena_rooms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "arena_matches" (
    "id" UUID NOT NULL,
    "room_id" UUID NOT NULL,
    "index" INTEGER NOT NULL,
    "status" "ArenaMatchStatus" NOT NULL DEFAULT 'LIVE',
    "round_count" INTEGER NOT NULL,
    "plan" JSONB NOT NULL,
    "started_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finished_at" TIMESTAMPTZ(3),

    CONSTRAINT "arena_matches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "arena_participants" (
    "id" UUID NOT NULL,
    "match_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "score" INTEGER NOT NULL DEFAULT 0,
    "correct_answers" INTEGER NOT NULL DEFAULT 0,
    "total_response_ms" INTEGER NOT NULL DEFAULT 0,
    "placement" INTEGER,
    "league_points" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "arena_participants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "arena_stats" (
    "user_id" UUID NOT NULL,
    "total_points" INTEGER NOT NULL DEFAULT 0,
    "games_played" INTEGER NOT NULL DEFAULT 0,
    "wins" INTEGER NOT NULL DEFAULT 0,
    "podiums" INTEGER NOT NULL DEFAULT 0,
    "best_score" INTEGER NOT NULL DEFAULT 0,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "arena_stats_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "game_questions" (
    "id" UUID NOT NULL,
    "code" VARCHAR(120) NOT NULL,
    "format" "GameQuestionFormat" NOT NULL,
    "cefr_level" "CefrLevel" NOT NULL,
    "difficulty" DOUBLE PRECISION NOT NULL DEFAULT 1,
    "content" JSONB NOT NULL,
    "correct_answer" JSONB NOT NULL,
    "explanation" VARCHAR(500) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "source_activity_id" VARCHAR(120),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "game_questions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "arena_rooms_code_key" ON "arena_rooms"("code");

-- CreateIndex
CREATE INDEX "arena_rooms_status_is_public_idx" ON "arena_rooms"("status", "is_public");

-- CreateIndex
CREATE INDEX "arena_rooms_created_at_idx" ON "arena_rooms"("created_at");

-- CreateIndex
CREATE INDEX "arena_matches_status_started_at_idx" ON "arena_matches"("status", "started_at");

-- CreateIndex
CREATE UNIQUE INDEX "arena_matches_room_id_index_key" ON "arena_matches"("room_id", "index");

-- CreateIndex
CREATE INDEX "arena_participants_user_id_placement_idx" ON "arena_participants"("user_id", "placement");

-- CreateIndex
CREATE UNIQUE INDEX "arena_participants_match_id_user_id_key" ON "arena_participants"("match_id", "user_id");

-- CreateIndex
CREATE INDEX "arena_stats_total_points_idx" ON "arena_stats"("total_points" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "game_questions_code_key" ON "game_questions"("code");

-- CreateIndex
CREATE INDEX "game_questions_cefr_level_format_is_active_idx" ON "game_questions"("cefr_level", "format", "is_active");

-- CreateIndex
CREATE INDEX "game_questions_format_is_active_idx" ON "game_questions"("format", "is_active");

-- AddForeignKey
ALTER TABLE "arena_rooms" ADD CONSTRAINT "arena_rooms_host_id_fkey" FOREIGN KEY ("host_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "arena_matches" ADD CONSTRAINT "arena_matches_room_id_fkey" FOREIGN KEY ("room_id") REFERENCES "arena_rooms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "arena_participants" ADD CONSTRAINT "arena_participants_match_id_fkey" FOREIGN KEY ("match_id") REFERENCES "arena_matches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "arena_participants" ADD CONSTRAINT "arena_participants_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "arena_stats" ADD CONSTRAINT "arena_stats_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
