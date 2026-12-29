/**
 * The player in a real DOM, checked by axe.
 *
 * This is the test that would have caught a screen without a heading, a button
 * without a name, or a type hint that never reached the page.
 */

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import axe from "axe-core";
import { Quiz } from "../../src/core/quiz/class";
import { mountQuiz, type MountedQuiz } from "../../src/ui/preact/mount";
import { installDom, settleDom, type TestDom } from "./dom";

const TEXT = `# Screen test
seed => screen-test

### Type your answer.
answers => Something

### Pick two.
answers => One | Two | Three
correct => One | Two

### In which year?
type => range
answers => 1989
`;

/** Colour needs layout, and happy-dom does not lay anything out. */
const AXE_OPTIONS: Parameters<typeof axe.run>[1] = {
  rules: {
    "color-contrast": { enabled: false },
  },
};

async function violations(): Promise<string[]> {
  const results = await axe.run(document.body, AXE_OPTIONS);
  return results.violations.map(
    (violation) => `${violation.id}: ${violation.help}`,
  );
}

/**
 * Preact draws on its own schedule: one tick is enough on one machine and short
 * on the next. Poll for what the test is about to read instead of guessing.
 */
async function waitFor(ready: () => boolean): Promise<void> {
  for (let attempt = 0; attempt < 200; attempt += 1) {
    if (ready()) {
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
}

async function screen(kind: string): Promise<void> {
  await waitFor(() => document.querySelector(`.pq-screen-${kind}`) !== null);
  expect(document.querySelector(`.pq-screen-${kind}`)).not.toBeNull();
}

function hintText(): string {
  return document.querySelector(".pq-type-hint")?.textContent ?? "";
}

let dom: TestDom;
let mounted: MountedQuiz;
let quiz: Quiz;

beforeAll(async () => {
  dom = installDom();
  const host = document.createElement("div");
  document.body.append(host);
  quiz = new Quiz({ text: TEXT });
  mounted = mountQuiz(quiz, host, { attempts: false, printSheet: false });
  await quiz.loading;
  // The start screen only appears once the app has subscribed to the quiz, so
  // waiting for it means the controls below act on a live player.
  await screen("start");
});

afterAll(async () => {
  mounted?.destroy();
  await settleDom();
  dom?.uninstall();
});

describe("the player", () => {
  test("the start screen has no axe violations", async () => {
    // A green axe run on an empty page proves nothing. Look first.
    expect(document.querySelector(".pq-screen")?.tagName).toBe("MAIN");
    expect(await violations()).toEqual([]);
  });

  test("an open question says so", async () => {
    quiz.goTo(0);
    await screen("question");
    await waitFor(() => hintText().length > 0);

    expect(hintText()).toBe("This is an open question.");
  });

  test("the question screen has no axe violations", async () => {
    await screen("question");
    expect(await violations()).toEqual([]);
  });

  test("a choice question counts the answers it wants", async () => {
    quiz.goTo(1);
    await waitFor(() => hintText().includes("Pick 2 answers"));

    expect(hintText()).toContain("Pick 2 answers");
  });

  test("the hints can be turned off", async () => {
    quiz.configure({ questionTypeHints: false });
    await waitFor(() => document.querySelector(".pq-type-hint") === null);

    expect(document.querySelector(".pq-type-hint")).toBeNull();
  });

  test("the results screen has no axe violations", async () => {
    quiz.goToEnd();
    quiz.showResults();
    await screen("results");

    expect(await violations()).toEqual([]);
  });

  // A run that never reports anything proves nothing. Give axe a real fault.
  test("axe is awake: an image without alt gets reported", async () => {
    const probe = document.createElement("div");
    probe.innerHTML = '<img src="missing.png" />';
    document.body.append(probe);

    const found = await violations();
    probe.remove();

    expect(found.some((entry) => entry.startsWith("image-alt"))).toBe(true);
  });
});

describe("the screens speak to people", () => {
  let box: HTMLElement;
  let player: MountedQuiz;
  let game: Quiz;

  const all = (selector: string) => [
    ...box.querySelectorAll<HTMLElement>(selector),
  ];
  const words = (selector: string) =>
    all(selector).map((one) => one.textContent?.trim() ?? "");
  const here = async (kind: string) => {
    await waitFor(() => box.querySelector(`.pq-screen-${kind}`) !== null);
    await new Promise((resolve) => setTimeout(resolve, 20));
  };

  beforeAll(async () => {
    box = document.createElement("div");
    document.body.append(box);
    game = new Quiz({ text: TEXT });
    player = mountQuiz(game, box, { attempts: false, printSheet: false });
    await game.loading;
    await here("start");
  });

  afterAll(async () => {
    player?.destroy();
    box.remove();
    await settleDom();
  });

  test("the start offers Play first, then Play together and Read the answers", () => {
    expect(words(".pq-start-actions button")).toEqual([
      "Play",
      "Play together",
      "Read the answers",
    ]);
    expect(words(".pq-start-actions .pq-primary")).toEqual(["Play"]);
    // `data-pq-action="start"` stays on the read-aloud button: hosts click it.
    expect(words('[data-pq-action="start"]')).toEqual(["Play together"]);
  });

  test("the start has nothing technical: no engine name, seed or file picker", () => {
    const start = box.querySelector(".pq-screen-start");
    expect(start?.textContent).not.toMatch(
      /pq-trivia|seed|insert a quiz|theme folder/i,
    );
    expect(start?.querySelector('input[type="file"]')).toBeNull();
  });

  test("the technical things are in Settings", async () => {
    box.querySelector<HTMLElement>(".pq-settings-toggle")?.click();
    await waitFor(() => box.querySelector(".pq-settings") !== null);
    const panel = box.querySelector(".pq-settings");
    expect(panel?.textContent).toContain("Seed");
    expect(panel?.textContent).toContain("Insert a quiz file");
    expect(panel?.textContent).toContain("PQ-Trivia");
    box.querySelector<HTMLElement>(".pq-settings-close")?.click();
  });

  test("Dutch says it the same way", async () => {
    game.configure({ uiLanguage: "nl" });
    await waitFor(() => words(".pq-start-actions .pq-primary")[0] === "Spelen");
    expect(words(".pq-start-actions button")).toEqual([
      "Spelen",
      "Samen spelen",
      "Antwoorden lezen",
    ]);
    game.configure({ uiLanguage: "en" });
  });

  test("without typing there is one way to play, and it is called Play", async () => {
    game.configure({ allowInput: false });
    await waitFor(() => words(".pq-start-actions button").length === 2);
    expect(words(".pq-start-actions button")).toEqual([
      "Play",
      "Read the answers",
    ]);
    expect(words(".pq-start-actions .pq-primary")).toEqual(["Play"]);
    game.configure({ allowInput: true });
  });

  test("the toolbar names text size in words and shows two letters", async () => {
    game.goTo(0);
    await here("question");
    const named = all(".pq-toolbar button").map((one) => [
      one.getAttribute("aria-label"),
      one.textContent?.trim(),
    ]);
    expect(named).toContainEqual(["Smaller text", "A−"]);
    expect(named).toContainEqual(["Bigger text", "A+"]);
  });

  test("no clock that says nothing: none at zero seconds", () => {
    expect(words(".pq-meta-clock")).toEqual([]);
  });

  test("the end of a played quiz leads to the results, in plain words", async () => {
    game.setInteractive(true);
    game.goToEnd();
    await here("end");
    expect(words(".pq-screen-end .pq-primary")).toEqual(["See results"]);
    expect(words(".pq-screen-end button")).toContain("Read the answers");
  });

  test("after a read-aloud round the answers come first", async () => {
    game.setInteractive(false);
    game.goToStart();
    game.goToEnd();
    await here("end");
    expect(words(".pq-screen-end .pq-primary")).toEqual(["Read the answers"]);
  });
});
