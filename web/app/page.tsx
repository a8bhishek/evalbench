"use client";

import { useState } from "react";

type RunResult = {
  passed: number;
  failed: number;
  failedCaseNames: string[];
  status: "QUEUED" | "RUNNING" | "COMPLETED" | "FAILED";
};

export default function Home() {
  const [result, setResult] = useState<RunResult | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const [runId, setRunId] = useState<string | null>(null);

  async function runEval() {
    setRunning(true);
    setResult(null);
    setError("");
    setRunId(null);

    try {
      const response = await fetch("/api/runs", { method: "POST" });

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

      <button onClick={runEval} disabled={running}>
        {running ? "Running…" : "Run eval"}
      </button>
      {runId && <a href={`/api/runs/${runId}`}>View saved run</a>}

      {error && <p role="alert">{error}</p>}

      {result && (
        <>
          <p>
            {result.passed} passed · {result.failed} failed
          </p>
          <ul>
            {result.failedCaseNames.map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
