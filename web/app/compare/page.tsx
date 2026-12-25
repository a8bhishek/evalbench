"use client";

import { useState, type FormEvent } from "react";

type CaseResult = {
  caseKey: string;
  name: string;
  passed: boolean;
  answer: string | null;
  sources: string[];
};

type SavedRun = {
  status: "QUEUED" | "RUNNING" | "COMPLETED" | "FAILED";
  results: CaseResult[];
};

type ComparisonRow = {
  caseKey: string;
  name: string;
  before: string;
  after: string;
  change: string;
  beforeCase?: CaseResult;
  afterCase?: CaseResult;
};

async function loadRun(id: string): Promise<SavedRun> {
  const response = await fetch(`/api/runs/${encodeURIComponent(id)}`);

  if (!response.ok) {
    throw new Error(`Could not load run ${id}.`);
  }

  const run: SavedRun = await response.json();

  if (run.status !== "COMPLETED" || run.results.length === 0) {
    throw new Error(
      `Run ${id} needs to be completed and have saved case results.`,
    );
  }

  return run;
}

function compareRuns(
  before: CaseResult[],
  after: CaseResult[],
): ComparisonRow[] {
  const beforeByKey = new Map(before.map((item) => [item.caseKey, item]));
  const afterByKey = new Map(after.map((item) => [item.caseKey, item]));
  const keys = [
    ...new Set([...beforeByKey.keys(), ...afterByKey.keys()]),
  ].sort();

  return keys.map((caseKey) => {
    const oldCase = beforeByKey.get(caseKey);
    const newCase = afterByKey.get(caseKey);
    const details = { beforeCase: oldCase, afterCase: newCase };

    if (!oldCase && newCase) {
      return {
        ...details,
        caseKey,
        name: newCase.name,
        before: "—",
        after: grade(newCase),
        change: "Added",
      };
    }

    if (oldCase && !newCase) {
      return {
        ...details,
        caseKey,
        name: oldCase.name,
        before: grade(oldCase),
        after: "—",
        change: "Removed",
      };
    }

    if (!oldCase || !newCase) {
      throw new Error(`Could not compare case ${caseKey}.`);
    }

    let change = "Unchanged";
    if (oldCase.passed !== newCase.passed) {
      change = oldCase.passed ? "Regression" : "Improvement";
    }

    return {
      ...details,
      caseKey,
      name: newCase.name,
      before: grade(oldCase),
      after: grade(newCase),
      change,
    };
  });
}

function grade(result: CaseResult): string {
  return result.passed ? "PASS" : "FAIL";
}

function AnswerDetails({ result }: { result?: CaseResult }) {
  if (!result) return null;

  return (
    <>
      {result.answer && <p>{result.answer}</p>}
      {result.sources.length > 0 && (
        <ul>
          {result.sources.map((source, index) => (
            <li key={index}>{source.trim() || "(blank source)"}</li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function ComparePage() {
  const [rows, setRows] = useState<ComparisonRow[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function compare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = new FormData(event.currentTarget);
    const beforeId = String(form.get("before") ?? "").trim();
    const afterId = String(form.get("after") ?? "").trim();

    setError("");
    setRows([]);

    if (!beforeId || !afterId || beforeId === afterId) {
      setError("Enter two different run IDs.");
      return;
    }

    setLoading(true);

    try {
      const [before, after] = await Promise.all([
        loadRun(beforeId),
        loadRun(afterId),
      ]);
      setRows(compareRuns(before.results, after.results));
    } catch (error) {
      setError(error instanceof Error ? error.message : "Comparison failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main>
      <h1>Compare runs</h1>

      <form onSubmit={compare}>
        <label>
          Baseline run ID
          <input name="before" required />
        </label>
        <label>
          New run ID
          <input name="after" required />
        </label>
        <button disabled={loading}>{loading ? "Comparing…" : "Compare"}</button>
      </form>

      {error && <p role="alert">{error}</p>}

      {rows.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Case</th>
              <th>Baseline</th>
              <th>New run</th>
              <th>Change</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.caseKey}>
                <th scope="row">{row.name}</th>
                <td>
                  <strong>{row.before}</strong>
                  <AnswerDetails result={row.beforeCase} />
                </td>
                <td>
                  <strong>{row.after}</strong>
                  <AnswerDetails result={row.afterCase} />
                </td>
                <td>{row.change}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}
