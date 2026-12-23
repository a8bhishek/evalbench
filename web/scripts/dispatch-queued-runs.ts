import { setTimeout } from "node:timers/promises";
import { Queue } from "bullmq";
import { prisma } from "@/lib/db";

const queue = new Queue("eval-runs", {
  connection: { host: "127.0.0.1", port: 6380, maxRetriesPerRequest: 1 },
});

queue.on("error", (error) => console.error(error.message));

while (true) {
  try {
    const runs = await prisma.evalRun.findMany({
      where: { status: "QUEUED" },
      select: { id: true },
      orderBy: { createdAt: "asc" },
      take: 50,
    });

    for (const run of runs) {
      const job = await queue.add(
        "grade-run",
        { runId: run.id },
        {
          jobId: run.id,
          attempts: 3,
          backoff: { type: "exponential", delay: 1000 },
        },
      );
      if ((await job.getState()) === "failed") {
        await prisma.evalRun.updateMany({
          where: { id: run.id, status: "QUEUED" },
          data: { status: "FAILED" },
        });
      }
    }
  } catch (error) {
    console.error("Could not dispatch queued runs", error);
  }

  await setTimeout(2000);
}
