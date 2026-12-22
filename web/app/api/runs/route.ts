import { hasSource } from "@/lib/graders";

const cases = [
  { name: "Source present", sources: ["https://example.com/guide"] },
  { name: "Source missing", sources: [] },
  { name: "Source blank", sources: ["   "] },
];

export function POST() {
  const failedCases = cases.filter((testCase) => !hasSource(testCase.sources));

  return Response.json({
    passed: cases.length - failedCases.length,
    failed: failedCases.length,
    failedCaseNames: failedCases.map((testCase) => testCase.name),
  });
}
