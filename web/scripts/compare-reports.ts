import { readFile } from "node:fs/promises";
import { z } from "zod";

const caseFields = {
  id: z.string(),
  question: z.string(),
  expectedPhrase: z.string(),
};

const reportSchema = z.object({
  results: z
    .array(
      z.discriminatedUnion("status", [
        z.object({
          ...caseFields,
          status: z.literal("COMPLETED"),
          citationPassed: z.boolean(),
          answerMatch: z.enum(["PASS", "FAIL"]),
        }),
        z.object({
          ...caseFields,
          status: z.literal("EXECUTION_ERROR"),
          error: z.string(),
        }),
      ]),
    )
    .min(1),
});

async function loadReport(path: string) {
  const report = reportSchema.parse(JSON.parse(await readFile(path, "utf8")));
  const byId = new Map(report.results.map((item) => [item.id, item]));

  if (byId.size !== report.results.length) {
    throw new Error(`Duplicate case IDs in ${path}`);
  }

  return byId;
}

const [baselinePath, candidatePath] = process.argv.slice(2);

if (!baselinePath || !candidatePath) {
  throw new Error(
    "Usage: bun scripts/compare-reports.ts baseline.json candidate.json",
  );
}

const [baseline, candidate] = await Promise.all([
  loadReport(baselinePath),
  loadReport(candidatePath),
]);

const caseIds = new Set([...baseline.keys(), ...candidate.keys()]);
let regressions = 0;
let incomplete = 0;

for (const id of caseIds) {
  const before = baseline.get(id);
  const after = candidate.get(id);

  if (
    !before ||
    !after ||
    before.question !== after.question ||
    before.expectedPhrase !== after.expectedPhrase
  ) {
    console.log(`${id}: missing case or changed criteria`);
    incomplete++;
    continue;
  }

  if (before.status !== "COMPLETED" || after.status !== "COMPLETED") {
    console.log(`${id}: execution error, comparison incomplete`);
    incomplete++;
    continue;
  }

  const checks = [
    ["Citation", before.citationPassed, after.citationPassed],
    [
      "Answer match",
      before.answerMatch === "PASS",
      after.answerMatch === "PASS",
    ],
  ] as const;

  for (const [check, oldPass, newPass] of checks) {
    const beforeGrade = oldPass ? "PASS" : "FAIL";
    const afterGrade = newPass ? "PASS" : "FAIL";
    const change =
      oldPass === newPass
        ? "unchanged"
        : oldPass
          ? "regression"
          : "improvement";

    if (change === "regression") regressions++;
    console.log(`${id} | ${check}: ${beforeGrade} → ${afterGrade} (${change})`);
  }
}

console.log({ regressions, incompleteCases: incomplete });
process.exitCode = incomplete > 0 ? 2 : regressions > 0 ? 1 : 0;
