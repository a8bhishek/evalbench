# EvalBench architecture

BrainDrop is a personal knowledge workspace for Markdown notes and saved web links. Its Ask feature uses the user's saved material to answer questions. EvalBench calls that feature as an evaluation target and keeps the results for comparison.

## From a click to a result

```text
Browser → POST /api/runs → Postgres saves the run as QUEUED
                                  ↓
                         Dispatcher finds the pending run
                                  ↓
                         BullMQ job in Redis carries { runId }
                                  ↓
                         Worker fetches and grades the answer
                                  ↓
                         Postgres saves the results and final status

Browser → GET /api/runs/:id → reads status and results from Postgres
```

The API stores the run and returns `202 Accepted` with its ID. An empty question runs the fixed demo. When a question is supplied, the worker reads it from Postgres and sends it to BrainDrop's `/api/ask` endpoint.

BrainDrop sends sources and answer fragments as newline-delimited JSON. The parser joins the fragments. The grader checks whether a citation such as `[1]` matches a returned source index. The worker saves the summary, case results, and `COMPLETED` status in one Postgres transaction. If saving the case results fails, the status update rolls back with it.

## Why Postgres and Redis?

Postgres holds the saved question, answer, sources, grades, and run status. BullMQ uses Redis to coordinate the work. There is one job per run, and the worker processes one job at a time.

Saving the run first gives the dispatcher a record it can find after a Redis outage. The dispatcher reuses the run ID as the job ID, so repeated scans skip creating a second job while that ID is still in BullMQ. A separate worker can continue after the browser closes and can retry a failed job with a delay.

## Failures and replay

- **Temporary failure.** BullMQ allows three attempts total. The two retry delays are about one and two seconds.
- **Attempts exhausted.** BullMQ retains the failed job. The dispatcher sees its final state and marks the Postgres run `FAILED`.
- **Job delivered again after the result was saved.** The worker skips the run if Postgres already shows `COMPLETED`.
- **Manual replay.** The replay script copies the question into a new queued run and links it to the failed run. Running the replay command twice for the same failed run returns the same replay ID.

From `web/`, use `bun scripts/failed-jobs.ts` to inspect failures and `bun --env-file=.env scripts/replay-run.ts RUN_ID` to replay one.

`COMPLETED` means grading finished. Individual checks can still fail. `FAILED` means the worker could not finish grading.

## Comparing runs

The compare page reads two saved runs and matches their results by `caseKey`. BrainDrop case keys include the exact question text. For a before-and-after test, keep the question and grader the same, then run once before the BrainDrop change and once after it. The page shows regressions, improvements, and the saved answers and sources.

## Local setup and limits

Docker Compose starts Postgres and Redis. The web app, dispatcher, and worker run as separate Bun processes. The BrainDrop adapter connects to a local test session. A hosted setup would need access control on the run API and a dedicated credential for the worker.

The saved inputs and results make comparisons possible today. Prompt versioning, dataset upload, per-question jobs, AI judging, CI gates, and signed webhooks remain future work.

See the [README benchmark](README.md#benchmark) for the measured 50-question run.
