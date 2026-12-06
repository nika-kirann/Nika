-- CreateEnum
CREATE TYPE "GameMode" AS ENUM ('CLASSIC', 'COUPLE');

-- AlterTable
ALTER TABLE "Game" ADD COLUMN     "mode" "GameMode" NOT NULL DEFAULT 'CLASSIC';

-- AlterTable
ALTER TABLE "Room" ADD COLUMN     "mode" "GameMode" NOT NULL DEFAULT 'CLASSIC';

-- CreateIndex
CREATE INDEX "Game_mode_finishedAt_idx" ON "Game"("mode", "finishedAt");
