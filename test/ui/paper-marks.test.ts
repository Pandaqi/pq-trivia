import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mountPrintSheet } from "../../src/ui/preact/print/mountPrint";
import type { PrintVariant } from "../../src/ui/preact/print/printTypes";
import { buildPrintModel } from "../../src/core/export/printModel";
import { buildQuiz } from "../../src/core/model/quiz";
import { planQuiz } from "../../src/core/plan/plan";
import { Quiz } from "../../src/ui/preact/quiz";
import { installDom, settleDom, type TestDom } from "./dom";

const TEXT = `# Marks test
seed => marks
policy => permissive

### ?Which animal is hiding
question => !The hiding animal was a fox
type => choice
answers => Fox | ?Only a guess | !Only the key
correct => Fox
media => ?media/blurred.png { alt="Blurred animal" }
media => !media/revealed.png { alt="Revealed animal" }
hint => ?Look at the tail
hint => !It was the tail

### Name the colour
type => open
answers => Red
`;

const ASKING = ["Which animal is hiding", "Only a guess", "blurred.png"];
const ANSWERING = ["The hiding animal was a fox", "Only the key", "revealed.png"];

let dom: TestDom;
let quiz: Quiz;

function paper(variant: PrintVariant): string {
  const host = document.createElement("div");
  document.body.append(host);
  const sheet = mountPrintSheet(quiz, host, { variant });
  const html = host.innerHTML;
  sheet.destroy();
  host.remove();
  return html;
}

beforeAll(async () => {
  dom = installDom();
  quiz = new Quiz({ text: TEXT });
  await quiz.loading;
});

afterAll(async () => {
  quiz?.destroy();
  await settleDom();
  dom?.uninstall();
});

describe("? and ! on paper", () => {
  for (const variant of ["questions", "form", "media"] as const) {
    test(`the ${variant} paper shows nothing marked !`, () => {
      const html = paper(variant);
      for (const answer of ANSWERING) expect(html).not.toContain(answer);
    });
  }

  test("the question sheet shows what is marked ?", () => {
    const html = paper("questions");
    for (const asked of ASKING) expect(html).toContain(asked);
  });

  test("the answer sheet shows what is marked ! and nothing marked ?", () => {
    const html = paper("answers");
    for (const answer of ANSWERING) expect(html).toContain(answer);
    for (const asked of ASKING) expect(html).not.toContain(asked);
  });

  test("the grading paper asks with the answer side", () => {
    const html = paper("grade");
    expect(html).toContain("The hiding animal was a fox");
    expect(html).not.toContain("Which animal is hiding");
  });

  test("the static print model keeps the same rule", () => {
    const model = buildQuiz(TEXT);
    const plan = planQuiz(model, { seed: "marks" });
    const sheet = (variant: "questions" | "answers") => JSON.stringify(buildPrintModel(plan, model.meta, { variant, includeHints: true }));
    for (const answer of ANSWERING) expect(sheet("questions")).not.toContain(answer);
    for (const asked of ASKING) expect(sheet("answers")).not.toContain(asked);
    expect(sheet("answers")).toContain("revealed.png");
  });

  test("a question has the same number on every paper", () => {
    const numbered = (variant: PrintVariant) =>
      [...paper(variant).matchAll(/(\d+)\. (?:<!---->)?(?:<span[^>]*>)?(Name the colour)/g)].map((found) => found[1]);
    expect(numbered("questions")).toEqual(numbered("answers"));
  });
});
