import { setTimeout } from "node:timers/promises";

const baseUrl = "http://localhost:3001";

export async function runQuestion(question: string, expectedPhrase?: string) {
  const startedAt = performance.now();
  const response = await fetch(`${baseUrl}/api/runs`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, expectedPhrase }),
  });

  if (!response.ok) throw new Error(`POST returned ${response.status}`);

  const { id }: { id: string } = await response.json();

  for (let check = 0; check < 90; check++) {
    const status = await fetch(`${baseUrl}/api/runs/${id}`);
    if (!status.ok) throw new Error(`GET returned ${status.status}`);

    const run: {
      status: string;
      passed: number;
      results: {
        citationPassed: boolean | null;
        answerMatch: "PASS" | "FAIL" | "NOT_EVALUATED" | null;
      }[];
    } = await status.json();

    if (run.status === "FAILED") throw new Error(`Run ${id} failed`);

    if (run.status === "COMPLETED") {
      return {
        id,
        passed: run.passed === 1,
        ms: Math.round(performance.now() - startedAt),
        citationPassed: run.results[0]?.citationPassed ?? null,
        answerMatch: run.results[0]?.answerMatch ?? null,
      };
    }

    await setTimeout(1000);
  }

  throw new Error(`Stopped waiting for run ${id}`);
}
