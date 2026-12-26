import { readFile, writeFile } from "node:fs/promises";
import { setTimeout } from "node:timers/promises";
import { z } from "zod";
import { runQuestion } from "./run-question";

const file = process.argv[2] ?? "eval-cases.json";

const caseList = z
  .array(
    z.object({
      id: z.string().trim().min(1),
      question: z.string().trim().min(3).max(500),
      expectedPhrase: z.string().trim().min(1).max(160),
    }),
  )
  .min(1);

const cases = caseList.parse(JSON.parse(await readFile(file, "utf8")));

const reportPath = process.argv[3];
const results = [];

for (const [index, testCase] of cases.entries()) {
  if (index > 0) await setTimeout(6000);

  try {
    const result = await runQuestion(
      testCase.question,
      testCase.expectedPhrase,
    );
    results.push({
      ...testCase,
      status: "COMPLETED",
      runId: result.id,
      citationPassed: result.citationPassed,
      answerMatch: result.answerMatch,
      latencyMs: result.ms,
    });

    const citation =
      result.citationPassed === null
        ? "Not evaluated"
        : result.citationPassed
          ? "PASS"
          : "FAIL";

    console.log(
      `${testCase.id} | Citation: ${citation} | Answer match: ${result.answerMatch ?? "Not evaluated"} | Run: ${result.id}`,
    );
  } catch (error) {
    results.push({
      ...testCase,
      status: "EXECUTION_ERROR",
      error: error instanceof Error ? error.message : String(error),
    });

    console.error(`${testCase.id} | Execution error`, error);
    process.exitCode = 1;
  }
}

if (reportPath) {
  const report = { createdAt: new Date().toISOString(), results };

  await writeFile(reportPath, JSON.stringify(report, null, 2) + "\n", {
    flag: "wx",
  });

  console.log(`Saved report to ${reportPath}`);
}
