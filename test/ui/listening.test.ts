/** What a listener sees while the quiz is on its way, and how a sound is played. */

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { installDom, settleDom, type TestDom } from "./dom";

const TEXT = `# Listening
seed => listening

### Are these the same?
answers => Yes | No
media => media/one.ogg | media/two.ogg
`;

const wait = (ms = 30) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async (ready: () => unknown) => {
  for (const end = Date.now() + 4000; !ready() && Date.now() < end; ) await wait(10);
};

let dom: TestDom;
let mount: typeof import("../../src/entries/player").mount;
const realFetch = globalThis.fetch;

beforeAll(async () => {
  dom = installDom();
  mount = (await import("../../src/entries/player")).mount;
}, 60_000);

afterAll(async () => {
  globalThis.fetch = realFetch;
  await settleDom();
  dom?.uninstall();
});

const place = () => document.body.appendChild(document.createElement("div"));

async function question(): Promise<HTMLElement> {
  const target = place();
  mount(target, { text: TEXT, lang: "en", mode: "play" });
  await until(() => target.querySelector('[data-pq-action="start"]'));
  target.querySelector<HTMLButtonElement>('[data-pq-action="start"]')?.click();
  await until(() => target.querySelectorAll("button.pq-sound").length === 2);
  return target;
}

describe("while the quiz file is on its way", () => {
  test("says it is loading, not that there is no quiz", async () => {
    globalThis.fetch = (() => new Promise(() => {})) as unknown as typeof fetch;
    const target = place();
    const placed = mount(target, { src: "quiz.quiz", lang: "en" });
    await wait();
    expect(target.textContent).toContain("Loading");
    expect(target.textContent).not.toContain("No quiz yet");
    expect(target.textContent).not.toContain("Pick a quiz file");
    placed.destroy();
    globalThis.fetch = realFetch;
  });

  test("still says there is no quiz when none was given", async () => {
    const target = place();
    const placed = mount(target, { lang: "en" });
    await wait();
    expect(target.textContent).toContain("No quiz yet");
    placed.destroy();
  });
});

describe("a sound", () => {
  test("is a named button, not the browser's grey bar", async () => {
    const target = await question();
    const buttons = [...target.querySelectorAll<HTMLButtonElement>("button.pq-sound")];
    expect(buttons.map((button) => button.textContent?.trim())).toEqual(["Listen", "Listen"]);
    expect(target.querySelectorAll("audio[controls]")).toHaveLength(0);
    expect(target.querySelectorAll("audio")).toHaveLength(2);
  });

  test("plays on a press, stops on the next, and only one sounds at a time", async () => {
    const target = await question();
    const [first, second] = [...target.querySelectorAll<HTMLAudioElement>("audio")];
    const playing = new Set<HTMLAudioElement>();
    for (const clip of [first!, second!]) {
      Object.defineProperty(clip, "paused", { get: () => !playing.has(clip) });
      clip.play = async () => {
        playing.add(clip);
        clip.dispatchEvent(new Event("play"));
      };
      clip.pause = () => {
        playing.delete(clip);
        clip.dispatchEvent(new Event("pause"));
      };
    }
    const [one, two] = [...target.querySelectorAll<HTMLButtonElement>("button.pq-sound")];
    one!.click();
    await until(() => one!.textContent?.trim() === "Stop");
    expect(one!.textContent?.trim()).toBe("Stop");
    expect(one!.getAttribute("data-pq-playing")).toBe("true");
    two!.click();
    await until(() => one!.textContent?.trim() === "Listen");
    expect([...playing]).toEqual([second!]);
    expect(one!.textContent?.trim()).toBe("Listen");
    two!.click();
    await until(() => !playing.size);
    expect(playing.size).toBe(0);
  });
});
