import { readFile } from "node:fs/promises";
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

for (const [index, testCase] of cases.entries()) {
  if (index > 0) await setTimeout(6000);

  try {
    const result = await runQuestion(
      testCase.question,
      testCase.expectedPhrase,
    );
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
    console.error(`${testCase.id} | Execution error`, error);
    process.exitCode = 1;
  }
}
