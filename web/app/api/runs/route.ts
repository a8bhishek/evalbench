import { z } from "zod";
import { prisma } from "@/lib/db";

const runInput = z
  .object({
    question: z.string().trim().min(3).max(500).optional(),
    expectedPhrase: z.string().trim().min(1).max(160).optional(),
  })
  .strict()
  .refine((input) => !input.expectedPhrase || Boolean(input.question), {
    message: "An expected phrase requires a BrainDrop question.",
  });
export async function POST(request: Request) {
  const body = await request.text();
  let input: unknown = {};

  try {
    if (body.trim()) input = JSON.parse(body);
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = runInput.safeParse(input);
  if (!parsed.success) {
    return Response.json({ error: "Invalid run input" }, { status: 400 });
  }
  const run = await prisma.evalRun.create({
    data: {
      question: parsed.data.question,
      expectedPhrase: parsed.data.expectedPhrase,
      status: "QUEUED",
      passed: 0,
      failed: 0,
      failedCaseNames: [],
    },
  });

  return Response.json({ id: run.id, status: run.status }, { status: 202 });
}
