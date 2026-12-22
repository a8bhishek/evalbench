import { prisma } from "@/lib/db";

export async function POST() {
  const run = await prisma.evalRun.create({
    data: {
      status: "QUEUED",
      passed: 0,
      failed: 0,
      failedCaseNames: [],
    },
  });

  return Response.json({ id: run.id, status: run.status }, { status: 202 });
}
