import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { installDom, settleDom, type TestDom } from "./dom";

const TEXT = "# Fit\nseed => fit\ntheme => loud\n\n### Which sea?\nanswers => a | b\ncorrect => a\n";
const HEADED = "# Fit\nseed => fit\nfit => window\n\n### Which sea?\nanswers => a | b\n";
const FILES: Record<string, string> = {
  "http://localhost/q/fit.quiz": TEXT,
  "http://localhost/q/headed.quiz": HEADED,
  "http://localhost/q/themes/loud/loud.theme": "# Loud\n## colors\npaper => #101010\n",
  "http://localhost/themes/calm/calm.theme": "# Calm\n## colors\npaper => #fafafa\n",
  "http://localhost/q/themes/calm/calm.theme": "# Calm\n## colors\npaper => #fafafa\n",
};

const wait = (ms = 60) => new Promise((resolve) => setTimeout(resolve, ms));
let dom: TestDom;
const realFetch = globalThis.fetch;

beforeAll(async () => {
  dom = installDom();
  globalThis.fetch = (async (input: string | URL) => {
    const text = FILES[new URL(String(input), "http://localhost/").href];
    return text === undefined ? new Response("", { status: 404 }) : new Response(text);
  }) as typeof fetch;
});

afterAll(async () => {
  await settleDom();
  globalThis.fetch = realFetch;
  dom.uninstall();
});

async function place(attributes: Record<string, string> = {}) {
  const { defineQuizElement } = await import("../../src/ui/dom/quizElement");
  defineQuizElement();
  const element = document.createElement("pq-trivia");
  element.setAttribute("src", "http://localhost/q/fit.quiz");
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  document.body.append(element);
  await wait();
  return element;
}

const fitOf = (element: Element) => element.querySelector("[data-fit]")?.getAttribute("data-fit");
const styles = () => [...document.querySelectorAll("style")].map((one) => one.textContent ?? "").join("\n");

describe("fit", () => {
  test("an element grows unless told otherwise, and changes live", async () => {
    const element = await place();
    expect(fitOf(element)).toBe("grow");
    const main = element.querySelector(".pq-screen");
    element.setAttribute("fit", "box");
    await wait();
    expect(fitOf(element)).toBe("box");
    expect(element.querySelector(".pq-screen")).toBe(main);
    element.setAttribute("fit", "sideways");
    await wait();
    expect(fitOf(element)).toBe("grow");
    element.remove();
  });

  test("the quiz file may ask, the page wins", async () => {
    const asked = await place({ src: "http://localhost/q/headed.quiz" });
    expect(fitOf(asked)).toBe("window");
    asked.setAttribute("fit", "box");
    await wait();
    expect(fitOf(asked)).toBe("box");
    asked.remove();
  });
});

describe("the theme of an open element", () => {
  test("a new theme replaces the one the file named, and nothing stays behind", async () => {
    const element = await place();
    expect(styles()).toContain("#101010");
    const main = element.querySelector(".pq-screen");
    element.setAttribute("theme", "themes/calm/");
    await wait();
    expect(styles()).toContain("#fafafa");
    expect(styles()).not.toContain("#101010");
    expect(element.querySelector(".pq-screen")).toBe(main);
    element.removeAttribute("theme");
    await wait();
    expect(styles()).toContain("#101010");
    element.remove();
    await wait();
    expect(styles()).not.toContain("#101010");
    expect(styles()).not.toContain("#fafafa");
  });
});
