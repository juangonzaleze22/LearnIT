-- AlterTable
ALTER TABLE "curriculum_units" ADD COLUMN "category" VARCHAR(40),
ADD COLUMN "icon" VARCHAR(120);

-- CreateIndex
CREATE INDEX "curriculum_units_category_idx" ON "curriculum_units"("category");
