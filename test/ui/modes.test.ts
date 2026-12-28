/** `mode` on the element and on `mount`: play, teach, test and print. */

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { PlayMode } from "../../src/core/session/session";
import type { MountMode } from "../../src/ui/dom/mount";
import { installDom, settleDom, type TestDom } from "./dom";

const TEXT = `# Modes
seed => modes

### Pick one.
answers => One | Two

### In which year?
answers => 1989
`;

const wait = () => new Promise((resolve) => setTimeout(resolve, 60));

let dom: TestDom;
let mount: typeof import("../../src/entries/player").mount;

beforeAll(async () => {
  dom = installDom();
  mount = (await import("../../src/entries/player")).mount;
});

afterAll(async () => {
  await settleDom();
  dom?.uninstall();
});

async function placed(mode: MountMode) {
  const target = document.body.appendChild(document.createElement("div"));
  const quiz = mount(target, { text: TEXT, mode });
  await wait();
  const done = () => {
    quiz.destroy();
    target.remove();
  };
  return { target, quiz: quiz.quiz, done };
}

describe("mode", () => {
  // Nothing defines more for `teach` yet, so it is the same as `play`.
  test.each(["play", "teach"] as const)("%s shows the quiz and may show answers", async (mode) => {
    const { target, quiz, done } = await placed(mode);
    expect(target.querySelector('[data-pq-action="start"]')).not.toBeNull();
    expect(quiz.config.restricted).not.toBe(true);
    expect(quiz.setMode(PlayMode.Answers)).toBe(true);
    done();
  });

  test("test keeps the answers back", async () => {
    const { quiz, done } = await placed("test");
    expect(quiz.config.restricted).toBe(true);
    expect(quiz.setMode(PlayMode.Answers)).toBe(false);
    done();
  });

  test("print shows paper with every question, and no player", async () => {
    const { target, done } = await placed("print");
    expect(target.querySelector(".pq-print-sheet")).not.toBeNull();
    expect(target.textContent).toContain("Pick one.");
    expect(target.textContent).toContain("In which year?");
    expect(target.querySelector('[data-pq-action="start"]')).toBeNull();
    done();
  });
});
