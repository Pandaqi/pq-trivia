import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { Quiz } from "../../src/core/quiz/class";
import { setTheme, themeFromText } from "../../src/ui/platform/browser/theme";
import { mountQuiz, type MountedQuiz } from "../../src/ui/preact/mount";
import { installDom, settleDom, type TestDom } from "./dom";

const TEXT = "# Live\nseed => live\n\n### First?\nanswers => a | b\ncorrect => a\n\n### At night?\nmood => night\nanswers => c\n";
const THEME = [
  "# Loud",
  "## sound",
  "click => click.mp3",
  "## mood: night",
  "paper => #000000",
].join("\n");

let dom: TestDom;
let mounted: MountedQuiz;
let quiz: Quiz;
const played: string[] = [];

const frame = () => new Promise((done) => setTimeout(done, 60));
const root = () => document.querySelector<HTMLElement>(".pq-quiz")!;

class Silent {
  loop = false;
  volume = 1;
  constructor(readonly src: string) {}
  play() {
    played.push(this.src);
    return Promise.resolve();
  }
  pause() {}
}
const real = globalThis.Audio;

beforeAll(async () => {
  dom = installDom();
  globalThis.Audio = Silent as unknown as typeof Audio;
  const target = document.createElement("div");
  document.body.append(target);
  quiz = new Quiz();
  mounted = mountQuiz(quiz, target);
  await quiz.load({ type: "text", text: TEXT, file: "live.quiz" });
  quiz.goTo(0);
  await frame();
});

afterAll(async () => {
  mounted.destroy();
  setTheme(null);
  await settleDom();
  globalThis.Audio = real;
  dom.uninstall();
});

const heading = () => root().querySelector(".pq-title")?.textContent;
const click = async () => {
  root().querySelector("button")!.click();
  await frame();
};

describe("a theme on a running quiz", () => {
  test("changing it keeps the question", async () => {
    const before = heading();
    setTheme(themeFromText(THEME, "themes/loud/"));
    await frame();
    expect(root().getAttribute("data-themed")).toBe("on");
    expect(heading()).toBe(before!);
    setTheme(null);
    await frame();
    expect(root().hasAttribute("data-themed")).toBe(false);
    expect(heading()).toBe(before!);
  });

  test("a question asks for its mood", async () => {
    setTheme(themeFromText(THEME, "themes/loud/"));
    quiz.goTo(1);
    await frame();
    expect(root().getAttribute("data-mood")).toBe("night");
  });

  test("the site's sound setting wins", async () => {
    await click();
    expect(played.length).toBeGreaterThan(0);
    played.length = 0;
    quiz.configure({ host: { sound: "off" } });
    await frame();
    await click();
    expect(played).toEqual([]);
  });
});
