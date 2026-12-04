-- CreateEnum
CREATE TYPE "CostCenter" AS ENUM ('BRICKRED', 'AGYOM');

-- AlterTable
ALTER TABLE "requirements" ADD COLUMN "cost_center" "CostCenter";

-- CreateIndex
CREATE INDEX "requirements_cost_center_idx" ON "requirements"("cost_center");
