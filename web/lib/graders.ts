export function hasSource(sources: string[]): boolean {
  return sources.some((source) => source.trim().length > 0);
}

export function gradeExpectedPhrase(
  answer: string,
  expectedPhrase?: string,
): "PASS" | "FAIL" | "NOT_EVALUATED" {
  const expected = expectedPhrase?.trim().toLowerCase();

  if (!expected) {
    return "NOT_EVALUATED";
  }

  const normalizedAnswer = answer.toLowerCase();

  return normalizedAnswer.includes(expected) ? "PASS" : "FAIL";
}
