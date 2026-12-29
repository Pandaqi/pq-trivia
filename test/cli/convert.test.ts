/** Old files become the family form and keep every question, answer and score. */

import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildQuiz } from "../../src/core/model/quiz";
import { convert } from "../../tools/convert/convert";
import { factsOf } from "../helpers/facts";

const DIR = join(import.meta.dir, "../fixtures/convert");
const expected = JSON.parse(readFileSync(join(DIR, "expected.json"), "utf8")) as Record<string, unknown>;

describe("convert", () => {
  for (const [name, facts] of Object.entries(expected)) {
    test(name, () => {
      const made = convert(readFileSync(join(DIR, `${name}.trivia`), "utf8"));
      expect(made).not.toMatch(/^(Question|Answers|Title) =>/m);
      const quiz = buildQuiz(made);
      expect(quiz.diagnostics.filter((d) => d.severity === "error")).toEqual([]);
      expect(JSON.parse(JSON.stringify(factsOf(quiz)))).toEqual(facts);
    });
  }
});

describe("convert: a gap that had options to pick from", () => {
  const typesOf = (old: string) => buildQuiz(convert(old)).questions.map((q) => String(q.type));

  test("stays a choice, so the options stay on screen", () => {
    expect(typesOf("### Pirates came from [blank].\nAnswers => England | Spain\n")).toEqual(["choice"]);
  });

  test("with one answer it stays a gap to fill in, and a named type is kept", () => {
    expect(typesOf("### A [blank].\nAnswers => ship\n")).toEqual(["cloze"]);
    expect(typesOf("### [blank] [blank]\nType => List\nAnswers => a | b\n")).toEqual(["list"]);
  });
});
