-- CreateTable
CREATE TABLE "cost_centers" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "name_normalized" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cost_centers_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "cost_centers_code_key" ON "cost_centers"("code");
CREATE UNIQUE INDEX "cost_centers_name_normalized_key" ON "cost_centers"("name_normalized");

-- Seed the two cost centers that existed as an enum
INSERT INTO "cost_centers" ("id", "code", "name", "name_normalized", "is_active", "sort_order", "updated_at")
VALUES
  (gen_random_uuid()::text, 'BRICKRED', 'Brickred', 'brickred', true, 1, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'AGYOM',    'Agyom',    'agyom',    true, 2, CURRENT_TIMESTAMP);

-- AlterTable: new FK column, backfilled from the old enum column
ALTER TABLE "requirements" ADD COLUMN "cost_center_id" TEXT;

UPDATE "requirements" r
SET "cost_center_id" = cc."id"
FROM "cost_centers" cc
WHERE r."cost_center"::text = cc."code";

-- Drop the old enum column, its index and type
DROP INDEX IF EXISTS "requirements_cost_center_idx";
ALTER TABLE "requirements" DROP COLUMN "cost_center";
DROP TYPE "CostCenter";

-- CreateIndex
CREATE INDEX "requirements_cost_center_id_idx" ON "requirements"("cost_center_id");

-- AddForeignKey
ALTER TABLE "requirements" ADD CONSTRAINT "requirements_cost_center_id_fkey"
  FOREIGN KEY ("cost_center_id") REFERENCES "cost_centers"("id") ON DELETE SET NULL ON UPDATE CASCADE;
