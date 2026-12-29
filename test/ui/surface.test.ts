import { afterEach, beforeAll, afterAll, describe, expect, test } from "bun:test";
import { Quiz } from "../../src/core/quiz/class";
import { mountQuiz, type MountedQuiz } from "../../src/ui/preact/mount";
import { installDom, type TestDom } from "./dom";

const TEXT = (head = "") => `# Surface
seed => surface
${head}
## Round one

### Type your answer.
answers => Something
`;

let dom: TestDom;
let mounted: MountedQuiz | null = null;

const settle = () => new Promise((resolve) => setTimeout(resolve, 30));

async function open(head: string, config: Record<string, unknown> = {}): Promise<HTMLElement> {
  const host = document.createElement("div");
  document.body.append(host);
  const quiz = new Quiz({ text: TEXT(head), config });
  mounted = mountQuiz(quiz, host, { attempts: false, printSheet: false });
  await quiz.loading;
  await settle();
  return host.querySelector<HTMLElement>(".pq-quiz")!;
}

async function openSettings(): Promise<void> {
  document.querySelector<HTMLButtonElement>(".pq-settings-toggle")!.click();
  await settle();
}

const box = (name: string) => document.querySelector<HTMLInputElement>(`input[data-switch="${name}"]`);

beforeAll(() => {
  dom = installDom();
});

afterEach(async () => {
  mounted?.destroy();
  mounted = null;
  await settle();
  document.body.replaceChildren();
  localStorage.clear();
});

afterAll(() => dom.uninstall());

describe("seamless and progress bar", () => {
  test("a quiz is framed and shows its progress bar unless told otherwise", async () => {
    const root = await open("");
    expect(root.hasAttribute("data-pq-seamless")).toBe(false);
    expect(root.getAttribute("data-pq-progress-bar")).toBe(null);
  });

  test("the quiz file sets both", async () => {
    const root = await open("seamless => yes\nprogress-bar => no\n");
    expect(root.hasAttribute("data-pq-seamless")).toBe(true);
    expect(root.getAttribute("data-pq-progress-bar")).toBe("off");
  });

  test("the player's choice beats the file and is remembered", async () => {
    localStorage.setItem("pq-seamless", "no");
    localStorage.setItem("pq-progress-bar", "yes");
    const root = await open("seamless => yes\nprogress-bar => no\n");
    expect(root.hasAttribute("data-pq-seamless")).toBe(false);
    expect(root.getAttribute("data-pq-progress-bar")).toBe(null);
  });

  test("the settings panel switches both and stores the choice", async () => {
    const root = await open("progress-bar => yes\n");
    await openSettings();
    box("seamless")!.click();
    box("progress-bar")!.click();
    await settle();
    expect(root.hasAttribute("data-pq-seamless")).toBe(true);
    expect(root.getAttribute("data-pq-progress-bar")).toBe("off");
    expect(localStorage.getItem("pq-seamless")).toBe("yes");
    expect(localStorage.getItem("pq-progress-bar")).toBe("no");
  });

  test("without a bar on the page there is no bar switch", async () => {
    await open("");
    await openSettings();
    expect(box("seamless")).not.toBe(null);
    expect(box("progress-bar")).toBe(null);
  });
});

describe("the element's attributes", () => {
  const element = async (attributes: string, head = "") => {
    const { defineQuizElement } = await import("../../src/ui/dom/quizElement");
    defineQuizElement();
    const src = `data:text/plain,${encodeURIComponent(TEXT(head))}`;
    document.body.innerHTML = `<pq-trivia ${attributes} src="${src}"></pq-trivia>`;
    const tag = document.querySelector<HTMLElement & { quiz: Quiz }>("pq-trivia")!;
    for (let attempt = 0; attempt < 100 && !tag.quiz.state.plan; attempt += 1) await settle();
    return tag;
  };

  test("seamless and progress-bar are read", async () => {
    const tag = await element('seamless="yes" progress-bar="no"');
    expect(tag.quiz.config.seamless).toBe(true);
    expect(tag.quiz.config.progressBar).toBe(false);
    tag.remove();
  });

  test("progress-bar auto says there is a bar and leaves the choice to the file", async () => {
    const tag = await element('progress-bar="auto"', "progress-bar => no\n");
    expect(tag.quiz.config.progressBar).toBe(false);
    expect(tag.quiz.config.hasProgressBar).toBe(true);
    tag.remove();
  });
});
