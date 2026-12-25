"use client";

import { useState } from "react";
import Link from "next/link";

type RunResult = {
  passed: number;
  failed: number;
  failedCaseNames: string[];
  status: "QUEUED" | "RUNNING" | "COMPLETED" | "FAILED";
  results: {
    caseKey: string;
    name: string;
    answer: string | null;
    sources: string[];
    passed: boolean;
    citationPassed: boolean | null;
    answerMatch: "PASS" | "FAIL" | "NOT_EVALUATED" | null;
  }[];
};

export default function Home() {
  const [result, setResult] = useState<RunResult | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const [runId, setRunId] = useState<string | null>(null);
  const [question, setQuestion] = useState("");
  const [expectedPhrase, setExpectedPhrase] = useState("");

  async function runEval() {
    setRunning(true);
    setResult(null);
    setError("");
    setRunId(null);

    try {
      const trimmedQuestion = question.trim();
      const trimmedPhrase = expectedPhrase.trim();

      const response = await fetch("/api/runs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          trimmedQuestion
            ? {
                question: trimmedQuestion,
                expectedPhrase: trimmedPhrase || undefined,
              }
            : {},
        ),
      });

      if (!response.ok) {
        throw new Error("Could not start the run.");
      }

      const { id }: { id: string } = await response.json();
      setRunId(id);
      for (let check = 0; check < 30; check++) {
        const statusResponse = await fetch(`/api/runs/${id}`);

        if (!statusResponse.ok) {
          throw new Error("Could not read the run status.");
        }

        const run: RunResult = await statusResponse.json();
        console.log(run);

        if (run.status === "COMPLETED") {
          setResult(run);
          return;
        }

        if (run.status === "FAILED") {
          throw new Error("The worker could not complete the run.");
        }

        await new Promise<void>((resolve) => setTimeout(resolve, 1000));
      }

      setError("Still waiting. Open the saved run below to check again.");
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Something went wrong.",
      );
    } finally {
      setRunning(false);
    }
  }

  return (
    <main>
      <h1>EvalBench</h1>
      <label>
        BrainDrop question
        <input
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          maxLength={500}
          disabled={running}
        />
      </label>
      <label>
        Expected phrase (optional)
        <input
          value={expectedPhrase}
          onChange={(event) => setExpectedPhrase(event.target.value)}
          maxLength={160}
          disabled={running || !question.trim()}
        />
      </label>
      <p>Leave blank to run the demo.</p>

      <button onClick={runEval} disabled={running}>
        {running ? "Running…" : "Run eval"}
      </button>
      {runId && <a href={`/api/runs/${runId}`}>View saved run</a>}

      {result && runId && (
        <p>
          Run ID <code>{runId}</code>
          {" · "}
          <Link href="/compare">Compare runs</Link>
        </p>
      )}

      {error && <p role="alert">{error}</p>}

      {result && (
        <>
          <p>
            {result.passed} passed · {result.failed} failed
          </p>
          {result.results.map((item) => (
            <article key={item.caseKey}>
              <h2>
                {item.name} · {item.passed ? "PASS" : "FAIL"}
              </h2>

              {item.citationPassed !== null && (
                <p>Citation: {item.citationPassed ? "PASS" : "FAIL"}</p>
              )}

              {item.answerMatch !== null && (
                <p>
                  Answer match:{" "}
                  {item.answerMatch === "NOT_EVALUATED"
                    ? "Not evaluated"
                    : item.answerMatch}
                </p>
              )}

              {item.answer && <p>{item.answer}</p>}

              {item.sources.length > 0 && (
                <ul>
                  {item.sources.map((source, index) => (
                    <li key={index}>{source.trim() || "(blank source)"}</li>
                  ))}
                </ul>
              )}
            </article>
          ))}
        </>
      )}
    </main>
  );
}
