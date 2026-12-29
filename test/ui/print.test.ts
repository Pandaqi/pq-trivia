/**
 * Every structured question keeps its content on paper.
 *
 * These are the same shapes the read-aloud player shows. A print sheet that
 * only says "put these in order" is a sheet with no options.
 */

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import {
  mountPrintSheet,
  type MountedPrintSheet,
} from "../../src/ui/preact/print/mountPrint";
import { ScreenKind } from "../../src/core/session/viewModel";
import { Quiz } from "../../src/ui/preact/quiz";
import { installDom, settleDom, type TestDom } from "./dom";

const TEXT = `# Print options test
seed => print-options
policy => permissive

### Mark the claims.
type => matrix
answers => True | False
correct => True | False
rows => The sky is blue | Water is dry
media => map.png { alt="A matrix of claims" }

### Label the door.
type => diagram
answers => Handle | Hinge
correct => Handle :: Handle spot | Hinge :: Hinge spot
targets => Handle spot @ 30,50 | Hinge spot @ 70,50
media => map.png { alt="A diagram of a door" }

### Put the fruit and veg away.
type => classification
answers => Apple | Carrot
correct => Apple :: Fruit | Carrot :: Vegetable
buckets => Fruit | Vegetable
media => map.png { alt="A fruit and vegetable diagram" }

### Which one is not a planet?
type => odd-one-out
answers => Mars | Venus | Pluto
correct => Pluto
media => map.png { alt="A diagram of the planets" }

### Rank these.
type => rank
answers => One | Two | Three
media => map.png { alt="A ranking diagram" }

### Sort these.
type => sort
answers => Ant | Dog | Whale
media => map.png { alt="A sorting diagram" }

### Name the band and the singer.
type => parts
answers => The Beatles
answers => Paul McCartney
parts => open :: Band :: 2 | open :: Singer :: 1
media => map.png { alt="A band diagram" }

### Pick a colour.
type => choice
answers => Red | Green | Blue
correct => Green
answers-order => shuffle
`;

let dom: TestDom;
let quiz: Quiz;
let sheet: MountedPrintSheet;

function pageFor(title: string): Element {
  const page = [...document.querySelectorAll(".pq-print-question")].find(
    (element) => element.textContent?.includes(title) === true,
  );
  if (page === undefined) {
    throw new Error(`the print page is missing: ${title}`);
  }
  return page;
}

beforeAll(async () => {
  dom = installDom();
  quiz = new Quiz({ text: TEXT });
  await quiz.loading;
  const host = document.createElement("div");
  document.body.append(host);
  sheet = mountPrintSheet(quiz, host);
});

afterAll(async () => {
  sheet?.destroy();
  quiz?.destroy();
  await settleDom();
  dom?.uninstall();
});

describe("print options", () => {
  test("matrix prints its rows and scale", () => {
    const page = pageFor("Mark the claims.");
    const table = page.querySelector(".pq-matrix-static");
    expect(table).not.toBeNull();
    expect(table?.textContent).toContain("The sky is blue");
    expect(table?.textContent).toContain("Water is dry");
    expect(table?.textContent).toContain("True");
    expect(table?.textContent).toContain("False");
    expect(table?.querySelectorAll("input").length).toBe(0);
  });

  test("diagram prints the labels and lettered targets", () => {
    const page = pageFor("Label the door.");
    expect(page.querySelector(".pq-labels-static")?.textContent).toContain(
      "Handle",
    );
    expect(page.querySelector(".pq-labels-static")?.textContent).toContain(
      "Hinge",
    );
    expect(page.querySelectorAll(".pq-print-target").length).toBe(2);
    expect(page.querySelector(".pq-media img")).not.toBeNull();
  });

  test("classification prints the items and buckets", () => {
    const page = pageFor("Put the fruit and veg away.");
    expect(page.querySelector(".pq-classification-static")).not.toBeNull();
    const text = page.textContent ?? "";
    expect(text).toContain("Apple");
    expect(text).toContain("Carrot");
    expect(text).toContain("Fruit");
    expect(text).toContain("Vegetable");
  });

  test("odd one out prints every option", () => {
    const page = pageFor("Which one is not a planet?");
    expect(page.querySelectorAll(".pq-answer").length).toBe(3);
    expect(page.textContent).toContain("Pluto");
  });

  test("rank and sort print the options as cards", () => {
    for (const title of ["Rank these.", "Sort these."]) {
      const page = pageFor(title);
      expect(page.querySelectorAll(".pq-answer").length).toBe(3);
      expect(page.querySelector(".pq-answers-plain")).toBeNull();
    }
    const rank = pageFor("Rank these.");
    expect(rank.querySelector(".pq-media img")).not.toBeNull();
  });

  test("parts prints every label and writing line", () => {
    const page = pageFor("Name the band and the singer.");
    const parts = page.querySelector(".pq-parts-static");
    expect(parts?.textContent).toContain("Band");
    expect(parts?.textContent).toContain("Singer");
    expect(parts?.querySelectorAll(".pq-part-line").length).toBe(2);
  });

  test("media never hides the six structured option shapes", () => {
    const cases = [
      ["Mark the claims.", ".pq-matrix-static"],
      ["Which one is not a planet?", ".pq-answers"],
      ["Rank these.", ".pq-answers"],
      ["Sort these.", ".pq-answers"],
      ["Put the fruit and veg away.", ".pq-classification-static"],
      ["Name the band and the singer.", ".pq-parts-static"],
    ] as const;
    for (const [title, selector] of cases) {
      const page = pageFor(title);
      expect(page.querySelector(`.pq-split-left ${selector}`)).not.toBeNull();
      expect(
        page.querySelector(".pq-split-right .pq-media img"),
      ).not.toBeNull();
    }
  });

  test("a shuffled choice prints in the screen's order", () => {
    const page = pageFor("Pick a colour.");
    const printed = [...page.querySelectorAll(".pq-answer-text")].map(
      (node) => node.textContent?.trim() ?? "",
    );
    const index =
      quiz.state.plan?.questions.findIndex(
        (question) => question.text[0]?.text === "Pick a colour.",
      ) ?? -1;
    expect(index).toBeGreaterThanOrEqual(0);
    quiz.goTo(index);
    const screen = quiz.currentScreen();
    expect(screen?.kind).toBe(ScreenKind.Question);
    const expected =
      screen?.kind === ScreenKind.Question
        ? screen.answers.map((answer) => answer.text)
        : [];
    expect(printed).toEqual(expected);
    expect(printed).not.toEqual(["Red", "Green", "Blue"]);
  });

  test("the answer sheet fills in the structured answers", () => {
    const host = document.createElement("div");
    document.body.append(host);
    const answers = mountPrintSheet(quiz, host, { variant: "answers" });
    const page = [...host.querySelectorAll(".pq-print-question")].find(
      (element) => element.textContent?.includes("Mark the claims.") === true,
    );
    expect(page?.querySelectorAll(".pq-print-mark").length).toBe(2);

    const buckets = [...host.querySelectorAll(".pq-print-question")].find(
      (element) => element.textContent?.includes("Put the fruit") === true,
    );
    expect(buckets?.querySelector(".pq-bucket")?.textContent).toContain(
      "Apple",
    );

    const parts = [...host.querySelectorAll(".pq-print-question")].find(
      (element) => element.textContent?.includes("Name the band") === true,
    );
    expect(parts?.querySelector(".pq-answer-key")?.textContent).toContain(
      "The Beatles",
    );
    answers.destroy();
    host.remove();
  });
});

describe("what goes on paper", () => {
  const MARKED = `# Marked
maker => Robin Maker
seed => marked

### Which is first?
answers => **Mercury** | Venus
correct => **Mercury**

### Sort these.
type => sort
answers => **Ant** | __Dog__
`;

  async function paper(variant: "questions" | "answers") {
    const marked = new Quiz({ text: MARKED });
    await marked.loading;
    const host = document.createElement("div");
    document.body.append(host);
    const made = mountPrintSheet(marked, host, { variant });
    const text = host.textContent ?? "";
    made.destroy();
    marked.destroy();
    host.remove();
    return text;
  }

  test("answers print as words, never as raw marks", async () => {
    for (const variant of ["questions", "answers"] as const) {
      const text = await paper(variant);
      expect(text).toContain("Mercury");
      expect(text).not.toMatch(/\*|__/);
    }
  });

  test("the cover carries the maker's name, not the engine's", async () => {
    const text = await paper("questions");
    expect(text).toContain("Robin Maker");
    expect(text).not.toContain("PQ-Trivia");
  });
});
