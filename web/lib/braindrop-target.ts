import { parseBrainDropResponse } from "./braindrop-parser";

export async function askBrainDrop(question: string, sessionToken: string) {
  const response = await fetch("http://localhost:3000/api/ask", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: `session_token=${sessionToken}`,
    },
    body: JSON.stringify({ question }),
    signal: AbortSignal.timeout(30_000),
    redirect: "error",
  });

  if (!response.ok) {
    throw new Error(`BrainDrop returned HTTP ${response.status}`);
  }

  return parseBrainDropResponse(await response.text());
}
