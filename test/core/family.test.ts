/** The quiz form of Wayward Syntax, read by the one family parser. */

import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gradeQuestion } from "../../src/core/grading/grading";
import { buildQuiz } from "../../src/core/model/quiz";
import { planQuiz } from "../../src/core/plan/plan";
import { ResponseKind } from "../../src/core/session/responses";

const TEXT = `# Small quiz
seed => small
maker => Pandaqi
points => 2
shuffle-questions => no

## First
timer => 10s

### Which one rolls?
answer => A ball
wrong => A box | A book

### Name the [blank] planet.
answers => red
also-accept => rusty
timer => 20s

## Second

### Which are planets?
answers => Mars | Venus | The Moon
correct => Mars | Venus

### Pair them.
answers => France :: Paris | Spain :: Madrid
`;

const quiz = buildQuiz(TEXT);

describe("the family form", () => {
  test("title, rounds and questions", () => {
    expect(quiz.meta.title).toBe("Small quiz");
    expect(quiz.meta.seed).toBe("small");
    expect(quiz.meta.authors).toEqual(["Pandaqi"]);
    expect(quiz.rounds.map((round) => round.name)).toEqual(["First", "Second"]);
    expect(quiz.questions.map((q): string => q.type)).toEqual(["choice", "cloze", "choice", "match"]);
    expect(quiz.diagnostics).toEqual([]);
  });

  test("the short form and the settings of a part", () => {
    const [first, second, third] = quiz.questions;
    expect(first?.correct.map((v) => v.text)).toEqual(["A ball"]);
    expect([first?.timerMs, second?.timerMs, third?.timerMs]).toEqual([10_000, 20_000, null]);
    expect(quiz.questions.map((q) => q.score)).toEqual([2, 2, 2, 2]);
  });

  test("a problem names its line", () => {
    const broken = buildQuiz("# Q\n\n### Pick\nanswres => A | B\n");
    expect(broken.diagnostics[0]?.location?.line).toBe(4);
    expect(broken.diagnostics[0]?.suggestion).toContain("answers");
  });

  test("the old form is no longer read", () => {
    expect(buildQuiz("Question => Old?\nAnswers => A | B\n").questions).toEqual([]);
  });

  test("the example of every type has no problems", () => {
    const text = readFileSync(join(import.meta.dir, "../../examples/every-type/quiz.quiz"), "utf8");
    const all = buildQuiz(text);
    expect(all.diagnostics).toEqual([]);
    expect(new Set(all.questions.map((q) => q.type)).size).toBeGreaterThanOrEqual(15);
  });
});

describe("cloze", () => {
  const cloze = (blank: string) => {
    const [question] = planQuiz(quiz).questions.filter((q) => q.type === "cloze");
    return gradeQuestion(question!, { kind: ResponseKind.Cloze, blanks: [blank] });
  };

  test("every accepted answer counts as right", () => {
    expect(cloze("red").correct).toBe(true);
    expect(cloze("rusty").correct).toBe(true);
    expect(cloze("blue").correct).toBe(false);
  });
});
