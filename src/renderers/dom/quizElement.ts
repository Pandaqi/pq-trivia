/**
 * `<pq-trivia src="quiz.quiz">`, the drop-in element.
 *
 * Light DOM on purpose: author themes target `.pq-*` the same way whether they
 * mounted with JS or wrote a tag. One element, one quiz.
 */

import type { ParseHook, QuizConfig } from "../../core/quiz/types";
import type { Quiz } from "../../core/session/quiz";
import { findQuizFiles } from "../../platform/browser/source";
import { loaderT } from "../../i18n/loader";
import { mount, type MountMode, type Placed } from "./mount";

const ELEMENT_NAME = "pq-trivia";
const EVENTS = ["ready", "start", "progress", "finish", "error"] as const;

function truthy(value: string | null): boolean {
  return value === "" || value === "true" || value === "1" || value === "yes";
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
      "ui-language",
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
      "theme-upload",
      "auto-discover",
    ];
  }

  #placed: Placed | null = null;

  get quiz(): Quiz | null {
    return this.#placed?.quiz ?? null;
  }

  connectedCallback(): void {
    this.#boot();
  }

  disconnectedCallback(): void {
    this.#teardown();
  }

  attributeChangedCallback(): void {
    if (this.isConnected && this.#placed !== null) {
      this.#boot();
    }
  }

  #config(): QuizConfig {
    const text = (name: string): string | null => this.getAttribute(name);
    const pick = (name: string, key: keyof QuizConfig): QuizConfig => {
      const value = text(name);
      return value === null ? {} : ({ [key]: value } as QuizConfig);
    };
    const formats = text("media-formats");
    return {
      seed: text("seed") ?? "",
      shuffleQuestions: truthy(text("shuffle-questions")),
      shuffleRounds: truthy(text("shuffle-rounds")),
      ...(this.hasAttribute("theme-upload")
        ? { themeUpload: truthy(text("theme-upload")) }
        : {}),
      ...(formats === null ? {} : { mediaFormats: listOf(formats) }),
      ...pick("base-url", "url"),
      ...pick("subfolder-media", "subFolderMedia"),
      ...pick("subfolder-theme", "subFolderTheme"),
      // The host names the language of the buttons when it differs from the
      // quiz. The element never reads the embedding page.
      ...pick("ui-language", "uiLanguage"),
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
    const probes =
      truthy(this.getAttribute("auto-discover")) ||
      this.hasAttribute("filenames") ||
      this.hasAttribute("filename");
    const placed = mount(this, {
      ...(src === undefined ? {} : { src }),
      ...(lang === undefined ? {} : { lang }),
      ...(theme === undefined ? {} : { theme }),
      ...(mode === undefined ? {} : { mode }),
      config: this.#config(),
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
      this.getAttribute("file-extensions") ?? "quiz,trivia",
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
