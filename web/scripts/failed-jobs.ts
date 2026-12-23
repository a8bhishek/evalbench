import { Queue } from "bullmq";

const queue = new Queue<{ runId: string }>("eval-runs", {
  connection: { host: "127.0.0.1", port: 6380 },
});

try {
  const jobs = await queue.getFailed(0, 9);

  console.table(
    jobs.map((job) => ({
      runId: job.data.runId,
      attempts: job.attemptsMade,
      reason: job.failedReason,
    })),
  );
} finally {
  await queue.close();
}
