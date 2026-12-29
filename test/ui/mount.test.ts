/** One call to place a quiz, the same events everywhere, nothing left behind. */

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
// The element needs a DOM to exist before its module loads.
let mount: typeof import("../../src/entries/player").mount;
import { installDom, settleDom, type TestDom } from "./dom";

const TEXT = `# Two
id => two
seed => two

### Pick one.
answers => One | Two

### In which year?
answers => 1989
range => 1
`;

const wait = (ms = 20) => new Promise((resolve) => setTimeout(resolve, ms));

let dom: TestDom;

beforeAll(async () => {
  dom = installDom();
  const player = await import("../../src/entries/player");
  mount = player.mount;
  player.defineQuizElement();
});

afterAll(async () => {
  await settleDom();
  dom?.uninstall();
});

const place = () => document.body.appendChild(document.createElement("div"));

describe("mount", () => {
  test("says ready after it has returned, then start, progress and finish", async () => {
    const target = place();
    const heard: [string, unknown][] = [];
    const quiz = mount(target, { text: TEXT, lang: "en", mode: "play" });
    for (const name of ["ready", "start", "progress", "finish"] as const) {
      quiz.on(name, (detail) => heard.push([name, detail]));
    }
    await wait();
    for (let click = 0; click < 12; click += 1) {
      const next = target.querySelector<HTMLButtonElement>('[data-pq-action="start"], [data-pq-action="next"]:not([disabled])');
      next?.click();
      await wait(5);
    }
    const names = heard.map(([name]) => name);
    expect(names[0]).toBe("ready");
    expect(names).toContain("start");
    expect(names).toContain("progress");
    expect(heard.find(([name]) => name === "finish")?.[1]).toMatchObject({ id: "two", seconds: expect.any(Number) });
    quiz.destroy();
    target.remove();
  });

  test("says error for a source that is not there", async () => {
    const real = globalThis.fetch;
    globalThis.fetch = (async () => new Response("no", { status: 404 })) as unknown as typeof fetch;
    const target = place();
    let failed = false;
    const quiz = mount(target, { src: "http://localhost/missing.quiz" });
    quiz.on("error", () => (failed = true));
    await wait(60);
    globalThis.fetch = real;
    expect(failed).toBe(true);
    quiz.destroy();
    target.remove();
  });

  test("fifty times mount and destroy leaves nothing", async () => {
    const head = document.head.children.length;
    const body = document.body.children.length;
    for (let round = 0; round < 50; round += 1) {
      const target = place();
      mount(target, { text: TEXT }).destroy();
      expect(target.children.length).toBe(0);
      target.remove();
    }
    await wait();
    expect(document.head.children.length).toBe(head);
    expect(document.body.children.length).toBe(body);
    expect(Object.keys({ ...window.localStorage })).toEqual([]);
  });

  test("a host can keep the focus where it was", async () => {
    const outside = document.body.appendChild(document.createElement("button"));
    for (const [focusScreens, stays] of [[undefined, false], [false, true]] as const) {
      const target = place();
      const placed = mount(target, { text: TEXT, ...(focusScreens === undefined ? {} : { focusScreens }) });
      await wait();
      outside.focus();
      placed.quiz.goTo(0);
      await wait(80);
      placed.quiz.goTo(1);
      await wait(80);
      expect(document.activeElement === outside).toBe(stays);
      placed.destroy();
      target.remove();
    }
    outside.remove();
  });

  test("the element is <pq-trivia>", () => {
    expect(customElements.get("pq-trivia")).toBeDefined();
  });
});
