/**
 * One file. `dist/v3/pq-trivia.min.js`.
 *
 * Drop it next to an `index.html`, point a script tag at it, put the quiz in a
 * `<script id="quiz-text" type="text/plain">`, and open the page. The theme is
 * inside the bundle: no stylesheet, no fonts, no second request.
 *
 * Live play is in here too, because "open one file and run a quiz night" is the
 * whole point. The room code is generated when you press the button; nobody
 * types one.
 *
 * Trystero is inlined too, so a room works between devices with nothing else
 * installed. A page with its own signal stack can still call
 * `PQTrivia.registerTrystero(module)` before opening a room.
 */

import neutral from "@thewaywardmelody/wayward-syntax/theme/neutral.css" with { type: "text" };
import fonts from "@thewaywardmelody/wayward-syntax/theme/neutral-font.css" with { type: "text" };
import paperBase from "../themes/paper.base.css" with { type: "text" };
import paperAnswers from "../themes/paper.answers.css" with { type: "text" };
import paperControls from "../themes/paper.controls.css" with { type: "text" };
import paperInteractive from "../themes/paper.interactive.css" with { type: "text" };
import paperLive from "../themes/paper.live.css" with { type: "text" };
import printForms from "../themes/print.forms.css" with { type: "text" };
import printPages from "../themes/print.pages.css" with { type: "text" };
import printQuestions from "../themes/print.questions.css" with { type: "text" };

import { buildQuiz } from "../core/model/quiz";
import { planQuiz } from "../core/plan/plan";
import { translator } from "../i18n/dictionary";
import { LIVE_LOCALES } from "../i18n/liveLocales";
import { parse } from "../core/syntax/parser";
import { format } from "../core/syntax/serialize";
import { Quiz, createQuiz } from "../core/session/quiz";
import { ScreenKind } from "../core/session/viewModel";
import { VERSION } from "../core/version";
import {
  codeFromUrl,
  createRoomCode,
  joinUrl,
  normalizeRoomCode,
} from "../multiplayer/code";
import { createBroadcastTransport } from "../multiplayer/transport/broadcast";
import {
  createTrysteroTransport,
  registerTrysteroModule,
} from "../multiplayer/transport/trystero";
import type { RoomTransport } from "../multiplayer/transport/types";
import { LiveRole } from "../multiplayer/types";
import {
  mountJoinDialog,
  type MountedJoinDialog,
} from "../multiplayer/ui/JoinDialog";
import { mountLive, type MountedLive } from "../multiplayer/ui/mountLive";
import { browserAnswerKey } from "../ui/platform/answerKey";
import {
  loadTheme,
  resolveThemeFolder,
  setTheme,
  themeFromFiles,
  themeFromText,
} from "../ui/platform/browser/theme";
import { applyShareOrder } from "../ui/platform/browser/exports";
import { mountPrintSheet, mountQuiz } from "../ui/preact/mount";
import { defineQuizElement } from "../ui/dom/quizElement";

const PAPER = [
  fonts,
  neutral,
  paperBase,
  paperAnswers,
  paperControls,
  paperInteractive,
  paperLive,
].join("\n\n");

const PRINT = [printPages, printQuestions, printForms].join("\n\n");

/** One namespace for every one-file room. Codes keep quizzes apart. */
const APP_ID = "pq-trivia";

/** The quiz mount and the live mount, so a host can go back and forth. */
let quizHost: HTMLElement | null = null;
let liveHost: HTMLElement | null = null;
let transport: RoomTransport | null = null;

/** Trystero, with a same-browser fallback when WebRTC is unavailable. */
async function transportFor(): Promise<RoomTransport> {
  if (transport !== null) {
    return transport;
  }
  try {
    transport = await createTrysteroTransport({ appId: APP_ID });
  } catch {
    transport = createBroadcastTransport();
  }
  return transport;
}

/** The one place the bundle writes to the page before mounting. */
function injectStyles(): void {
  if (typeof document === "undefined") {
    return;
  }
  // A one-file quiz owns the page. No body margin, or 100dvh grows a scrollbar.
  if (document.getElementById("pq-page") === null) {
    const page = document.createElement("style");
    page.id = "pq-page";
    page.textContent = "html, body { margin: 0; height: 100%; }";
    document.head.append(page);
  }
  if (document.getElementById("pq-theme")) {
    return;
  }
  const screen = document.createElement("style");
  screen.id = "pq-theme";
  screen.textContent = PAPER;
  document.head.append(screen);

  const print = document.createElement("style");
  print.id = "pq-theme-print";
  print.media = "print";
  print.textContent = PRINT;
  document.head.append(print);
}

function liveTarget(): HTMLElement | null {
  if (typeof document === "undefined" || quizHost === null) {
    return null;
  }
  if (liveHost === null) {
    liveHost = document.createElement("div");
    liveHost.className = "pq-quiz";
    quizHost.after(liveHost);
  }
  quizHost.hidden = true;
  liveHost.hidden = false;
  return liveHost;
}

function backToQuiz(button: HTMLElement, mounted: MountedLive): void {
  mounted.destroy();
  button.remove();
  if (quizHost !== null) {
    quizHost.hidden = false;
  }
  if (liveHost !== null) {
    liveHost.hidden = true;
  }
}

/**
 * Open a room and show the host screen. No code asked for, none remembered:
 * every night gets a fresh one.
 */
export async function startLive(options: {
  readonly quiz: Quiz;
  readonly code?: string;
}): Promise<MountedLive | null> {
  const target = liveTarget();
  if (target === null || typeof document === "undefined") {
    return null;
  }
  const code = normalizeRoomCode(options.code ?? createRoomCode());
  const mounted = mountLive({
    target,
    role: LiveRole.Host,
    code,
    quiz: options.quiz,
    transport: await transportFor(),
    joinLink: joinUrl(code),
  });
  const exit = document.createElement("button");
  exit.type = "button";
  exit.className = "pq-link";
  exit.textContent = translator(
    options.quiz.config.language,
    LIVE_LOCALES,
  )("liveBackToQuiz");
  exit.addEventListener("click", () => backToQuiz(exit, mounted));
  target.after(exit);
  return mounted;
}

/** A shared link lands here: `?pq-live=ABCD` is a seat in the room. */
export async function joinLive(
  code: string,
  target: HTMLElement | null = quizHost,
): Promise<MountedLive | null> {
  if (target === null) {
    return null;
  }
  return mountLive({
    target,
    role: LiveRole.Player,
    code: normalizeRoomCode(code),
    transport: await transportFor(),
    joinLink: joinUrl(code),
  });
}

/**
 * Open the join card: a code, a name, and the room. The card sits above the
 * quiz, so a host can hand the same laptop to a player without a second file.
 */
export function openJoinDialog(options?: {
  readonly quiz?: Quiz;
}): MountedJoinDialog | null {
  if (typeof document === "undefined") {
    return null;
  }
  const overlay = document.createElement("div");
  overlay.className = "pq-join-root";
  document.body.append(overlay);
  let dialog: MountedJoinDialog | null = null;
  const close = (): void => {
    dialog?.destroy();
    overlay.remove();
  };
  dialog = mountJoinDialog({
    target: overlay,
    language: options?.quiz?.config.language ?? null,
    onClose: close,
    onJoin: (code, name) => {
      close();
      void joinAsPlayer(code, name, options?.quiz?.config.language ?? null);
    },
  });
  return dialog;
}

/** A player on this page. The quiz steps aside; the room takes the screen. */
async function joinAsPlayer(
  code: string,
  name: string,
  language: string | null,
): Promise<MountedLive | null> {
  const target = liveTarget();
  if (target === null) {
    return null;
  }
  const mounted = mountLive({
    target,
    role: LiveRole.Player,
    code: normalizeRoomCode(code),
    name,
    transport: await transportFor(),
    joinLink: joinUrl(code),
  });
  const exit = document.createElement("button");
  exit.type = "button";
  exit.className = "pq-link";
  exit.textContent = translator(language, LIVE_LOCALES)("liveBackToQuiz");
  exit.addEventListener("click", () => backToQuiz(exit, mounted));
  target.after(exit);
  return mounted;
}

/**
 * Both live buttons belong on the start screen. A question slide is for
 * questions, not for re-opening a room or joining one halfway through.
 */
function attachLiveAction(quiz: Quiz): void {
  let remove: (() => void) | null = null;
  const sync = (): void => {
    const onStart =
      quiz.currentScreen()?.kind === ScreenKind.Start &&
      (quiz.state.plan?.total ?? 0) > 0;
    if (onStart && remove === null) {
      const goLive = quiz.actions.add({
        id: "live",
        label: quiz.t("goLive"),
        run: () => void startLive({ quiz }),
      });
      const joinLive = quiz.actions.add({
        id: "join-live",
        label: quiz.t("joinLive"),
        run: () => void openJoinDialog({ quiz }),
      });
      remove = () => {
        goLive();
        joinLive();
      };
      return;
    }
    if (!onStart && remove !== null) {
      remove();
      remove = null;
    }
  };
  sync();
  quiz.subscribe(sync);
}

/** `<script id="quiz-text" type="text/plain">` is the whole quiz. */
function boot(): void {
  if (typeof document === "undefined") {
    return;
  }
  const source = document.getElementById("quiz-text");
  // No quiz in the page is fine. An empty draft opens the start screen, which
  // is where the buttons to insert a quiz file and a theme live.
  const text = source?.textContent ?? "";
  const join = codeFromUrl(location.search);
  const bare = document.documentElement.dataset["pqBoot"] === "off";
  if (bare || document.querySelector("pq-trivia") !== null) {
    return;
  }
  const host = document.createElement("div");
  host.className = "pq-host";
  quizHost = host;
  if (source === null) {
    document.body.append(host);
  } else {
    source.after(host);
  }
  // A phone that opened the join link needs no questions of its own.
  if (join !== null) {
    void joinLive(join, host);
    return;
  }
  const quiz = new Quiz({ config: { answersKey: browserAnswerKey } });
  mountQuiz(quiz, host, { defaultFit: "window" });
  // The quiz of this page, for whoever wants to steer it.
  api.current = quiz;
  attachLiveAction(quiz);
  void quiz.load({ type: "text", text, file: "inline" }).then(() => {
    // `?seed=music-night&shuffle=1` is the same quiz, not the same answers.
    applyShareOrder(quiz);
    // A bundle writes its theme into the page.
    const carried = document.getElementById("quiz-theme");
    if (carried !== null) {
      const folder = carried.dataset["folder"] ?? "themes/";
      setTheme(themeFromText(carried.textContent ?? "", folder));
      return;
    }
    const name = quiz.meta?.theme;
    if (name === null || name === undefined || name.trim().length === 0) {
      return;
    }
    void loadTheme(resolveThemeFolder(name))
      .then(setTheme)
      .catch(() => undefined);
  });
}

const api = {
  VERSION,
  Quiz,
  createQuiz,
  mountQuiz,
  mountPrintSheet,
  current: null as Quiz | null,
  mountLive,
  mountJoinDialog,
  startLive,
  joinLive,
  openJoinDialog,
  createRoomCode,
  registerTrystero: registerTrysteroModule,
  defineQuizElement,
  parse,
  format,
  buildQuiz,
  planQuiz,
  loadTheme,
  themeFromFiles,
  themeFromText,
  setTheme,
  boot,
};

(globalThis as unknown as Record<string, unknown>)["PQTrivia"] = api;

injectStyles();

if (typeof customElements !== "undefined") {
  defineQuizElement();
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
}

export { api };
