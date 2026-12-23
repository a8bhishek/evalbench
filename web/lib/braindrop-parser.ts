import { z } from "zod";

const sourceSchema = z.object({
  index: z.number().int().positive(),
  cardId: z.string(),
  cardTitle: z.string(),
  cardType: z.string(),
});

const eventSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("sources"), sources: z.array(sourceSchema) }),
  z.object({ type: z.literal("delta"), text: z.string() }),
  z.object({ type: z.literal("error"), error: z.string() }),
]);

export function parseBrainDropResponse(body: string) {
  let sources: z.infer<typeof sourceSchema>[] | undefined;
  const parts: string[] = [];

  for (const line of body.split("\n")) {
    if (!line.trim()) continue;

    const event = eventSchema.parse(JSON.parse(line));

    if (event.type === "error") {
      throw new Error(event.error);
    }

    if (event.type === "sources") {
      sources = event.sources;
    } else {
      parts.push(event.text);
    }
  }

  const answer = parts.join("");

  if (sources === undefined || !answer.trim()) {
    throw new Error("Incomplete BrainDrop response");
  }

  return { answer, sources };
}
