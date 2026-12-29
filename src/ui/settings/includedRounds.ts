import type { Quiz } from "../../core/session/quiz";

/** Which rounds are still in, by id. */
export function includedRounds(quiz: Quiz): Record<string, boolean> {
  const hidden = new Set(
    (quiz.config.filterSections ?? []).map((entry) => entry.toLowerCase()),
  );
  const out: Record<string, boolean> = {};
  for (const round of quiz.rounds()) {
    out[round.id] =
      !hidden.has(round.name.toLowerCase()) &&
      !hidden.has(round.id.toLowerCase());
  }
  return out;
}
