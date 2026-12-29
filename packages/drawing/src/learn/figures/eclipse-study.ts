// Shared by the web and app versions of the same Learn figure (moved here from both, unchanged).
export function phaseKey(E: number): string {
  if (E < 12 || E > 348) return "learn.aunsi";
  if (Math.abs(E - 180) < 12) return "learn.purnima";
  return E < 180 ? "learn.study.eclipse.shukla_paksha" : "learn.study.eclipse.krishna_paksha";
}
