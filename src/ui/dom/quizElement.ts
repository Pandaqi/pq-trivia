/**
 * `<pq-trivia src="quiz.quiz">`, the drop-in element.
 *
 * Light DOM on purpose: author themes target `.pq-*` the same way whether they
 * mounted with JS or wrote a tag. One element, one quiz.
 */

import { ALL_EXTENSIONS } from "../../core/values/files";
import type { ParseHook, QuizConfig } from "../../core/quiz/types";
import type { Quiz } from "../../core/session/quiz";
import { findQuizFiles } from "../platform/browser/source";
import { loaderT } from "../../i18n/loader";
import { HOST_NAMES } from "../../core/values/host";
import {
  mount,
  type MountMode,
  type Placed,
  type Settings,
  type SettingsChange,
} from "./mount";

const ELEMENT_NAME = "pq-trivia";
const EVENTS = ["ready", "start", "progress", "finish", "error"] as const;

function truthy(value: string | null): boolean {
  return value === "" || value === "true" || value === "1" || value === "yes";
}

function choice(value: string | null): boolean | undefined {
  if (value === null) return undefined;
  if (truthy(value)) return true;
  return ["false", "0", "no", "off"].includes(value) ? false : undefined;
}

function listOf(value: string): string[] {
  return value
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);
}

export class QuizElement extends HTMLElement {
  /** Set by a host that wants worker parsing, e.g. from `@pandaqi/pq-trivia/browser`. */
  static parser: ParseHook | null = null;

  static get observedAttributes(): readonly string[] {
    return [
      "src",
      "lang",
      "theme",
      "mode",
      "display",
      "motion",
      "sound",
      "fit",
      "seamless",
      "progress-bar",
      "place",
      "filenames",
      "filename",
      "file-extensions",
      "questions-folder",
      "base-url",
      "subfolder-media",
      "subfolder-theme",
      "media-formats",
      "settings-display",
      "seed",
      "shuffle-questions",
      "shuffle-rounds",
      "question-limit",
      "theme-upload",
      "auto-discover",
    ];
  }

  #placed: Placed | null = null;

  get quiz(): Quiz | null {
    return this.#placed?.quiz ?? null;
  }

  /** The settings as the page passed them. */
  get settings(): Settings | undefined {
    return this.#placed?.settings;
  }

  /** The attributes are the truth, so this only writes them. */
  update(change: SettingsChange): void {
    for (const name of [...HOST_NAMES, "theme"] as const) {
      const value = change[name];
      if (value === null) this.removeAttribute(name);
      else if (value !== undefined) this.setAttribute(name, value);
    }
  }

  /** Where the reader is, to hand to the `place` attribute of another page. */
  place(): string | null {
    return this.#placed?.place() ?? null;
  }

  connectedCallback(): void {
    this.#boot();
  }

  disconnectedCallback(): void {
    this.#teardown();
  }

  attributeChangedCallback(
    name: string,
    before: string | null,
    value: string | null,
  ): void {
    if (!this.isConnected || this.#placed === null || before === value) {
      return;
    }
    // A setting changes what is on screen. Anything else is another quiz.
    if (name === "theme" || (HOST_NAMES as readonly string[]).includes(name)) {
      this.#placed.update({ [name]: value });
    } else if (name !== "place") {
      this.#boot();
    } else if (value !== null) {
      this.#placed.resume(value);
      this.removeAttribute(name);
    }
  }

  /**
   * A list with absolute addresses says where the quiz lives, like `src` does.
   * Relative names already start at the page, so those are left alone.
   */
  #filesBase(): QuizConfig {
    const first = listOf(this.getAttribute("filenames") ?? "")[0];
    if (this.hasAttribute("src") || !first || !/^(\/|[a-z]+:)/i.test(first)) {
      return {};
    }
    return { url: new URL(".", new URL(first, this.ownerDocument.baseURI)).href };
  }

  #config(): QuizConfig {
    const text = (name: string): string | null => this.getAttribute(name);
    const pick = (name: string, key: keyof QuizConfig): QuizConfig => {
      const value = text(name);
      return value === null ? {} : ({ [key]: value } as QuizConfig);
    };
    const formats = text("media-formats");
    const seamless = choice(text("seamless"));
    const progressBar = choice(text("progress-bar"));
    return {
      seed: text("seed") ?? "",
      shuffleQuestions: truthy(text("shuffle-questions")),
      shuffleRounds: truthy(text("shuffle-rounds")),
      ...(Number(text("question-limit")) > 0
        ? { questionLimit: Number(text("question-limit")) }
        : {}),
      ...(this.hasAttribute("theme-upload")
        ? { themeUpload: truthy(text("theme-upload")) }
        : {}),
      ...(formats === null ? {} : { mediaFormats: listOf(formats) }),
      ...(seamless === undefined ? {} : { seamless }),
      ...(progressBar === undefined ? {} : { progressBar }),
      ...(this.hasAttribute("progress-bar") ? { hasProgressBar: true } : {}),
      ...pick("base-url", "url"),
      ...pick("subfolder-media", "subFolderMedia"),
      ...pick("subfolder-theme", "subFolderTheme"),
      ...pick("settings-display", "settingsDisplay"),
    };
  }

  #boot(): void {
    this.#teardown();
    const attribute = (name: string): string | undefined =>
      this.getAttribute(name) ?? undefined;
    const src = attribute("src");
    const lang = attribute("lang");
    const theme = attribute("theme");
    const mode = attribute("mode") as MountMode | undefined;
    // The numbered probe is opt-in. Explicit names still work: a page that
    // writes `filenames` has already said which files it wants.
    const place = attribute("place");
    this.removeAttribute("place");
    const probes =
      truthy(this.getAttribute("auto-discover")) ||
      this.hasAttribute("filenames") ||
      this.hasAttribute("filename");
    const placed = mount(this, {
      ...(src === undefined ? {} : { src }),
      ...(lang === undefined ? {} : { lang }),
      ...(place === undefined ? {} : { place }),
      // The element never reads the embedding page: it is told.
      ...Object.fromEntries(
        ["display", "motion", "sound", "fit"].map((name) => [name, attribute(name)]),
      ),
      ...(theme === undefined ? {} : { theme }),
      ...(mode === undefined ? {} : { mode }),
      config: { ...this.#filesBase(), ...this.#config() },
      parseText: QuizElement.parser,
      ...(probes ? { load: (quiz: Quiz) => this.#loadProbed(quiz) } : {}),
    });
    for (const name of EVENTS) {
      placed.on(name, (detail) =>
        this.dispatchEvent(new CustomEvent(name, { detail })),
      );
    }
    this.#placed = placed;
  }

  /**
   * `filenames` exactly, or `questions-0.quiz`, `questions-1.quiz`, ...
   * until a number is missing.
   */
  async #loadProbed(quiz: Quiz): Promise<void> {
    const names = listOf(this.getAttribute("filenames") ?? "");
    const extensions = listOf(
      this.getAttribute("file-extensions") ?? ALL_EXTENSIONS.join(","),
    ).map((extension) => extension.replace(/^\./, ""));
    const pattern = this.getAttribute("filename") ?? "questions";
    const files = await findQuizFiles({
      base: quiz.config.url ?? "",
      folder: this.getAttribute("questions-folder") ?? "",
      questions: names.length === 0 ? [`${pattern}-*`] : names,
      extensions,
    });
    if (files.length === 0) {
      throw new Error(
        loaderT(quiz.state.language ?? quiz.config.language)("loaderNoFiles", {
          pattern,
        }),
      );
    }
    await quiz.load({ type: "files", files });
  }

  #teardown(): void {
    this.#placed?.destroy();
    this.#placed = null;
  }
}

/** Safe to call twice. Returns the element constructor. */
export function defineQuizElement(): CustomElementConstructor {
  const existing = customElements.get(ELEMENT_NAME);
  if (existing !== undefined) {
    return existing;
  }
  customElements.define(ELEMENT_NAME, QuizElement);
  return QuizElement;
}
