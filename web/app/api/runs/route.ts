import { hasSource } from "@/lib/graders";
import { prisma } from "@/lib/db";

const cases = [
  { name: "Source present", sources: ["https://example.com/guide"] },
  { name: "Source missing", sources: [] },
  { name: "Source blank", sources: ["   "] },
];

export async function POST() {
  const failedCases = cases.filter((testCase) => !hasSource(testCase.sources));
  const run = await prisma.evalRun.create({
    data: {
      passed: cases.length - failedCases.length,
      failed: failedCases.length,
      failedCaseNames: failedCases.map((testCase) => testCase.name),
    },
  });

  return Response.json(run, { status: 201 });
}
