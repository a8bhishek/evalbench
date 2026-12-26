# EvalBench

EvalBench runs checks and compares results from the Ask feature in BrainDrop, a personal knowledge workspace for Markdown notes and saved links.

The idea is simple: ask the same question before and after a change to BrainDrop. If the first answer cites a returned source and the second drops the citation, EvalBench shows a `PASS → FAIL` regression. The comparison page also shows both answers and their sources.

## Run locally with Docker

You need Bun, Docker, and Docker Compose. From the repository root, start Postgres and Redis, then install the app dependencies:

```bash
docker compose up -d postgres redis
docker compose exec postgres pg_isready -U evalbench -d evalbench
docker compose exec redis redis-cli PING
cd web
bun install --frozen-lockfile
```

Before applying migrations, check that Postgres reports `accepting connections` and Redis replies `PONG`. If either service is still starting, rerun its check from the repository root.

Create `web/.env` with this local database URL:

```dotenv
DATABASE_URL="postgresql://evalbench:evalbench_dev@127.0.0.1:5433/evalbench"
```

From `web/`, apply the migrations and generate the Prisma client:

```bash
bun --env-file=.env --bun run prisma migrate deploy
bun --env-file=.env --bun run prisma generate
```

Open three terminals in `web/`. Run one command in each:

```bash
bun run dev --port 3001
```

```bash
bun --env-file=.env scripts/dispatch-queued-runs.ts
```

```bash
bun --env-file=.env scripts/eval-worker.ts
```

Open `http://localhost:3001`, leave the question blank, and click **Run eval**. The fixed demo works without BrainDrop or an AI key and should show **1 passed and 2 failed**.

## Try a regression

1. Run the fixed demo and copy its run ID.
2. In [`web/lib/demo-eval.ts`](web/lib/demo-eval.ts), temporarily set `sources: []` on the `source-present` case. Restart the worker and run the demo again.
3. Open **Compare runs**. Paste the first ID as the baseline and the second as the new run. **Source present** should show **PASS → FAIL**.
4. Restore the original source and restart the worker.

## Evaluate a BrainDrop answer

Start BrainDrop locally on port `3000`. Sign in with a test account that has a saved note or link you can ask about. In browser DevTools, find the local BrainDrop `session_token` cookie. Treat its value like a password and keep it out of Git.

Stop the demo worker. In the same terminal, from `web/`, enter the token at the hidden Bash prompt and start the worker:

```bash
read -rsp 'Local BrainDrop session token: ' BRAIN_DROP_TOKEN
printf '\n'
BRAIN_DROP_TOKEN="$BRAIN_DROP_TOKEN" bun --env-file=.env scripts/eval-worker.ts
```

Enter a question on the EvalBench home page. When the run finishes, the page shows the answer, sources, and citation grade. Run the exact same question again to compare the two saved answers. After stopping the worker, use `unset BRAIN_DROP_TOKEN` to clear the shell variable.

## Compare a dataset before and after a change

[`web/eval-cases.json`](web/eval-cases.json) contains five saved questions with an expected phrase for each answer. The runner submits them to the same API as the browser and saves a JSON report with each case's run ID, citation grade, and answer-match grade.

With BrainDrop, EvalBench, the dispatcher, and the worker running, save a baseline from `web/`:

```bash
bun scripts/run-dataset.ts eval-cases.json /tmp/evalbench-baseline.json
```

Make one change to BrainDrop, such as editing its answer prompt. Run the same dataset again and compare the reports:

```bash
bun scripts/run-dataset.ts eval-cases.json /tmp/evalbench-candidate.json
bun scripts/compare-reports.ts /tmp/evalbench-baseline.json /tmp/evalbench-candidate.json
```

Use a new filename for each report you want to keep. The runner protects existing reports from being overwritten.

The comparator matches cases by ID and checks that the question and expected phrase stayed the same. A check that goes from `PASS` to `FAIL` is a regression. For example, an answer can keep its citation and still regress if it drops an expected fact.

| Exit code | Meaning |
| --- | --- |
| `0` | The comparison is complete and no check regressed. An existing failure can stay unchanged. |
| `1` | The comparison is complete and at least one check regressed. |
| `2` | At least one case could not be compared because it failed to run, was missing, or used different criteria. |

Answer matching looks for the expected phrase. An answer that expresses the same idea in different words can fail this check.

## Benchmark

I submitted 50 distinct questions about embeddings and AI agents against a local BrainDrop instance. The script sent them sequentially and waited six seconds between runs.

| Metric                                      |                         Observed result |
| ------------------------------------------- | --------------------------------------: |
| Completed runs                              |                          47 of 50 (94%) |
| Citation checks passed among completed runs |                                47 of 47 |
| Execution errors                            | 3 connection resets on `POST /api/runs` |
| End-to-end p95 among completed runs         |                           7.199 seconds |

Latency includes API submission, queue wait, the BrainDrop call, saving the result, and polling. A citation pass means the answer contains at least one citation that matches a returned source index. The benchmark measures citation matching. Assessing whether the source supports the answer would require another grader.

With the local services and BrainDrop worker running, reproduce the benchmark from `web/`:

```bash
bun scripts/benchmark.ts benchmark-questions-full.txt
```

See [ARCHITECTURE.md](ARCHITECTURE.md) for the request flow and what happens when a job fails.
