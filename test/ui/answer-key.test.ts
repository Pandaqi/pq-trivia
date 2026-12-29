import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mountPrintSheet } from "../../src/ui/preact/print/mountPrint";
import type { PrintVariant } from "../../src/ui/preact/print/printTypes";
import { Quiz } from "../../src/ui/preact/quiz";
import { installDom, settleDom, type TestDom } from "./dom";

const TEXT = `# Key test
seed => key

## Seas

### How deep is the sea
type => choice
answers => Shallowish | Deeper | Deepest of all
correct => Deeper
points => 2

### Name the captain
type => open
answers => Hook
`;

let dom: TestDom;
let quiz: Quiz;

function paper(variant: PrintVariant): HTMLElement {
  const host = document.createElement("div");
  document.body.append(host);
  mountPrintSheet(quiz, host, { variant });
  return host;
}

const rows = (sheet: HTMLElement) => [...sheet.querySelectorAll(".pq-key tbody tr")].map((row) => [...row.querySelectorAll("td")].map((cell) => cell.textContent));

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

describe("the answer sheet of a sold quiz", () => {
  test("has its title, the round, and per question only the number, the answer and the points", () => {
    const sheet = paper("key");
    expect(sheet.querySelector("h1")!.textContent).toBe("Answer Sheet");
    expect(sheet.textContent).toContain("Key test");
    expect(sheet.querySelector("caption")!.textContent).toBe("Seas");
    expect(rows(sheet)).toEqual([["1.", "ABC", "2★"], ["2.", "Hook", "1★"]]);
    for (const absent of ["How deep", "Name the captain", "Shallowish"]) expect(sheet.textContent).not.toContain(absent);
  });

  test("marks the letter that the question sheet gives the right answer", () => {
    const asked = [...paper("questions").querySelectorAll(".pq-answer-text")].map((item) => item.textContent);
    expect(paper("key").querySelector(".pq-key-right")!.textContent).toBe("ABC"[asked.indexOf("Deeper")]!);
  });

  test("follows the order on the question sheet when the answers are shuffled", async () => {
    const shuffled = new Quiz({ text: TEXT.replace("type => choice", "type => choice\nanswers-order => shuffle").replace("### How deep", "### How very deep") });
    await shuffled.loading;
    const host = (variant: PrintVariant) => {
      const element = document.createElement("div");
      document.body.append(element);
      mountPrintSheet(shuffled, element, { variant });
      return element;
    };
    const asked = [...host("questions").querySelectorAll(".pq-answer-text")].map((item) => item.textContent);
    const right = "ABC"[asked.indexOf("Deeper")]!;
    expect(asked.indexOf("Deeper")).not.toBe(1);
    expect(host("key").querySelector(".pq-key-right")!.textContent).toBe(right);
    expect(host("grade").querySelector(".pq-grade-correct")!.textContent).toContain(`(${right})`);
    shuffled.destroy();
  });

  test("the answer form is the same table with nothing marked and nothing filled in", () => {
    const form = paper("form");
    expect(form.querySelector("h1")!.textContent).toBe("Answer Form");
    expect(rows(form)).toEqual([["1.", "ABC", "2★"], ["2.", "", "1★"]]);
    expect(form.querySelector(".pq-key-right, .pq-key-other")).toBeNull();
    expect(form.textContent).not.toContain("Hook");
  });

  test("the longer layouts are still there under their own names", () => {
    expect(paper("form-full").textContent).toContain("How deep is the sea");
    expect(paper("grade").textContent).toContain("How deep is the sea");
    expect(paper("answers").textContent).toContain("Shallowish");
  });
});

describe("an answer of several parts", () => {
  test("is a numbered list, as on the sold sheet", async () => {
    const several = new Quiz({ text: "# Parts\n\n### Name the reindeer\ntype => open\nanswers => Dasher | Comet\ncorrect => Dasher | Comet\n" });
    await several.loading;
    const host = document.createElement("div");
    document.body.append(host);
    mountPrintSheet(several, host, { variant: "key" });
    expect([...host.querySelectorAll(".pq-key ol li")].map((item) => item.textContent)).toEqual(["Dasher", "Comet"]);
    several.destroy();
  });
});
