import { hasSource } from "@/lib/graders";

const cases = [
  {
    caseKey: "source-present",
    name: "Source present",
    sources: ["https://example.com/guide"],
  },
  { caseKey: "source-missing", name: "Source missing", sources: [] },
  { caseKey: "source-blank", name: "Source blank", sources: ["   "] },
];

export function gradeDemoCases() {
  const results = cases.map((testCase) => ({
    ...testCase,
    passed: hasSource(testCase.sources),
  }));
  const failedCases = results.filter((result) => !result.passed);

  return {
    summary: {
      passed: cases.length - failedCases.length,
      failed: failedCases.length,
      failedCaseNames: failedCases.map((testCase) => testCase.name),
    },
    results,
  };
}
