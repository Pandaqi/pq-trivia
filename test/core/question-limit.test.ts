import { describe, expect, test } from "bun:test";
import { buildQuiz } from "../../src/core/model/quiz";
import { planQuiz } from "../../src/core/plan/plan";

const TEXT = `## First
### One
answers => a
### Two
answers => b

## Second
### Three
answers => c
### Four
answers => d

## Third
### Five
answers => e
`;

const titles = (limit: number | null) =>
  planQuiz(buildQuiz(TEXT), { questionLimit: limit }).questions.map((question) => question.text[0]?.text);

describe("question limit", () => {
  test("stops after that many questions, with the round screens that lead to them", () => {
    expect(titles(3)).toEqual(["First", "One", "Two", "Second", "Three"]);
  });

  test("counts only what is played", () => {
    const plan = planQuiz(buildQuiz(TEXT), { questionLimit: 3 });
    expect(plan.total).toBe(3);
    expect(plan.maxScore).toBe(3);
    expect(plan.rounds.map((round) => [round.name, round.index, round.count, round.questionCount, round.points])).toEqual([
      ["First", 0, 3, 2, 2],
      ["Second", 3, 2, 1, 1],
    ]);
  });

  test("no limit, zero or a limit above the length keeps the whole quiz", () => {
    const all = titles(null);
    expect(titles(0)).toEqual(all);
    expect(titles(99)).toEqual(all);
  });
});
