-- CreateTable
CREATE TABLE "EvalRun" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "passed" INTEGER NOT NULL,
    "failed" INTEGER NOT NULL,
    "failedCaseNames" TEXT[],

    CONSTRAINT "EvalRun_pkey" PRIMARY KEY ("id")
);
