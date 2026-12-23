/*
  Warnings:

  - A unique constraint covering the columns `[replayOfId]` on the table `EvalRun` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "EvalRun" ADD COLUMN     "replayOfId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "EvalRun_replayOfId_key" ON "EvalRun"("replayOfId");

-- AddForeignKey
ALTER TABLE "EvalRun" ADD CONSTRAINT "EvalRun_replayOfId_fkey" FOREIGN KEY ("replayOfId") REFERENCES "EvalRun"("id") ON DELETE SET NULL ON UPDATE CASCADE;
