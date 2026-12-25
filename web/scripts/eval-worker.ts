import { Worker } from "bullmq";
import { prisma } from "@/lib/db";
import { gradeDemoCases } from "@/lib/demo-eval";
import { gradeBrainDropQuestion } from "@/lib/braindrop-eval";

const worker = new Worker<{ runId: string }>(
  "eval-runs",
  async (job) => {
    const { runId } = job.data;
    const run = await prisma.evalRun.findUnique({ where: { id: runId } });

    if (!run) {
      throw new Error(`Run ${runId} not found`);
    }

    if (run.status === "COMPLETED") {
      console.log(`Skipping completed run ${runId}`);
      return;
    }
    console.log(`Run ${runId}, attempt ${job.attemptsMade + 1}`);

    const { summary, results } = run.question
      ? await gradeBrainDropQuestion(
          run.question,
          run.expectedPhrase ?? undefined,
        )
      : gradeDemoCases();

    await prisma.$transaction(async (tx) => {
      const updated = await tx.evalRun.updateMany({
        where: { id: runId, status: "QUEUED" },
        data: { ...summary, status: "COMPLETED" },
      });
      if (updated.count === 0) {
        return;
      }

      await tx.evalResult.createMany({
        data: results.map((result) => ({ ...result, runId })),
      });
    });
  },
  { connection: { host: "127.0.0.1", port: 6380 }, concurrency: 1 },
);

worker.on("failed", (job, error) => console.error(job?.id, error.message));
worker.on("error", (error) => console.error(error.message));
console.log("Eval worker waiting for jobs");
