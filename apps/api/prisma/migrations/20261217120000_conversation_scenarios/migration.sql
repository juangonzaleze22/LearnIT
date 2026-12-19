-- CreateEnum
CREATE TYPE "ScenarioCategory" AS ENUM ('GREETINGS', 'DAILY_LIFE', 'SCHOOL', 'FOOD', 'WORK', 'TECHNOLOGY');

-- DropForeignKey
ALTER TABLE "scene_lines" DROP CONSTRAINT "scene_lines_scene_id_fkey";

-- DropForeignKey
ALTER TABLE "scene_terms" DROP CONSTRAINT "scene_terms_line_id_fkey";

-- AlterTable
ALTER TABLE "scene_terms" DROP COLUMN "line_id";

-- AlterTable
ALTER TABLE "series_scenes" DROP COLUMN "embed_validated_at",
DROP COLUMN "end_seconds",
DROP COLUMN "locale",
DROP COLUMN "rights_notes",
DROP COLUMN "rights_status",
DROP COLUMN "series_title",
DROP COLUMN "start_seconds",
DROP COLUMN "youtube_video_id",
ADD COLUMN     "category" "ScenarioCategory" NOT NULL DEFAULT 'GREETINGS';

ALTER TABLE "series_scenes" ALTER COLUMN "category" DROP DEFAULT;

-- DropTable
DROP TABLE "scene_lines";

-- DropEnum
DROP TYPE "SceneRightsStatus";
