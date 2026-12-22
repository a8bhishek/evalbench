export function hasSource(sources: string[]): boolean {
  return sources.some((source) => source.trim().length > 0);
}
