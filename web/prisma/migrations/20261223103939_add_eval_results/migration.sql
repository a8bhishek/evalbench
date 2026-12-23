-- CreateTable
CREATE TABLE "EvalResult" (
    "runId" TEXT NOT NULL,
    "caseKey" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sources" TEXT[],
    "passed" BOOLEAN NOT NULL,

    CONSTRAINT "EvalResult_pkey" PRIMARY KEY ("runId","caseKey")
);

-- AddForeignKey
ALTER TABLE "EvalResult" ADD CONSTRAINT "EvalResult_runId_fkey" FOREIGN KEY ("runId") REFERENCES "EvalRun"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
