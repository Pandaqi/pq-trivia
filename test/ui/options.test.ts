/**
 * Read-aloud play still has to show the things a host reads.
 *
 * Every type used to hide its input and forget the content with it. These
 * tests mount the real player with inputs off and check the actual surfaces.
 */

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { Quiz } from "../../src/core/quiz/class";
import { mountQuiz, type MountedQuiz } from "../../src/renderers/preact/mount";
import { installDom, settleDom, type TestDom } from "./dom";

const TEXT = `# Options test
seed => options-test
policy => permissive

### Mark each claim.
type => matrix
answers => True | False
correct => True | False
rows => The sky is blue | Water is dry

### Label the parts.
type => diagram
answers => Handle | Hinge
correct => Handle :: Handle spot | Hinge :: Hinge spot
targets => Handle spot @ 30,50 | Hinge spot @ 70,50
media => map.png { alt="A diagram of a door" }

### Put these in the right bucket.
type => classification
answers => Apple | Carrot
correct => Apple :: Fruit | Carrot :: Vegetable
buckets => Fruit | Vegetable

### Which one is not a planet?
type => odd-one-out
answers => Mars | Venus | Pluto
correct => Pluto

### Rank these.
type => rank
answers => One | Two | Three

### Sort these.
type => sort
answers => Ant | Dog | Whale

### Name the band and the singer.
type => parts
answers => The Beatles
answers => Paul McCartney
parts => open :: Band :: 2 | open :: Singer :: 1

### How far away is the moon?
type => estimate
answers => 384400
range => 500
unit => km

### How many years did the wall stand?
type => range
answers => 28
range => 1
unit => years
`;

const LIFELINES = `# Lifeline test
seed => lifeline-test
policy => permissive

### Pick one.
type => choice
answers => A | B | C
correct => A

### Mark each row.
type => matrix
answers => True | False
correct => True | False
rows => One | Two

### Pick one before time runs out.
type => choice
answers => A | B
correct => A
timer => 30s
`;

async function waitFor(ready: () => boolean): Promise<void> {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    if (ready()) {
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

async function go(quiz: Quiz, index: number): Promise<void> {
  quiz.goTo(index);
  await waitFor(() => document.querySelector(".pq-screen-question") !== null);
}

let dom: TestDom;
let mounted: MountedQuiz;

async function open(
  text: string,
  lifelines: readonly string[] = [],
): Promise<Quiz> {
  mounted?.destroy();
  document.body.replaceChildren();
  const host = document.createElement("div");
  document.body.append(host);
  const quiz = new Quiz({ text, config: { lifelines } });
  mounted = mountQuiz(quiz, host, { attempts: false, printSheet: false });
  await quiz.loading;
  await waitFor(() => document.querySelector(".pq-screen-start") !== null);
  return quiz;
}

beforeAll(() => {
  dom = installDom();
});

afterAll(async () => {
  mounted?.destroy();
  await settleDom();
  dom?.uninstall();
});

describe("read-aloud options", () => {
  test("matrix keeps its statements and scale", async () => {
    const quiz = await open(TEXT);
    quiz.setInteractive(false);
    await go(quiz, 0);

    const table = document.querySelector(".pq-matrix-static");
    expect(table).not.toBeNull();
    expect(table?.textContent).toContain("The sky is blue");
    expect(table?.textContent).toContain("Water is dry");
    expect(table?.textContent).toContain("True");
    expect(table?.textContent).toContain("False");
    expect(table?.querySelectorAll("input").length).toBe(0);
  });

  test("diagram keeps the labels to place", async () => {
    const quiz = await open(TEXT);
    quiz.setInteractive(false);
    await go(quiz, 1);

    expect(document.querySelector(".pq-labels-static")?.textContent).toContain(
      "Handle",
    );
    expect(document.querySelector(".pq-labels-static")?.textContent).toContain(
      "Hinge",
    );
    expect(document.querySelector(".pq-media img")).not.toBeNull();
  });

  test("classification keeps items and buckets", async () => {
    const quiz = await open(TEXT);
    quiz.setInteractive(false);
    await go(quiz, 2);

    const body = document.querySelector(".pq-classification-static");
    expect(body).not.toBeNull();
    expect(body?.textContent).toContain("Apple");
    expect(body?.textContent).toContain("Carrot");
    expect(body?.textContent).toContain("Fruit");
    expect(body?.textContent).toContain("Vegetable");
  });

  test("odd one out keeps all options", async () => {
    const quiz = await open(TEXT);
    quiz.setInteractive(false);
    await go(quiz, 3);

    const cards = document.querySelectorAll(".pq-options .pq-answer");
    expect(cards.length).toBe(3);
    expect([...cards].map((card) => card.textContent).join(" ")).toContain(
      "Pluto",
    );
  });

  test("rank and sort use the same big cards as a choice", async () => {
    const quiz = await open(TEXT);
    quiz.setInteractive(false);

    await go(quiz, 4);
    expect(document.querySelectorAll(".pq-options .pq-answer").length).toBe(3);
    expect(document.querySelector(".pq-answers-plain")).toBeNull();

    await go(quiz, 5);
    expect(document.querySelectorAll(".pq-options .pq-answer").length).toBe(3);
    expect(document.querySelector(".pq-answers-plain")).toBeNull();
  });

  test("parts keeps every label", async () => {
    const quiz = await open(TEXT);
    quiz.setInteractive(false);
    await go(quiz, 6);

    const parts = document.querySelector(".pq-parts-static");
    expect(parts?.textContent).toContain("Band");
    expect(parts?.textContent).toContain("Singer");
    expect(parts?.querySelectorAll(".pq-part-line").length).toBe(2);
  });

  test("estimate uses a unit sentence, not a glued-on word", async () => {
    const quiz = await open(TEXT);
    quiz.setInteractive(false);
    await go(quiz, 7);
    await waitFor(() => document.querySelector(".pq-type-hint") !== null);

    const hint = document.querySelector(".pq-type-hint")?.textContent ?? "";
    expect(hint).toContain("(in km)");
    expect(hint).not.toContain("numberkm");
  });

  test("a range with a unit uses a unit sentence too", async () => {
    const quiz = await open(TEXT);
    quiz.setInteractive(false);
    await go(quiz, 8);
    await waitFor(() => document.querySelector(".pq-type-hint") !== null);

    const hint = document.querySelector(".pq-type-hint")?.textContent ?? "";
    expect(hint).toContain("(in years)");
    expect(hint).not.toContain("numberyears");
  });

  test("interactive matrix still has its controls", async () => {
    const quiz = await open(TEXT);
    quiz.setInteractive(true);
    await go(quiz, 0);

    expect(document.querySelector(".pq-matrix-static")).toBeNull();
    expect(document.querySelectorAll(".pq-matrix input").length).toBe(4);
  });
});

describe("lifelines fit the question", () => {
  const button = (name: string): Element | null =>
    document.querySelector(`[data-pq-lifeline="${name}"]`);

  test("50/50 is only on pick-one questions", async () => {
    const quiz = await open(LIFELINES, ["50/50"]);

    await go(quiz, 0);
    expect(button("50-50")).not.toBeNull();

    await go(quiz, 1);
    expect(button("50-50")).toBeNull();
  });

  test("extra time is only on timed questions", async () => {
    const quiz = await open(LIFELINES, ["extra-time"]);

    await go(quiz, 0);
    expect(button("extra-time")).toBeNull();

    await go(quiz, 2);
    expect(button("extra-time")).not.toBeNull();
  });
});
