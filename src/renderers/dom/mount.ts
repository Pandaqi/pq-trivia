/**
 * One call to place a quiz on a page, with the events every tool in the family
 * has. The element is a thin wrapper around this.
 *
 * This is the lean path: one fetch, sync parsing. Manifests, worker parsing
 * and the IndexedDB cache live in `@pandaqi/pq-trivia/browser`, for hosts who ask.
 */

import { describe } from "../../core/describe";
import { isEncryptedQuiz } from "../../core/export/embedded";
import type { LoadInput, ParseHook, QuizConfig } from "../../core/quiz/types";
import { createQuiz, type Quiz } from "../../core/session/quiz";
import { SessionStatus, type SessionState } from "../../core/session/session";
import { browserAnswerKey } from "../../platform/answerKey";
import { fetchText } from "../../platform/browser/fetchText";
import {
  loadTheme,
  resolveThemeFolder,
  setTheme,
} from "../../platform/browser/theme";
import { mountPrintSheet, mountQuiz } from "../preact/mount";

export type MountMode = "play" | "teach" | "test" | "print";

export interface PlaceOptions {
  /** Where the quiz file is. */
  readonly src?: string;
  /** Or the quiz itself. */
  readonly text?: string;
  /** Language of the quiz and of the buttons around it. */
  readonly lang?: string;
  /** A theme folder or stylesheet. */
  readonly theme?: string;
  /** `test` hides answers until the end, `print` shows paper. */
  readonly mode?: MountMode;
  /** Remember answers under this name. Nothing is kept without it. */
  readonly storageKey?: string;
  readonly config?: QuizConfig;
  /** Set by a host that wants worker parsing, e.g. from `./browser`. */
  readonly parseText?: ParseHook | null;
  /** Fetch the files some other way. Used when there is no `src` or `text`. */
  readonly load?: (quiz: Quiz) => Promise<void>;
}

export interface QuizEvents {
  ready: Record<string, never>;
  start: Record<string, never>;
  progress: { index: number; total: number };
  finish: { id: string; score?: number; total?: number; seconds: number };
  error: { message: string };
}

export interface Placed {
  readonly quiz: Quiz;
  on<Name extends keyof QuizEvents>(
    name: Name,
    listener: (detail: QuizEvents[Name]) => void,
  ): () => void;
  destroy(): void;
}

/** A fetched file is either the quiz syntax or an embedded JSON quiz. */
function payloadOf(text: string, source: string): LoadInput {
  if (!text.trimStart().startsWith("{")) {
    return { type: "text", text, file: source };
  }
  const data = JSON.parse(text) as unknown;
  return isEncryptedQuiz(data)
    ? { type: "encrypted", data }
    : { type: "inline", data };
}

/** A base URL always ends in a slash, so `new URL("media/x", base)` works. */
function asFolder(url: URL): string {
  return url.href.endsWith("/") ? url.href : `${url.href}/`;
}

/**
 * The folder the quiz file lives in, absolute. Relative media and theme paths
 * start there, not at the host page: a translated page (`/nl/quizzes/x/`) that
 * embeds `/quizzes/x/quiz.quiz` would otherwise look for
 * `/nl/quizzes/x/media/...` and miss every file.
 */
function folderOf(path: string, from = "."): string | null {
  try {
    return asFolder(new URL(from, new URL(path, document.baseURI)));
  } catch {
    return null;
  }
}

function configFor(options: PlaceOptions): QuizConfig {
  const { src, lang, theme, mode, config } = options;
  // An explicit base wins; otherwise the quiz file's own folder is the base,
  // so nothing depends on how the host page happens to be addressed.
  const base =
    config?.url === undefined
      ? src === undefined
        ? null
        : folderOf(src)
      : folderOf(config.url, "");
  return {
    answersKey: browserAnswerKey,
    ...(lang === undefined ? {} : { languageDefault: lang, uiLanguage: lang }),
    ...(theme === undefined ? {} : { theme }),
    ...(mode === "test" ? { restricted: true } : {}),
    ...config,
    ...(base === null ? {} : { url: base }),
  };
}

/** Turns state changes into the family's events. */
function watch(
  quiz: Quiz,
  id: () => string,
  emit: <Name extends keyof QuizEvents>(
    name: Name,
    detail: QuizEvents[Name],
  ) => void,
): () => void {
  let index = -1;
  let started = false;
  let finished = false;
  let startedAt = 0;
  return quiz.subscribe((state: SessionState) => {
    const total = state.plan?.total ?? 0;
    if (state.status === SessionStatus.Playing) {
      finished = false;
      if (!started) {
        started = true;
        startedAt = state.startedAt ?? Date.now();
        emit("start", {});
      }
      if (state.index !== index) {
        index = state.index;
        emit("progress", { index, total });
      }
    }
    if (state.status === SessionStatus.Finished && !finished) {
      finished = true;
      started = false;
      index = -1;
      const report = state.report;
      emit("finish", {
        id: id(),
        ...(report === null
          ? {}
          : { score: report.points, total: report.maxPoints }),
        seconds: Math.round((Date.now() - (startedAt || Date.now())) / 1000),
      });
    }
  });
}

/** A theme named in the file, when the host named none. */
async function headerTheme(quiz: Quiz): Promise<void> {
  const name = quiz.meta?.theme?.trim() ?? "";
  if (name.length === 0 || (quiz.config.theme ?? "") !== "") {
    return;
  }
  const root = quiz.config.subFolderTheme ?? "themes/";
  const folder = name.includes("/") ? name : `${root}${name}/`;
  try {
    const base = quiz.config.url ?? "";
    const path = base.length === 0 ? folder : new URL(folder, base).href;
    setTheme(await loadTheme(resolveThemeFolder(path)));
  } catch (error) {
    console.warn(`[pq-trivia] Theme ${folder} could not load: ${String(error)}`);
  }
}

export function mount(element: Element, options: PlaceOptions = {}): Placed {
  const host = element.ownerDocument.createElement("div");
  host.className = "pq-host";
  element.replaceChildren(host);

  const quiz = createQuiz({
    config: configFor(options),
    ...(options.parseText ? { parseText: options.parseText } : {}),
  });
  const listeners = new Map<string, Set<(detail: never) => void>>();
  let gone = false;
  let id = "";

  const emit = <Name extends keyof QuizEvents>(
    name: Name,
    detail: QuizEvents[Name],
  ): void => {
    if (gone) return;
    for (const listener of listeners.get(name) ?? []) {
      (listener as (value: QuizEvents[Name]) => void)(detail);
    }
  };
  const fail = (error: unknown): void => {
    if (gone) return;
    const message = error instanceof Error ? error.message : String(error);
    quiz.fail(message);
    emit("error", { message });
  };

  const printing = options.mode === "print";
  // An element on someone else's page: never rename their tab or relabel
  // their document. The host states the language and owns the head.
  const view = printing
    ? mountPrintSheet(quiz, host)
    : mountQuiz(quiz, host, {
        keepHead: true,
        attempts: options.storageKey !== undefined,
      });
  const unwatch = watch(quiz, () => id, emit);

  const load = async (): Promise<void> => {
    if (options.src === undefined && options.text === undefined) {
      if (options.load === undefined) return;
      await options.load(quiz);
    } else {
      const text = options.text ?? (await fetchText(options.src ?? ""));
      if (gone) return;
      id = text.trimStart().startsWith("{") ? "" : describe(text).id;
      await quiz.load(payloadOf(text, options.src ?? "quiz.quiz"));
    }
    if (gone) return;
    await headerTheme(quiz);
    emit("ready", {});
  };
  // Starts after `mount` has returned, so a host can listen first.
  queueMicrotask(() => {
    if (!gone) void load().catch(fail);
  });

  return {
    quiz,
    on(name, listener) {
      const set = listeners.get(name) ?? new Set();
      set.add(listener as (detail: never) => void);
      listeners.set(name, set);
      return () => set.delete(listener as (detail: never) => void);
    },
    destroy() {
      if (gone) return;
      gone = true;
      unwatch();
      view.destroy();
      quiz.destroy();
      host.remove();
    },
  };
}
