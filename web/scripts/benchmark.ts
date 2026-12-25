import { readFile } from "node:fs/promises";
import { setTimeout } from "node:timers/promises";

const baseUrl = "http://localhost:3001";
const file = process.argv[2] ?? "benchmark-questions.txt";
const questions = (await readFile(file, "utf8"))
  .split("\n")
  .map((line) => line.trim())
  .filter(Boolean);

if (questions.length === 0) {
  throw new Error("Add at least one question to the benchmark file.");
}

async function runQuestion(question: string) {
  const startedAt = performance.now();
  const response = await fetch(`${baseUrl}/api/runs`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question }),
  });

  if (!response.ok) throw new Error(`POST returned ${response.status}`);

  const { id }: { id: string } = await response.json();

  for (let check = 0; check < 90; check++) {
    const status = await fetch(`${baseUrl}/api/runs/${id}`);
    if (!status.ok) throw new Error(`GET returned ${status.status}`);

    const run: { status: string; passed: number } = await status.json();

    if (run.status === "FAILED") throw new Error(`Run ${id} failed`);

    if (run.status === "COMPLETED") {
      return {
        passed: run.passed === 1,
        ms: Math.round(performance.now() - startedAt),
      };
    }

    await setTimeout(1000);
  }

  throw new Error(`Stopped waiting for run ${id}`);
}

const completed: { passed: boolean; ms: number }[] = [];

for (const question of questions) {
  try {
    const result = await runQuestion(question);
    completed.push(result);
    console.log(
      `${result.passed ? "PASS" : "FAIL"} ${result.ms} ms | ${question}`,
    );
  } catch (error) {
    console.error(`Execution error | ${question}`, error);
  }

  await setTimeout(6000);
}

const times = completed.map((result) => result.ms).sort((a, b) => a - b);
const p95 = times.length ? times[Math.ceil(times.length * 0.95) - 1] : null;

console.log({
  requested: questions.length,
  completed: completed.length,
  executionErrors: questions.length - completed.length,
  citationPasses: completed.filter((result) => result.passed).length,
  endToEndP95Ms: p95,
});
