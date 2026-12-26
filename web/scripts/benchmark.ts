import { readFile } from "node:fs/promises";
import { setTimeout } from "node:timers/promises";
import { runQuestion } from "./run-question";

const file = process.argv[2] ?? "benchmark-questions.txt";
const questions = (await readFile(file, "utf8"))
  .split("\n")
  .map((line) => line.trim())
  .filter(Boolean);

if (questions.length === 0) {
  throw new Error("Add at least one question to the benchmark file.");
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
