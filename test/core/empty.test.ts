import { describe, expect, test } from "bun:test";
import { buildQuiz } from "../../src/core/model/quiz";
import { planQuiz } from "../../src/core/plan/plan";

describe("empty quiz", () => {
  test("warns once, with one wording", () => {
    const quiz = buildQuiz(`# Nothing here
`);
    const empty = quiz.diagnostics.filter(
      (diagnostic) => diagnostic.message === "Quiz is empty.",
    );

    expect(empty).toHaveLength(1);
  });

  test("plan buttons come from the Start block", () => {
    const quiz = buildQuiz(`# Gated

### Ready?
type => start
buttons => play

### One
answers => A | B
correct => A
`);

    expect(planQuiz(quiz).buttons).toEqual(["play"]);
  });

  test("a quiz without a Start block has no button gate", () => {
    const quiz = buildQuiz(`### One
answers => A | B
correct => A
`);

    expect(planQuiz(quiz).buttons).toEqual([]);
  });
});
