/**
 * Global settings a quiz file can set for itself.
 *
 * Every row is one head setting and one `QuizConfig` key. Write it under the
 * title:
 *
 *   shuffle-questions => yes
 *   media-formats => jpg | png | webp
 *   only-rounds => Round two | Round five
 *
 * The names are words for players. The keys are words for code.
 */

import type { AstAttribute } from "./ast";
import { coerceDuration } from "../values/coerce";

/** How a header value is read. The table below says which each one is. */
export enum ConfigValueKind {
  Text = "text",
  List = "list",
  Number = "number",
  Boolean = "boolean",
  Duration = "duration",
  Pairs = "pairs",
  /** `true` everywhere, `answers` only once revealed. */
  Points = "points",
}

export interface ConfigHeaderRow {
  readonly attribute: string;
  readonly key: string;
  readonly kind: ConfigValueKind;
}

/** A setting that has no honest text form, with the reason it stays in code. */
export interface CodeOnlyConfigRow {
  readonly key: string;
  readonly why: string;
}

const row = (
  attribute: string,
  key: string,
  kind: ConfigValueKind,
): ConfigHeaderRow => ({ attribute, key, kind });

export const CONFIG_HEADER_ROWS: readonly ConfigHeaderRow[] = [
  // Order.
  row("shuffle-questions", "shuffleQuestions", ConfigValueKind.Boolean),
  row("shuffle-rounds", "shuffleRounds", ConfigValueKind.Boolean),
  row("shuffle-media", "randomizeMedia", ConfigValueKind.Boolean),

  // Which questions make it into the quiz.
  row("only", "include", ConfigValueKind.Pairs),
  row("skip", "exclude", ConfigValueKind.Pairs),
  row("group-by", "groupBy", ConfigValueKind.Text),
  row("allowed-types", "questionTypesAllowed", ConfigValueKind.List),
  row("only-rounds", "filterSections", ConfigValueKind.List),
  row("skip-those-rounds", "excludeSections", ConfigValueKind.Boolean),
  row("min-answers", "minAnswersPerQuestion", ConfigValueKind.Number),
  row("max-answers", "maxAnswersPerQuestion", ConfigValueKind.Number),

  // Points. `Score` stays for the total, never for one question.
  row("min-points", "minPoints", ConfigValueKind.Number),
  row("max-points", "maxPoints", ConfigValueKind.Number),
  row("default-points", "defaultPoints", ConfigValueKind.Number),
  row("hide-points", "hidePoints", ConfigValueKind.Points),
  row("default-author", "defaultAuthor", ConfigValueKind.Text),
  row("possible-authors", "possibleAuthors", ConfigValueKind.List),
  row("hide-author", "hideAuthor", ConfigValueKind.Boolean),
  row("default-category", "defaultCategory", ConfigValueKind.Text),
  row("possible-categories", "possibleCategories", ConfigValueKind.List),
  row("hide-category", "hideCategory", ConfigValueKind.Boolean),

  // Shape of the play.
  row("round-screens", "addMissingSectionScreens", ConfigValueKind.Boolean),
  row("secret-theme-questions", "addSecretThemeQuestions", ConfigValueKind.Boolean),
  row("round-colors", "roundColors", ConfigValueKind.Boolean),
  row("hide-secret-theme-message", "hideSecretThemeMessage", ConfigValueKind.Boolean),
  row("plain-text", "disableTextFormatting", ConfigValueKind.Boolean),
  row("same-in-all-languages", "syncAll", ConfigValueKind.Boolean),
  row("default-language", "languageDefault", ConfigValueKind.Text),

  // Staged reveals, for a whole quiz at once.
  row("default-steps", "defaultSteps", ConfigValueKind.List),
  row("default-step-transition", "defaultStepTransition", ConfigValueKind.Text),

  // Interface switches.
  row("hide-errors", "hideErrors", ConfigValueKind.Boolean),
  row("unstyled", "hideDefaultStyles", ConfigValueKind.Boolean),
  row("hide-settings", "hideDefaultSettings", ConfigValueKind.Boolean),
  row("settings-button", "settingsDisplay", ConfigValueKind.Text),
  row("color-mode", "themeMode", ConfigValueKind.Text),
  row("fit", "fit", ConfigValueKind.Text),
  row("seamless", "seamless", ConfigValueKind.Boolean),
  row("progress-bar", "progressBar", ConfigValueKind.Boolean),
  row("no-themes", "themeDisabled", ConfigValueKind.Boolean),
  row("theme-upload", "themeUpload", ConfigValueKind.Boolean),
  row("check-contrast", "themeAudit", ConfigValueKind.Boolean),
  row("celebration", "celebration", ConfigValueKind.Boolean),
  row("show-sources", "showSources", ConfigValueKind.Boolean),
  row("dictation", "dictation", ConfigValueKind.Boolean),
  row("print-answer-lines", "printAnswerLines", ConfigValueKind.Boolean),
  row("print-type-hints", "printTypeHints", ConfigValueKind.Boolean),
  row("safe-mode", "enableSafety", ConfigValueKind.Boolean),
  row("mouse", "enableMouse", ConfigValueKind.Boolean),
  row("no-keyboard", "disableKeys", ConfigValueKind.Boolean),
  row("no-controls", "disableUI", ConfigValueKind.Boolean),
  row("no-touch", "disableTouch", ConfigValueKind.Boolean),
  row("change-hotkeys", "allowHotkeyMapping", ConfigValueKind.Boolean),
  row("buttons", "buttons", ConfigValueKind.List),
  row("answer-labels", "answerLabels", ConfigValueKind.Text),
  row("metadata-icons", "metadataIcons", ConfigValueKind.Boolean),
  row("question-type-hints", "questionTypeHints", ConfigValueKind.Boolean),
  row("allow-no-idea", "allowNoIdea", ConfigValueKind.Boolean),
  row("ask-confidence", "askConfidence", ConfigValueKind.Boolean),
  row("question-numbers", "questionNumbers", ConfigValueKind.Boolean),
  row("allow-input", "allowInput", ConfigValueKind.Boolean),
  row("code-highlight", "codeHighlight", ConfigValueKind.Boolean),
  row("allow-scripts", "allowScripts", ConfigValueKind.Boolean),

  // Timers.
  row("created", "dateCreation", ConfigValueKind.Number),
  row("hotkeys", "hotkeys", ConfigValueKind.Pairs),
  row("hide-quiz-timer", "hideTimerGlobal", ConfigValueKind.Boolean),
  row("hide-question-timer", "hideTimerQuestion", ConfigValueKind.Boolean),
  row("time-round-screens", "allowTimerOnSections", ConfigValueKind.Boolean),
  row("timer-strategy", "timerStrategy", ConfigValueKind.Text),
  row("timer-sound", "timerSound", ConfigValueKind.Boolean),
  row("default-timer", "defaultTimer", ConfigValueKind.Number),

  // Media and files.
  row("autoplay", "mediaAutoPlay", ConfigValueKind.Boolean),
  row("embed-web-media", "loadExternalMediaAsIframe", ConfigValueKind.Boolean),
  row("media-address", "url", ConfigValueKind.Text),
  row("link-prefixes", "linkPrefixes", ConfigValueKind.List),
  row("media-formats", "mediaFormats", ConfigValueKind.List),
  row("media-folder", "subFolderMedia", ConfigValueKind.Text),
  row("theme-folder", "subFolderTheme", ConfigValueKind.Text),
  row("question-folder", "subFolderQuestions", ConfigValueKind.Text),
  row("question-files", "questions", ConfigValueKind.List),
  row("banner-image", "bannerImage", ConfigValueKind.Text),
  row("icon", "icon", ConfigValueKind.Text),

  // Drawing and balancing a round.
  row("pool", "pool", ConfigValueKind.Number),
  row("balance-difficulty", "balanceDifficulty", ConfigValueKind.Boolean),
  row("question-limit", "questionLimit", ConfigValueKind.Number),

  // Points.
  row("scoring-preset", "scoringPreset", ConfigValueKind.Text),
  row("negative-marking", "negativeMarking", ConfigValueKind.Number),
  row("streaks", "streaks", ConfigValueKind.Boolean),

  // Play policy.
  row("restricted", "restricted", ConfigValueKind.Boolean),
  row("lifelines", "lifelines", ConfigValueKind.List),
  row("teams", "teams", ConfigValueKind.List),
  row("quiz-time", "quizLimit", ConfigValueKind.Duration),
  row("round-timer", "roundTimer", ConfigValueKind.Duration),
  row("reveal-mode", "revealMode", ConfigValueKind.Text),
  row("allow-reveal", "allowReveal", ConfigValueKind.Boolean),
  row("policy", "policy", ConfigValueKind.Text),
  row("grading", "grading", ConfigValueKind.Text),
] as const satisfies readonly ConfigHeaderRow[];

/**
 * Settings a file cannot reasonably write, documented instead of silently
 * missing. The compile-time check in `quiz/types.ts` makes this list total.
 */
export const CONFIG_CODE_ONLY = [
  {
    key: "answersKey",
    why: "Opens encrypted files. A secret belongs in the host, never in a shared quiz file.",
  },
  {
    key: "builtin",
    why: 'Prepared quiz data, not text. Use `load({ type: "inline", data })`.',
  },
  {
    key: "id",
    why: "The player mounts into this element. A shared quiz file should not pick its own place on the page.",
  },
  {
    key: "hasProgressBar",
    why: "Only the page knows whether it draws a progress bar.",
  },
  { key: "language", why: "The `Language` header sets the current language." },
  {
    key: "uiLanguage",
    why: "The reader's interface language, not the quiz's. Two languages can meet on one screen, so the file does not pick this.",
  },
  {
    key: "languages",
    why: "The `Languages` header lists what the files carry.",
  },
  { key: "seed", why: "The `Seed` header sets the plan seed." },
  {
    key: "settings",
    why: "Host controls are functions. Add them with `settings` in code.",
  },
  {
    key: "theme",
    why: "The `Theme` header names a theme folder or stylesheet.",
  },
  { key: "title", why: "The `Title` (or `Quiz`) header sets it." },
  {
    key: "translations",
    why: "Nested language tables. Pass them with `translations` in code.",
  },
] as const satisfies readonly CodeOnlyConfigRow[];

export const CONFIG_HEADER_NAMES: readonly string[] = CONFIG_HEADER_ROWS.map(
  (row) => row.attribute,
);

/** `max-points`, `Max_Points` and `MaxPoints` are the same name. */
export function normaliseConfigName(name: string): string {
  return name.replace(/[\s_-]/g, "").toLowerCase();
}

function truthy(value: string): boolean {
  const text = value.trim().toLowerCase();
  return text === "true" || text === "yes" || text === "on" || text === "ja";
}

function splitList(values: readonly string[]): string[] {
  return values
    .flatMap((value) => value.split("|"))
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);
}

/** `Author = Pandaqi | Type = Choice` becomes `{ author: "Pandaqi", ... }`. */
function pairs(values: readonly string[]): Record<string, string | string[]> {
  const out: Record<string, string | string[]> = {};
  for (const entry of splitList(values)) {
    const equals = entry.indexOf("=");
    if (equals <= 0) {
      continue;
    }
    const key = entry.slice(0, equals).trim().toLowerCase();
    const value = entry.slice(equals + 1).trim();
    if (key.length === 0 || value.length === 0) {
      continue;
    }
    const existing = out[key];
    if (existing === undefined) {
      out[key] = value;
    } else if (Array.isArray(existing)) {
      existing.push(value);
    } else {
      out[key] = [existing, value];
    }
  }
  return out;
}

function valuesOf(header: readonly AstAttribute[], key: string): string[] {
  const out: string[] = [];
  for (const attribute of header) {
    if (attribute.key === key) {
      out.push(...attribute.values);
    }
  }
  return out.filter((value) => value.trim().length > 0);
}

/** Header attributes that name a global setting, as a plain config object. */
export function parseHeaderConfig(
  header: readonly AstAttribute[],
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const row of CONFIG_HEADER_ROWS) {
    const values = valuesOf(header, row.attribute);
    if (values.length === 0) {
      continue;
    }
    switch (row.kind) {
      case ConfigValueKind.Boolean:
        out[row.key] = truthy(values[0] ?? "");
        break;
      case ConfigValueKind.Number: {
        // `default-timer => 30s` is a duration; the config counts seconds.
        const number =
          row.key === "defaultTimer"
            ? (coerceDuration(values[0] ?? "") ?? NaN) / 1000
            : Number(values[0]);
        if (Number.isFinite(number)) {
          out[row.key] = number;
        }
        break;
      }
      case ConfigValueKind.Duration: {
        const ms = coerceDuration(values[0] ?? "");
        if (ms !== undefined) {
          out[row.key] = ms;
        }
        break;
      }
      case ConfigValueKind.List:
        out[row.key] = splitList(values);
        break;
      case ConfigValueKind.Pairs: {
        const map = pairs(values);
        if (Object.keys(map).length > 0) {
          out[row.key] = map;
        }
        break;
      }
      case ConfigValueKind.Points: {
        const raw = (values[0] ?? "").trim().toLowerCase();
        out[row.key] = raw === "answers" ? "answers" : truthy(raw);
        break;
      }
      case ConfigValueKind.Text:
      default:
        out[row.key] = (values[0] ?? "").trim();
        break;
    }
  }

  return out;
}
