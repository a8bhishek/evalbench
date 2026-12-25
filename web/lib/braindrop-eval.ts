import { askBrainDrop } from "@/lib/braindrop-target";
import { gradeExpectedPhrase } from "@/lib/graders";

export async function gradeBrainDropQuestion(
  question: string,
  expectedPhrase?: string,
) {
  const token = process.env.BRAIN_DROP_TOKEN;
  if (!token) throw new Error("BRAIN_DROP_TOKEN is required");

  const { answer, sources } = await askBrainDrop(question, token);
  const sourceIndexes = new Set(sources.map((source) => source.index));
  const citations = [...answer.matchAll(/\[(\d+)\]/g)];
  const citationPassed = citations.some((match) =>
    sourceIndexes.has(Number(match[1])),
  );
  const answerMatch = gradeExpectedPhrase(answer, expectedPhrase);
  const passed = citationPassed && answerMatch !== "FAIL";
  const name = "BrainDrop answer checks";

  return {
    summary: {
      passed: passed ? 1 : 0,
      failed: passed ? 0 : 1,
      failedCaseNames: passed ? [] : [name],
    },
    results: [
      {
        caseKey: `braindrop:${question}`,
        name,
        answer,
        sources: sources.map(
          (source) => `[${source.index}] ${source.cardTitle}`,
        ),
        citationPassed,
        answerMatch,
        passed,
      },
    ],
  };
}
