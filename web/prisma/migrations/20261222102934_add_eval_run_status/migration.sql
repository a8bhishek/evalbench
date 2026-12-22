-- CreateEnum
CREATE TYPE "EvalRunStatus" AS ENUM ('QUEUED', 'RUNNING', 'COMPLETED', 'FAILED');

-- AlterTable
ALTER TABLE "EvalRun" ADD COLUMN     "status" "EvalRunStatus" NOT NULL DEFAULT 'COMPLETED';
