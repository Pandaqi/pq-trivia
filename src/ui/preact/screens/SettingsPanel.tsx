/**
 * One settings panel, reachable from every screen.
 *
 * Every group folds, and every group does one thing. Print, exports and the
 * quiz file live here too, so no setting is behind three slides and a screen
 * you have to reach first.
 */

import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";

import {
  AnswerLabels,
  ThemeMode,
  type Fit,
} from "../../../core/quiz/types";
import type { Quiz } from "../../../core/session/quiz";
import { bubbleIsOpen, dismissBubbles } from "../../../shared/bubble";
import { PlayMode } from "../../../core/session/session";
import { TeamSetup } from "../components/Teams";
import { ExportPanel } from "./ExportPanel";
import { HoverNote, SettingsSection } from "./Info";
import { InsertQuizFile, ThemePicker } from "./StartScreen";
import {
  setStoredDisplay,
  storedDisplay,
} from "../../platform/browser/display";
import {
  fitOf,
  setStoredFit,
} from "../../platform/browser/storage/fit";
import { useT } from "../i18n";
import { includedRounds } from "../../settings/includedRounds";
import { pinnedActions, TOOLBAR_ACTIONS } from "../toolbar";
import { KeyMapPanel } from "../../forms/KeyMapPanel";
import { SurfaceSettings } from "../../settings/SurfaceSettings";
import { PlaySettings } from "../../settings/PlaySettings";
import {
  setStoredUiLanguage,
  storedUiLanguage,
} from "../../platform/browser/storage/uiLanguage";
import { ThemeAuditToggle } from "../components/Problems";
import { builtinLanguages } from "../../../i18n/dictionary";
import { languageName } from "../../../i18n/codes";

export function SettingsPanel({
  quiz,
  seed,
  onClose,
}: {
  readonly quiz: Quiz;
  readonly seed: string;
  readonly onClose?: () => void;
}): JSX.Element {
  const t = useT();
  const [draftSeed, setDraftSeed] = useState(seed);
  // What the page around the quiz passed is not offered again.
  const host = quiz.config.host ?? {};
  const quizLanguage = quiz.state.language ?? "";
  const [uiLanguage, setUiLanguage] = useState(
    storedUiLanguage() ?? quiz.config.uiLanguage ?? "",
  );
  const quizLanguages = quiz.languages();
  const uiLanguages = builtinLanguages();
  const [questions, setQuestions] = useState(
    quiz.config.shuffleQuestions ?? false,
  );
  const [rounds, setRounds] = useState(quiz.config.shuffleRounds ?? false);
  const [sound, setSound] = useState(quiz.config.timerSound === true);
  const [mode, setMode] = useState<ThemeMode>(
    storedDisplay() ?? quiz.config.themeMode ?? ThemeMode.Auto,
  );
  const [fit, setFit] = useState<Fit>(fitOf(quiz.config));
  const [included, setIncluded] = useState(() => includedRounds(quiz));
  const [labels, setLabels] = useState<AnswerLabels>(
    quiz.config.answerLabels ?? AnswerLabels.Letters,
  );
  const [icons, setIcons] = useState(quiz.config.metadataIcons !== false);
  const [typeHints, setTypeHints] = useState(
    quiz.config.questionTypeHints !== false,
  );
  const [sources, setSources] = useState(quiz.config.showSources === true);
  const [pinned, setPinned] = useState<readonly string[]>(() => [
    ...pinnedActions(quiz),
  ]);
  const actions = quiz.actions.list();
  const available = quiz.rounds();
  const empty =
    available.length > 0 &&
    available.every((round) => included[round.id] !== true);

  // Teams get a box only when the quiz asks for them.
  const teamsOn =
    (quiz.config.teams ?? []).length > 0 || quiz.state.teams.length > 0;
  const startTeams = (): void => {
    quiz.setMode(PlayMode.Questions);
    quiz.setInteractive(true);
    onClose?.();
    quiz.next();
  };

  const toggleRound = (id: string, checked: boolean): void => {
    const next = { ...included, [id]: checked };
    setIncluded(next);
    quiz.configure({
      filterSections: available
        .filter((round) => next[round.id] !== true)
        .map((round) => round.name),
    });
  };

  const emptyNote = empty ? (
    <p class="pq-settings-note pq-warning" role="status">
      {t("emptyQuiz")}
    </p>
  ) : null;

  return (
    <>
      {quizLanguages.length === 0 && host.lang !== undefined ? null : (
        <SettingsSection label={t("settingsLanguage")}>
          {quizLanguages.length === 0 ? null : (
            <label class="pq-field">
              <span class="pq-field-label">{t("quizLanguage")}</span>
              <select data-thing="field"
                class="pq-input"
                value={quizLanguage}
                onChange={(event) => {
                  quiz.setLanguage(event.currentTarget.value);
                }}
              >
                {quizLanguages.map((code) => (
                  <option key={code} value={code}>
                    {languageName(code)}
                  </option>
                ))}
              </select>
            </label>
          )}
          {host.lang !== undefined ? null : (
            <label class="pq-field">
              <span class="pq-field-label">{t("uiLanguageLabel")}</span>
              <select data-thing="field"
                class="pq-input"
                value={uiLanguage}
                data-setting="lang"
                onChange={(event) => {
                  const next = event.currentTarget.value;
                  setUiLanguage(next);
                  setStoredUiLanguage(next === "" ? null : next);
                  quiz.configure({ uiLanguage: next === "" ? null : next });
                }}
              >
                <option value="">{t("uiLanguageAuto")}</option>
                {uiLanguages.map((code) => (
                  <option key={code} value={code}>
                    {languageName(code)}
                  </option>
                ))}
              </select>
            </label>
          )}
        </SettingsSection>
      )}

      {teamsOn ? (
        <SettingsSection label={t("teams")} note={t("teamsNote")}>
          <TeamSetup quiz={quiz} onStart={startTeams} />
        </SettingsSection>
      ) : null}

      <SettingsSection label={t("settingsOrder")} note={t("orderNote")}>
        <label class="pq-field">
          <span class="pq-field-label">{t("seed")}</span>
          <input data-thing="field"
            class="pq-input"
            type="text"
            value={draftSeed}
            autocomplete="off"
            onInput={(event) => setDraftSeed(event.currentTarget.value)}
          />
        </label>
        <label class="pq-check">
          <input
            type="checkbox"
            checked={questions}
            onChange={(event) => setQuestions(event.currentTarget.checked)}
          />
          {t("shuffleQuestions")}
        </label>
        <label class="pq-check">
          <input
            type="checkbox"
            checked={rounds}
            onChange={(event) => setRounds(event.currentTarget.checked)}
          />
          {t("shuffleRounds")}
        </label>
        <button data-thing="button"
          type="button"
          onClick={() =>
            quiz.setOrder({
              seed: draftSeed.trim(),
              shuffleQuestions: questions,
              shuffleRounds: rounds,
            })
          }
        >
          {t("applyOrder")}
        </button>
      </SettingsSection>

      {available.length === 0 ? null : (
        <SettingsSection
          label={t("settingsRounds")}
          note={t("settingsRoundsNote")}
        >
          {available.map((round) => (
            <label class="pq-check" key={round.id}>
              <input
                type="checkbox"
                checked={included[round.id] !== false}
                onChange={(event) =>
                  toggleRound(round.id, event.currentTarget.checked)
                }
              />
              {round.name}
            </label>
          ))}
          {emptyNote}
        </SettingsSection>
      )}

      <SettingsSection label={t("settingsAppearance")}>
        {host.fit !== undefined || fit === "box" ? null : (
          <HoverNote text={t("settingsLayoutNote")}>
            <label class="pq-field">
              <span class="pq-field-label">{t("settingsLayout")}</span>
              <select data-thing="field"
                class="pq-input"
                value={fit}
                data-setting="fit"
                onChange={(event) => {
                  const next = event.currentTarget.value as Fit;
                  setFit(next);
                  setStoredFit(next);
                  quiz.configure({ fit: next });
                }}
              >
                <option value="window">{t("fitWindow")}</option>
                <option value="grow">{t("fitGrow")}</option>
              </select>
            </label>
          </HoverNote>
        )}
        {host.display !== undefined ? null : (
          <label class="pq-field">
            <span class="pq-field-label">{t("themeMode")}</span>
            <select data-thing="field"
              class="pq-input"
              value={mode}
              data-setting="display"
              onChange={(event) => {
                const next = event.currentTarget.value as ThemeMode;
                setMode(next);
                setStoredDisplay(next);
                quiz.configure({ themeMode: next });
              }}
            >
              <option value={ThemeMode.Auto}>{t("themeAuto")}</option>
              <option value={ThemeMode.Light}>{t("themeLight")}</option>
              <option value={ThemeMode.Dark}>{t("themeDark")}</option>
              <option value={ThemeMode.HighContrast}>
                {t("themeContrast")}
              </option>
            </select>
          </label>
        )}
        <SurfaceSettings quiz={quiz} />
        <ThemeAuditToggle quiz={quiz} />
      </SettingsSection>

      <SettingsSection label={t("settingsAnswers")}>
        <label class="pq-field">
          <span class="pq-field-label">{t("answerLabels")}</span>
          <select data-thing="field"
            class="pq-input"
            value={labels}
            onChange={(event) => {
              const next = event.currentTarget.value as AnswerLabels;
              setLabels(next);
              quiz.configure({ answerLabels: next });
            }}
          >
            <option value={AnswerLabels.Letters}>{t("answerLetters")}</option>
            <option value={AnswerLabels.Lowercase}>
              {t("answerLowercase")}
            </option>
            <option value={AnswerLabels.Numbers}>{t("answerNumbers")}</option>
            <option value={AnswerLabels.Roman}>{t("answerRoman")}</option>
            <option value={AnswerLabels.None}>{t("answerNone")}</option>
          </select>
        </label>
        <label class="pq-check">
          <input
            type="checkbox"
            checked={icons}
            onChange={(event) => {
              setIcons(event.currentTarget.checked);
              quiz.configure({ metadataIcons: event.currentTarget.checked });
            }}
          />
          {t("metadataIcons")}
        </label>
        <label class="pq-check">
          <input
            type="checkbox"
            checked={typeHints}
            onChange={(event) => {
              setTypeHints(event.currentTarget.checked);
              quiz.configure({
                questionTypeHints: event.currentTarget.checked,
              });
            }}
          />
          {t("questionTypeHints")}
        </label>
        <label class="pq-check">
          <input
            type="checkbox"
            checked={sources}
            onChange={(event) => {
              setSources(event.currentTarget.checked);
              quiz.configure({ showSources: event.currentTarget.checked });
            }}
          />
          {t("showSources")}
        </label>
      </SettingsSection>

      {host.sound !== undefined ? null : (
        <SettingsSection label={t("settingsSound")}>
          <label class="pq-check">
            <input
              type="checkbox"
              checked={sound}
              data-setting="sound"
              onChange={(event) => {
                setSound(event.currentTarget.checked);
                quiz.configure({ timerSound: event.currentTarget.checked });
              }}
            />
            {t("beep")}
          </label>
        </SettingsSection>
      )}

      <PlaySettings quiz={quiz} />

      <KeyMapPanel quiz={quiz} />

      <SettingsSection label={t("toolbar")} note={t("toolbarNote")}>
        {TOOLBAR_ACTIONS.filter(
          (action) =>
            action.id !== "reveal" || quiz.config.allowReveal !== false,
        ).map((action) => {
          const checked = pinned.includes(action.id);
          return (
            <label class="pq-check" key={action.id}>
              <input
                type="checkbox"
                checked={checked}
                onChange={(event) => {
                  const next = event.currentTarget.checked
                    ? [...pinned, action.id]
                    : pinned.filter((id) => id !== action.id);
                  setPinned(next);
                  quiz.configure({ buttons: next });
                }}
              />
              {t(checked ? "unpin" : "pin", {
                label: t(action.labelKey),
              })}
            </label>
          );
        })}
        {actions.map((action) => (
          <label class="pq-check" key={action.id}>
            <input
              type="checkbox"
              checked={action.pinned === true}
              onChange={(event) => {
                quiz.actions.setPinned(action.id, event.currentTarget.checked);
                // Pinned order lives in the registry, so ask for a paint.
                quiz.configure({});
              }}
            />
            {t("pin", { label: action.label })}
          </label>
        ))}
      </SettingsSection>

      <SettingsSection label={t("settingsFile")}>
        <div class="pq-insert">
          <InsertQuizFile quiz={quiz} />
          <ThemePicker quiz={quiz} />
        </div>
      </SettingsSection>

      <ExportPanel quiz={quiz} />

      <p class="pq-settings-note pq-engine">{t("startKicker")}</p>

      {onClose === undefined ? null : (
        <div class="pq-settings-row">
          <button data-thing="button" type="button" class="pq-primary" onClick={onClose}>
            {t("save")}
          </button>
        </div>
      )}
    </>
  );
}

/** The panel as a dialog over whatever screen is showing. */
export function SettingsOverlay({
  quiz,
  seed,
  onClose,
}: {
  readonly quiz: Quiz;
  readonly seed: string;
  readonly onClose: () => void;
}): JSX.Element {
  const t = useT();

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key !== "Escape") {
        return;
      }
      // The key recorder owns Escape too: it is a bindable key.
      if (
        (event.target as HTMLElement | null)?.closest?.(".pq-key-capture") !=
        null
      ) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      // A note that is open takes the key. One press, one thing.
      if (bubbleIsOpen()) {
        dismissBubbles();
        return;
      }
      onClose();
    };
    // Capture, so Escape closes the panel instead of jumping to the end screen.
    window.addEventListener("keydown", onKey, { capture: true });
    return () =>
      window.removeEventListener("keydown", onKey, { capture: true });
  }, [onClose]);

  return (
    <div
      class="pq-settings-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        class="pq-settings pq-settings-panel"
        role="dialog"
        aria-modal="true"
        aria-label={t("settingsTitle")}
      >
        <header class="pq-settings-head">
          <h2 class="pq-settings-title">{t("settingsTitle")}</h2>
          <button data-thing="button" type="button" class="pq-settings-close" onClick={onClose}>
            {t("close")}
          </button>
        </header>
        <div class="pq-settings-body">
          <SettingsPanel quiz={quiz} seed={seed} onClose={onClose} />
        </div>
      </div>
    </div>
  );
}
