import type { QuizModel } from "../../src/core/model/quiz";

/** What a quiz asks and pays, without ids or line numbers. */
export function factsOf(quiz: QuizModel): unknown {
  const roundName = new Map(quiz.rounds.map((round) => [round.id, round.name]));
  const pairs = (texts: readonly string[]) =>
    texts.map((text) => text.replace(/ (?:~|@|::) /g, " :: "));
  return {
    title: quiz.meta.title,
    rounds: quiz.rounds.map((round) => round.name),
    questions: quiz.questions.map((q) => ({
      round: roundName.get(q.round ?? ""),
      type: q.type,
      text: q.text.map((v) => `${v.mask}:${v.text}`),
      answers: pairs(q.answers.map((v) => `${v.mask}:${v.text}`)),
      correct: pairs(q.correct.map((v) => v.text)),
      alsoAccept: q.alsoAccept,
      reject: q.reject,
      score: q.score,
      scoring: q.scoring,
      parts: q.parts,
      buckets: q.buckets,
      rows: q.rows,
      targets: q.targets,
      range: q.range,
      unit: q.unit,
      media: q.media.map((m) => m.path),
      hints: q.hints.map((v) => v.text),
      feedback: q.feedback,
      explanation: q.explanation,
      timerMs: q.timerMs,
    })),
  };
}
