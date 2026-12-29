/**
 * Site and tool are one. The page passes language, display, motion and sound.
 * A change halfway keeps the question, the answers, the score and the clock.
 */

import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  test,
} from "bun:test";
import { installDom, settleDom, type TestDom } from "./dom";

const TEXT = `# Host
seed => host

### Which sea?
answers => 1953
timer => 60s
id => sea

### Which city?
answers => Amsterdam
timer => 60s
id => city
`;

const EN = `### Which sea?
answers => 1953
timer => 60s
id => sea

### Which city?
answers => Amsterdam
timer => 60s
id => city
`;

const NL = `### Welke zee?
answers => 1953
timer => 60s
id => sea

### Welke stad?
answers => Amsterdam
timer => 60s
id => city
`;

const FILES: Record<string, string> = {
  "http://localhost/q/host.quiz": TEXT,
  "http://localhost/q/quiz.en.quiz": EN,
  "http://localhost/q/quiz.nl.quiz": NL,
  "http://localhost/other/quiz.en.quiz": "### Which sea?\nanswers => 1953\nmedia => media/sea.webp { alt=\"Sea\" }\n",
};

const wait = (ms = 30) => new Promise((resolve) => setTimeout(resolve, ms));

let dom: TestDom;
let player: typeof import("../../src/entries/player");
const realFetch = globalThis.fetch;

beforeAll(async () => {
  dom = installDom();
  globalThis.fetch = (async (input: unknown) => {
    const found = FILES[new URL(String(input), "http://localhost/q/").href];
    return new Response(found ?? "no", {
      status: found === undefined ? 404 : 200,
    });
  }) as unknown as typeof fetch;
  player = await import("../../src/entries/player");
  player.defineQuizElement();
});

afterEach(async () => {
  document.body.replaceChildren();
  localStorage.clear();
  await settleDom();
});

afterAll(async () => {
  globalThis.fetch = realFetch;
  await settleDom();
  dom?.uninstall();
});

type Element = InstanceType<typeof player.QuizElement>;

async function place(
  attributes: Record<string, string> = {},
): Promise<Element> {
  const element = document.createElement("pq-trivia") as Element;
  const all = { src: "http://localhost/q/host.quiz", ...attributes };
  for (const [name, value] of Object.entries(all)) {
    if (value !== "") element.setAttribute(name, value);
  }
  document.body.append(element);
  // Loading is real work: under a full test run one frame is not always enough.
  for (
    let tries = 0;
    tries < 100 && element.quiz!.state.plan === null;
    tries += 1
  ) {
    await wait(10);
  }
  await wait();
  return element;
}

const click = async (element: Element, selector: string) => {
  element.querySelector<HTMLButtonElement>(selector)?.click();
  await wait();
};
const root = (element: Element) =>
  element.querySelector<HTMLElement>(".pq-host")!;
const openSettings = (element: Element) =>
  click(element, ".pq-settings-toggle");
const switches = (element: Element) =>
  [...element.querySelectorAll<HTMLElement>("[data-setting]")]
    .map((node) => node.dataset["setting"])
    .sort();

/** Start, answer the first question, stand in the middle of the second. */
async function halfway(element: Element): Promise<void> {
  const quiz = element.quiz!;
  quiz.setInteractive(true);
  quiz.goTo(0);
  quiz.setResponse(quiz.state.plan!.questions[0]!.id, {
    kind: "open" as never,
    text: "1953",
  });
  quiz.goTo(1);
  quiz.setResponse(quiz.state.plan!.questions[1]!.id, {
    kind: "open" as never,
    text: "Amster",
  });
  await wait();
}

const kept = (element: Element) => {
  const state = element.quiz!.state;
  return {
    index: state.index,
    answers: state.plan!.questions.map(
      (question) => state.responses[question.id],
    ),
    score: element.quiz!.grade()?.points,
    timer: state.timer && {
      startedAt: state.timer.startedAt,
      totalMs: state.timer.totalMs,
      elapsedMs: state.timer.elapsedMs,
    },
    screen: state.status,
  };
};

const VALUES = {
  lang: "nl",
  display: "light",
  motion: "still",
  sound: "on",
  fit: "box",
} as const;

describe("the four settings arrive", () => {
  test("the element observes them", () => {
    for (const name of Object.keys(VALUES))
      expect(player.QuizElement.observedAttributes).toContain(name);
  });

  test("as attributes", async () => {
    const element = await place(VALUES);
    expect(element.settings).toEqual(VALUES);
    expect(root(element).dataset["pqDisplay"]).toBe("light");
    expect(root(element).dataset["pqMotion"]).toBe("still");
    expect(element.textContent).toContain("Samen spelen");
    expect(element.quiz!.t("next")).toBe("Volgende");
    expect(
      element.quiz!.config.timerSound ?? element.quiz!.config.host?.sound,
    ).toBeTruthy();
  });

  test("as options of mount", async () => {
    const target = document.body.appendChild(document.createElement("div"));
    const placed = player.mount(target, { text: TEXT, ...VALUES });
    await wait();
    expect(placed.settings).toEqual(VALUES);
    expect(
      target.querySelector<HTMLElement>(".pq-host")!.dataset["pqDisplay"],
    ).toBe("light");
    placed.destroy();
  });

  test("through update, on mount and on the element", async () => {
    const element = await place();
    element.update(VALUES);
    await wait();
    expect(element.settings).toEqual(VALUES);
    expect(element.getAttribute("display")).toBe("light");
    const target = document.body.appendChild(document.createElement("div"));
    const placed = player.mount(target, { text: TEXT });
    placed.update(VALUES);
    await wait();
    expect(placed.settings).toEqual(VALUES);
    placed.destroy();
  });

  test("an unknown value is no value", async () => {
    const element = await place({
      display: "pink",
      motion: "fast",
      sound: "loud",
      fit: "sideways",
    });
    expect(element.settings).toEqual({
      lang: null,
      display: null,
      motion: null,
      sound: null,
      fit: null,
    });
  });

  test("nothing is written on <html>", async () => {
    await place(VALUES);
    expect(document.documentElement.getAttribute("data-pq-mode")).toBeNull();
    expect(document.documentElement.getAttribute("data-pq-display")).toBeNull();
  });
});

describe("a change in the middle of a question", () => {
  const changes: [keyof typeof VALUES, string][] = [
    ["lang", "nl"],
    ["display", "high-contrast"],
    ["motion", "still"],
    ["sound", "on"],
  ];
  test.each(changes)(
    "of %s keeps question, answers, score and clock",
    async (name, value) => {
      const element = await place({
        lang: "en",
        display: "dark",
        motion: "full",
        sound: "off",
      });
      await halfway(element);
      const before = kept(element);
      const inside = root(element);
      expect(before.index).toBe(1);
      expect(before.timer).not.toBeNull();
      await wait(30);
      element.setAttribute(name, value);
      await wait();
      expect(root(element)).toBe(inside);
      expect(kept(element)).toEqual(before);
      expect(element.settings?.[name]).toBe(value);
    },
  );

  test("of the language keeps them in a quiz with two files, and shows the other one", async () => {
    const element = await place({
      src: "",
      filenames:
        "http://localhost/q/quiz.en.quiz,http://localhost/q/quiz.nl.quiz",
      lang: "en",
    });
    await halfway(element);
    const before = kept(element);
    element.update({ lang: "nl" });
    await wait();
    expect(kept(element)).toEqual(before);
    expect(element.textContent).toContain("Welke stad?");
  });

  test("of src still loads anew", async () => {
    const element = await place();
    await halfway(element);
    const inside = root(element);
    element.setAttribute("src", "http://localhost/q/quiz.nl.quiz");
    await wait();
    expect(root(element)).not.toBe(inside);
    expect(element.quiz!.state.index).toBe(-1);
  });
});

describe("the work follows the site language, the visitor wins", () => {
  const two = (attributes: Record<string, string>) =>
    place({
      src: "",
      filenames:
        "http://localhost/q/quiz.en.quiz,http://localhost/q/quiz.nl.quiz",
      ...attributes,
    });

  test("a region tag finds its language", async () => {
    const element = await two({ lang: "nl-NL" });
    expect(element.quiz!.state.language).toBe("NL");
  });

  test("a language the quiz lacks keeps the quiz, the buttons follow", async () => {
    const element = await two({ lang: "en" });
    element.update({ lang: "de" });
    await wait();
    expect(element.quiz!.state.language).toBe("EN");
    expect(element.quiz!.t("next")).toBe("Weiter");
  });

  test("buttons in a language the player lacks fall back to the quiz", async () => {
    const element = await two({ lang: "sv" });
    expect(element.quiz!.t("next")).toBe("Next");
  });

  test("another quiz language picked by the visitor stays", async () => {
    const element = await two({ lang: "en" });
    element.quiz!.setLanguage("NL");
    element.update({ lang: "en-GB" });
    await wait();
    expect(element.quiz!.state.language).toBe("NL");
    expect(element.quiz!.t("next")).toBe("Next");
  });
});

describe("one switch per setting", () => {
  test("without a site the tool shows its own switches and follows the device", async () => {
    const element = await place();
    await openSettings(element);
    expect(switches(element)).toEqual(["display", "fit", "lang", "sound"]);
    expect(root(element).hasAttribute("data-pq-display")).toBe(false);
  });

  test("what the site passes is not offered again, halfway too", async () => {
    const element = await place();
    await openSettings(element);
    element.update(VALUES);
    await wait();
    expect(switches(element)).toEqual([]);
  });

  test("an older saved choice never wins", async () => {
    localStorage.setItem("pq-display", "dark");
    localStorage.setItem("pq-ui-language", "de");
    const element = await place({ lang: "nl", display: "light", sound: "off" });
    expect(root(element).dataset["pqDisplay"]).toBe("light");
    expect(element.quiz!.t("next")).toBe("Volgende");
    expect(element.quiz!.config.host?.sound).toBe("off");
  });

  test("its own saved choice counts without a site", async () => {
    localStorage.setItem("pq-display", "dark");
    const element = await place();
    expect(root(element).dataset["pqDisplay"]).toBe("dark");
  });

  test("the old storage key is not read", async () => {
    localStorage.setItem("pq-theme-mode", "dark");
    const element = await place();
    expect(root(element).hasAttribute("data-pq-display")).toBe(false);
  });
});

describe("the same place on another page", () => {
  test("a place taken halfway is found again, in the other language", async () => {
    const files =
      "http://localhost/q/quiz.en.quiz,http://localhost/q/quiz.nl.quiz";
    const element = await place({ src: "", filenames: files, lang: "en" });
    await halfway(element);
    const before = kept(element);
    const taken = element.place();
    expect(typeof taken).toBe("string");
    element.remove();

    const next = await place({
      src: "",
      filenames: files,
      lang: "nl",
      place: taken!,
    });
    await wait();
    const after = kept(next);
    expect({
      index: after.index,
      answers: after.answers,
      score: after.score,
    }).toEqual({
      index: before.index,
      answers: before.answers,
      score: before.score,
    });
    expect(after.timer!.totalMs).toBe(before.timer!.totalMs);
    expect(next.textContent).toContain("Welke stad?");
  });

  test("there is no place before the start, and rubbish is ignored", async () => {
    const element = await place();
    expect(element.place()).toBeNull();
    element.setAttribute("place", "{broken");
    await wait();
    expect(element.quiz!.state.index).toBe(-1);
  });
});

describe("the keyboard is shared", () => {
  const press = async (target: globalThis.Element, key: string) => {
    // A real click moves the focus along; the answer field must not keep it.
    (document.activeElement as HTMLElement | null)?.blur();
    if (target instanceof HTMLButtonElement) target.focus();
    target.dispatchEvent(
      new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
    );
    await wait();
  };
  const outside = (html: string) => {
    const box = document.createElement("div");
    box.innerHTML = html;
    document.body.append(box);
    return box.querySelector("button")!;
  };

  test("a key pressed on the site's own button is the site's", async () => {
    const element = await place();
    await halfway(element);
    const before = kept(element);
    const button = outside("<button>Light</button>");
    for (const key of ["Escape", "Enter", " ", "Home"]) {
      await press(button, key);
      expect(kept(element)).toEqual(before);
    }
  });

  test("no key goes through an open window of the site", async () => {
    const element = await place();
    await halfway(element);
    const before = kept(element);
    const button = outside("<dialog open><button>Close</button></dialog>");
    for (const key of ["ArrowLeft", "Escape", "m"]) {
      await press(button, key);
      expect(kept(element)).toEqual(before);
    }
  });

  test("after a click in the header the arrows still turn the page", async () => {
    const element = await place();
    await halfway(element);
    await press(outside("<button>Light</button>"), "ArrowLeft");
    expect(element.quiz!.state.index).toBe(0);
  });

  test("Escape in the quiz itself still goes to the end", async () => {
    const element = await place();
    await halfway(element);
    await press(root(element), "Escape");
    expect(element.quiz!.state.index).toBe(2);
  });
});

describe("a list of files is read from its own folder", () => {
  test("media sit next to the files, not next to the page", async () => {
    const element = await place({ src: "", filenames: "/other/quiz.en.quiz" });
    element.quiz!.goTo(0);
    await wait();
    expect(element.querySelector("img")?.getAttribute("src")).toBe("http://localhost/other/media/sea.webp");
  });
});
