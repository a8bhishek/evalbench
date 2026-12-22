"use client";

import { useState } from "react";

type RunResult = {
  passed: number;
  failed: number;
  failedCaseNames: string[];
};

export default function Home() {
  const [result, setResult] = useState<RunResult | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");

  async function runEval() {
    setRunning(true);
    setResult(null);
    setError("");

    try {
      const response = await fetch("/api/runs", { method: "POST" });

      if (!response.ok) {
        throw new Error("Run request failed");
      }

      const data: RunResult = await response.json();
      setResult(data);
    } catch {
      setError("Run failed. Try again.");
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
