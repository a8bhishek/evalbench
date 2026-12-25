-- CreateEnum
CREATE TYPE "AnswerMatchVerdict" AS ENUM ('PASS', 'FAIL', 'NOT_EVALUATED');

-- AlterTable
ALTER TABLE "EvalResult" ADD COLUMN     "answerMatch" "AnswerMatchVerdict",
ADD COLUMN     "citationPassed" BOOLEAN;

-- AlterTable
ALTER TABLE "EvalRun" ADD COLUMN     "expectedPhrase" TEXT;
