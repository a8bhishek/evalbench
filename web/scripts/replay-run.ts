import { prisma } from "@/lib/db";

const originalId = process.argv[2];

try {
  if (!originalId) {
    throw new Error("Usage: bun scripts/replay-run.ts <failed-run-id>");
  }

  const original = await prisma.evalRun.findUnique({
    where: { id: originalId },
  });

  if (original?.status !== "FAILED") {
    throw new Error("Only a saved FAILED run can be replayed.");
  }

  await prisma.evalRun.createMany({
    data: [
      {
        replayOfId: originalId,
        status: "QUEUED",
        passed: 0,
        failed: 0,
        failedCaseNames: [],
        question: original.question,
        expectedPhrase: original.expectedPhrase,
      },
    ],
    skipDuplicates: true,
  });

  const replay = await prisma.evalRun.findUniqueOrThrow({
    where: { replayOfId: originalId },
  });

  console.log(`Replay run ID: ${replay.id}`);
} finally {
  await prisma.$disconnect();
}
