/** The default view. One screen at a time, focus follows the heading. */

import type { JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { useTheme } from "../platform/browser/theme/useTheme";
import { ThemeAudit } from "./components/Problems";
import type { ViewRenderer } from "../../core/session/registry";
import { SessionStatus, type SessionState } from "../../core/session/session";
import type { TimerSound } from "../../core/session/timers";
import type { Quiz } from "../../core/session/quiz";
import {
  ScreenKind,
  type QuestionViewModel,
  type ScreenViewModel,
} from "../../core/session/viewModel";
import { CodeHighlightContext } from "./components/CodeBlock";
import { UiContext } from "./i18n";
import {
  DIAGNOSTIC_KEYS,
  DIAGNOSTIC_LOCALES,
} from "../../i18n/diagnosticLocales";
import { translator } from "../../i18n/dictionary";
import { uiLanguageOf } from "../../core/quiz/languageOptions";
import type { Translate } from "../../i18n/types";
import { preloadNextQuestion } from "../platform/browser/preload";
import { fitOf } from "../platform/browser/storage/fit";
import { surfaceMarks } from "../platform/browser/storage/surface";
import type { Fit } from "../../core/quiz/types";
import { EndScreen } from "./screens/EndScreen";
import { LockedScreen } from "./screens/LockedScreen";
import { MessageScreen } from "./screens/MessageScreen";
import { QuestionScreen } from "./screens/QuestionScreen";
import { ResultsScreen } from "./screens/ResultsScreen";
import { useEdgeClicks } from "./input/edgeClicks";
import { actionFor, belongsToPage, isTyping, keyMap } from "./input/keys";
import { storedHotkeys } from "../platform/browser/storage/hotkeys";
import {
  changeFontScale,
  FONT_STEP,
  quizButtons,
  showsButton,
} from "./toolbar";
import { SettingsOverlay } from "./screens/SettingsPanel";
import { SettingsToggle } from "./components/Toolbar";
import { StartScreen } from "./screens/StartScreen";
import { QuestionType } from "../../core/model/question";

/** The first thing a keyboard user can act on in a question. */
const FOCUS_SURFACE = [
  ".pq-screen-question input.pq-input:not([disabled])",
  ".pq-screen-question textarea.pq-input:not([disabled])",
  ".pq-screen-question .pq-map-surface:not(.pq-map-static)",
  ".pq-screen-question .pq-answer",
  ".pq-screen-question .pq-match-item",
  ".pq-screen-question .pq-sort-item",
  ".pq-screen-question .pq-label",
].join(", ");

/** The line above the quiz: where you are, in words. */
function screenLabel(quiz: Quiz, screen: ScreenViewModel): string {
  if (screen.kind === ScreenKind.Question) {
    if (screen.number <= 0) {
      return quiz.t("roundWord");
    }
    return quiz.t("questionOf", { index: screen.number, total: screen.total });
  }
  if (screen.kind === ScreenKind.Start) {
    return screen.title || quiz.t("untitled");
  }
  if (screen.kind === ScreenKind.Results) {
    return quiz.t("resultsLabel", { percent: screen.report.percent });
  }
  return quiz.t("endLabel");
}

/** A host view: whatever DOM they return lands in a plain host element. */
function CustomView({
  quiz,
  screen,
  renderer,
}: {
  readonly quiz: Quiz;
  readonly screen: ScreenViewModel;
  readonly renderer: ViewRenderer;
}): JSX.Element {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = host.current;
    if (element === null) {
      return;
    }
    element.replaceChildren();
    const node = renderer(screen, quiz);
    if (node instanceof Node) {
      element.append(node);
    }
  }, [quiz, screen, renderer]);
  return <div class="pq-custom-view" ref={host} />;
}

function ScreenView({
  quiz,
  screen,
  state,
  timerSound,
  settings = null,
}: {
  readonly quiz: Quiz;
  readonly screen: ScreenViewModel;
  readonly state: SessionState;
  readonly timerSound?: TimerSound | undefined;
  readonly settings?: JSX.Element | null;
}): JSX.Element {
  const override = quiz.views.get(screen.kind);
  if (override !== undefined) {
    return <CustomView quiz={quiz} screen={screen} renderer={override} />;
  }
  switch (screen.kind) {
    case ScreenKind.Start:
      return <StartScreen quiz={quiz} screen={screen} />;
    case ScreenKind.Question:
      return (
        <QuestionScreen
          quiz={quiz}
          screen={screen}
          state={state}
          timerSound={timerSound}
          settings={settings}
        />
      );
    case ScreenKind.End:
      return <EndScreen quiz={quiz} screen={screen} />;
    case ScreenKind.Results:
      return <ResultsScreen quiz={quiz} screen={screen} />;
  }
}

export function QuizApp({
  quiz,
  timerSound,
  focusScreens = true,
  defaultFit,
  awaiting = false,
}: {
  readonly quiz: Quiz;
  readonly timerSound?: TimerSound | undefined;
  /**
   * Put focus on each new screen's heading. On for a page of its own, off when
   * the player sits inside another app that owns the caret.
   */
  readonly focusScreens?: boolean | undefined;
  readonly defaultFit?: Fit | undefined;
  /** A quiz is on its way, so an empty player is loading, not empty. */
  readonly awaiting?: boolean | undefined;
}): JSX.Element {
  const [snapshot, setSnapshot] = useState(() => ({
    state: quiz.state,
    screen: quiz.currentScreen(),
  }));
  const diagnosticT = translator(
    uiLanguageOf(
      snapshot.state.language ?? quiz.config.language ?? null,
      quiz.config,
    ),
    DIAGNOSTIC_LOCALES,
  );
  const t: Translate = (key, params) =>
    DIAGNOSTIC_KEYS.has(key) ? diagnosticT(key, params) : quiz.t(key, params);
  const root = useRef<HTMLDivElement>(null);
  const lastScreenKey = useRef<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    const sync = () =>
      setSnapshot({ state: quiz.state, screen: quiz.currentScreen() });
    // A quiz that finished loading before this effect ran still needs one push.
    sync();
    return quiz.subscribe(sync);
  }, [quiz]);

  const screen = snapshot.screen;
  const themeVersion = useTheme(quiz, root, screen);
  // `screen` is a new object on every response. Its kind and question id are
  // what actually move the header, so only those may steal focus.
  const screenKey =
    screen?.kind === ScreenKind.Question
      ? `question:${screen.id}`
      : (screen?.kind ?? "none");

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      // The settings panel is modal. Escape has its own handler there.
      if (settingsOpen || event.defaultPrevented) {
        return;
      }
      // A focused input owns the keyboard. That includes shadow DOM targets,
      // where `event.target` is the host instead of the field.
      const first =
        typeof event.composedPath === "function"
          ? (event.composedPath()[0] ?? event.target)
          : event.target;
      if (isTyping(first) || isTyping(document.activeElement)) {
        return;
      }
      if (belongsToPage(event.key, first, root.current)) {
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      const config = quiz.config;
      if (config.disableKeys === true || config.disableUI === true) {
        return;
      }
      // Space and Enter on a focused button are that button's click, not a second action.
      if (
        (event.key === " " || event.key === "Enter") &&
        (event.target as HTMLElement | null)?.closest?.("button, a") !== null
      ) {
        return;
      }
      const saved = config.allowHotkeyMapping === true ? storedHotkeys() : {};
      const name = keyMap({
        ...config,
        hotkeys: { ...config.hotkeys, ...saved },
      }).get(event.key);
      if (name === undefined) {
        return;
      }
      event.preventDefault();
      // A staged question eats the first "next". The last step passes through
      // to the usual navigation, so the key never feels stuck.
      if (name === "next" && quiz.nextStep()) {
        return;
      }
      if (name === "media") {
        const media =
          root.current?.querySelector<HTMLMediaElement>("audio, video");
        if (media !== null && media !== undefined) {
          if (media.paused) {
            void media.play().catch(() => undefined);
          } else {
            media.pause();
          }
        }
        return;
      }
      if (name === "fullscreen") {
        // V2's `f`: a lightbox for an image, real fullscreen for video. The
        // element API does both, and the browser owns the way back out.
        const media =
          root.current?.querySelector<HTMLElement>("img, video") ?? null;
        if (media === null) {
          return;
        }
        if (document.fullscreenElement !== null) {
          void document.exitFullscreen().catch(() => undefined);
          return;
        }
        void media.requestFullscreen?.().catch(() => undefined);
        return;
      }
      if (name === "fontUp" || name === "fontDown") {
        changeFontScale(
          root.current,
          name === "fontUp" ? FONT_STEP : -FONT_STEP,
        );
        return;
      }
      if (config.enableSafety === true && (name === "mode" || name === "end")) {
        const message =
          name === "mode" ? quiz.t("safetyMode") : quiz.t("safetyEnd");
        if (!window.confirm(message)) {
          return;
        }
      }
      const action = actionFor(name);
      action?.(quiz);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [quiz, root, settingsOpen]);

  useEdgeClicks(quiz, settingsOpen);

  useEffect(() => {
    const previous = lastScreenKey.current;
    lastScreenKey.current = screenKey;
    // Moving screens moves the caret with it. A field that already owns the
    // caret keeps it, even if an effect lands late.
    if (!focusScreens || isTyping(document.activeElement)) {
      return;
    }
    const moved = previous !== null && previous !== screenKey;
    const field =
      moved &&
      screen?.kind === ScreenKind.Question &&
      screen.interactive &&
      !screen.revealed
        ? root.current?.querySelector<HTMLElement>(FOCUS_SURFACE)
        : null;
    const heading =
      root.current?.querySelector<HTMLElement>("[data-pq-heading]");
    (field ?? heading)?.focus();
  }, [quiz, screenKey, focusScreens]);

  useEffect(() => {
    preloadNextQuestion(quiz);
  }, [quiz, screenKey]);

  const fit = fitOf(quiz.config, defaultFit);
  if (screen === null) {
    if (quiz.locked()) {
      return (
        <div
          class="pq-quiz"
          ref={root}
          data-pq-screen="locked"
          data-fit={fit}
          {...surfaceMarks(quiz.config)}
        >
          <LockedScreen quiz={quiz} />
        </div>
      );
    }
    const { status } = snapshot.state;
    const loading =
      status === SessionStatus.Loading ||
      (awaiting && status === SessionStatus.Idle);
    const waiting = loading ? quiz.t("loading") : quiz.t("noQuiz");
    const title =
      status === SessionStatus.Error ? quiz.t("loadFailed") : waiting;
    return (
      <UiContext.Provider value={t}>
        <div class="pq-quiz" ref={root} data-fit={fit}
          {...surfaceMarks(quiz.config)}>
          <MessageScreen
            title={title}
            messages={quiz.diagnostics()}
            waiting={loading}
          />
        </div>
      </UiContext.Provider>
    );
  }

  // The Start block's `Buttons` gates the panel on every screen, like V2.
  const startButtons = quizButtons(quiz);
  const settingsAllowed =
    showsButton(startButtons, "settings") &&
    quiz.config.disableUI !== true &&
    quiz.config.hideDefaultSettings !== true;
  const quizIsEmpty =
    screen.kind !== ScreenKind.Results &&
    quiz.state.plan !== null &&
    quiz.state.plan.total === 0;
  // A question slide has a strip of its own, so the button joins it. Every
  // other screen gets the floating copy in the corner, where nothing sits.
  const inStrip =
    settingsAllowed &&
    screen.kind === ScreenKind.Question &&
    screen.type !== QuestionType.Section &&
    quiz.views.get(screen.kind) === undefined;
  const settingsButton = settingsAllowed ? (
    <SettingsToggle
      open={settingsOpen}
      onToggle={() => setSettingsOpen((value) => !value)}
      label={quiz.t("settings")}
      iconOnly={quiz.config.settingsDisplay === "icon"}
    />
  ) : null;

  const label = screenLabel(quiz, screen);

  return (
    <div
      class="pq-quiz"
      ref={root}
      data-pq-screen={screen.kind}
      data-fit={fit}
          {...surfaceMarks(quiz.config)}
    >
      <p class="pq-live" aria-live="polite">
        {label}
      </p>
      {/* The start screen says it in its own flow; a strip above the slide
          would sit half off-screen on a page with nothing to play. */}
      {quizIsEmpty && screen.kind !== ScreenKind.Start ? (
        <p class="pq-warning" role="status">
          {quiz.t("emptyQuiz")}
        </p>
      ) : null}
      {settingsAllowed && !inStrip ? settingsButton : null}

      <UiContext.Provider value={t}>
        <ThemeAudit
          key={themeVersion}
          revision={`${themeVersion}:${screenKey}`}
          enabled={quiz.config.themeAudit !== false}
        />
        <CodeHighlightContext.Provider
          value={quiz.config.codeHighlight === true}
        >
          {/* Each question is a new screen, so its entrance animation plays.
              Without the key, Preact reuses one <main data-thing="panel"> and the transition is
              only ever seen once. */}
          <ScreenView
            key={
              screen.kind === ScreenKind.Question
                ? `${screen.kind}:${screen.id}`
                : screen.kind
            }
            quiz={quiz}
            screen={screen}
            state={snapshot.state}
            timerSound={timerSound}
            settings={inStrip ? settingsButton : null}
          />
          {settingsOpen ? (
            <SettingsOverlay
              quiz={quiz}
              seed={quiz.state.plan?.seed ?? ""}
              onClose={() => setSettingsOpen(false)}
            />
          ) : null}
        </CodeHighlightContext.Provider>
      </UiContext.Provider>
    </div>
  );
}
export type { QuestionViewModel };
