/** `QuestionLimit => 10` stops the quiz after ten played questions. */

import { questionMaxScore, QuestionType, type QuestionModel } from "../model/question";
import type { PlannedRound } from "./plan";

const played = (question: QuestionModel): boolean => question.type !== QuestionType.Section;

export function limitQuestions(
  questions: readonly QuestionModel[],
  rounds: readonly PlannedRound[],
  limit: number | null | undefined,
): { questions: readonly QuestionModel[]; rounds: readonly PlannedRound[] } {
  const all = questions.filter(played);
  if (!limit || limit < 1 || limit >= all.length) return { questions, rounds };
  const kept = questions.slice(0, questions.indexOf(all[limit - 1]!) + 1);
  let index = 0;
  const trimmed = rounds.flatMap((round) => {
    const items = kept.slice(index, index + round.count);
    if (!items.some(played)) return [];
    const playable = items.filter(played);
    const next = {
      ...round,
      index,
      count: items.length,
      questionCount: playable.length,
      points: playable.reduce((total, question) => total + questionMaxScore(question), 0),
    };
    index += items.length;
    return [next];
  });
  return { questions: kept, rounds: trimmed };
}
