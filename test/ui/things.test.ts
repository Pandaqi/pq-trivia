import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { Quiz } from "../../src/ui/preact/quiz";
import { installDom, settleDom, type TestDom } from "./dom";

const TEXT = `# Things
seed => things
allow-input => true

## Round

### In which town?
type => text
answers => Zundert

### Which year?
type => choice
answers => 1847 | 1886
correct => 1847
media => lamp.png
explain => The ledger says so.
`;

let dom: TestDom;
beforeAll(() => {
  dom = installDom();
});
afterAll(async () => {
  await settleDom();
  dom?.uninstall();
});

const things = () =>
  new Set(
    [...document.querySelectorAll("[data-thing]")].map((one) =>
      one.getAttribute("data-thing"),
    ),
  );
const tick = () => new Promise((resolve) => setTimeout(resolve, 20));

describe("the ten things on screen", () => {
  test("a question carries them", async () => {
    const quiz = new Quiz({ text: TEXT });
    await quiz.loading;
    const found = new Set<string | null>();
    await tick();
    quiz.setInteractive(true);
    await tick();
    for (let index = 0; index < 3; index += 1) {
      quiz.goTo(index);
      await tick();
      things().forEach((one) => found.add(one));
      quiz.toggleReveal();
      await tick();
      things().forEach((one) => found.add(one));
    }
    expect([...found].sort()).toEqual([
      "bar",
      "button",
      "choice",
      "field",
      "label",
      "line",
      "panel",
      "picture",
      "tip",
      "title",
    ]);
    quiz.destroy();
  });
});
