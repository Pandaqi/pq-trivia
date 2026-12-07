/**
 * Global settings a `.trivia` file can set for itself.
 *
 * Every row is one header attribute and one `QuizConfig` key. Write it under
 * the top header, next to `Title` and `Seed`:
 *
 *   ShuffleQuestions => true
 *   MediaFormats => jpg | png | webp
 *   FilterSections => Round two | Round five
 *
 * The parser only splits `|` for attributes it knows as lists, so this module
 * splits the values itself. Every name is normalised, which means `SubFolderMedia`,
 * `sub_folder_media` and `subfoldermedia` are the same key.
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
  /** Old spellings. Still read, never written or printed. */
  readonly aliases?: readonly string[];
}

/** A setting that has no honest text form, with the reason it stays in code. */
export interface CodeOnlyConfigRow {
  readonly key: string;
  readonly why: string;
}

/** One header row, short enough to read in the table. */
const row = (
  attribute: string,
  key: string,
  kind: ConfigValueKind,
  aliases: readonly string[] = [],
): ConfigHeaderRow => ({ attribute, key, kind, aliases });

export const CONFIG_HEADER_ROWS: readonly ConfigHeaderRow[] = [
  // Order.
  row("ShuffleQuestions", "shuffleQuestions", ConfigValueKind.Boolean),
  row("ShuffleRounds", "shuffleRounds", ConfigValueKind.Boolean),
  row("RandomizeMedia", "randomizeMedia", ConfigValueKind.Boolean),

  // Which questions make it into the quiz.
  row("Include", "include", ConfigValueKind.Pairs),
  row("Exclude", "exclude", ConfigValueKind.Pairs),
  row("GroupBy", "groupBy", ConfigValueKind.Text),
  row("QuestionTypesAllowed", "questionTypesAllowed", ConfigValueKind.List),
  row("FilterSections", "filterSections", ConfigValueKind.List),
  row("ExcludeSections", "excludeSections", ConfigValueKind.Boolean),
  row(
    "MinAnswersPerQuestion",
    "minAnswersPerQuestion",
    ConfigValueKind.Number,
    ["MinAnswers"],
  ),
  row(
    "MaxAnswersPerQuestion",
    "maxAnswersPerQuestion",
    ConfigValueKind.Number,
    ["MaxAnswers"],
  ),

  // Points. `Score` stays for the total, never for one question.
  row("MinPoints", "minPoints", ConfigValueKind.Number, ["MinScore"]),
  row("MaxPoints", "maxPoints", ConfigValueKind.Number, ["MaxScore"]),
  row("DefaultPoints", "defaultPoints", ConfigValueKind.Number, [
    "DefaultScore",
  ]),
  row("HidePoints", "hidePoints", ConfigValueKind.Points, ["HideScore"]),
  row("DefaultAuthor", "defaultAuthor", ConfigValueKind.Text),
  row("PossibleAuthors", "possibleAuthors", ConfigValueKind.List),
  row("HideAuthor", "hideAuthor", ConfigValueKind.Boolean),
  row("DefaultCategory", "defaultCategory", ConfigValueKind.Text),
  row("PossibleCategories", "possibleCategories", ConfigValueKind.List),
  row("HideCategory", "hideCategory", ConfigValueKind.Boolean),

  // Shape of the play.
  row(
    "AddMissingSectionScreens",
    "addMissingSectionScreens",
    ConfigValueKind.Boolean,
  ),
  row(
    "AddSecretThemeQuestions",
    "addSecretThemeQuestions",
    ConfigValueKind.Boolean,
  ),
  row(
    "HideSecretThemeMessage",
    "hideSecretThemeMessage",
    ConfigValueKind.Boolean,
  ),
  row(
    "DisableTextFormatting",
    "disableTextFormatting",
    ConfigValueKind.Boolean,
  ),
  row("SyncAll", "syncAll", ConfigValueKind.Boolean),
  row("LanguageDefault", "languageDefault", ConfigValueKind.Text),

  // Staged reveals, for a whole quiz at once.
  row("DefaultSteps", "defaultSteps", ConfigValueKind.List),
  row("DefaultStepTransition", "defaultStepTransition", ConfigValueKind.Text),

  // Interface switches.
  row("HideErrors", "hideErrors", ConfigValueKind.Boolean),
  row("HideDefaultStyles", "hideDefaultStyles", ConfigValueKind.Boolean),
  row("HideDefaultSettings", "hideDefaultSettings", ConfigValueKind.Boolean),
  row("SettingsDisplay", "settingsDisplay", ConfigValueKind.Text),
  row("ThemeMode", "themeMode", ConfigValueKind.Text),
  row("LayoutMode", "layoutMode", ConfigValueKind.Text),
  row("ThemeDisabled", "themeDisabled", ConfigValueKind.Boolean),
  row("ThemeUpload", "themeUpload", ConfigValueKind.Boolean),
  row("ThemeAudit", "themeAudit", ConfigValueKind.Boolean),
  row("Celebration", "celebration", ConfigValueKind.Boolean),
  row("ShowSources", "showSources", ConfigValueKind.Boolean),
  row("Dictation", "dictation", ConfigValueKind.Boolean),
  row("PrintAnswerLines", "printAnswerLines", ConfigValueKind.Boolean),
  row("PrintTypeHints", "printTypeHints", ConfigValueKind.Boolean),
  row("EnableSafety", "enableSafety", ConfigValueKind.Boolean),
  row("EnableMouse", "enableMouse", ConfigValueKind.Boolean),
  row("DisableKeys", "disableKeys", ConfigValueKind.Boolean),
  row("DisableUI", "disableUI", ConfigValueKind.Boolean),
  row("DisableTouch", "disableTouch", ConfigValueKind.Boolean),
  row("AllowHotkeyMapping", "allowHotkeyMapping", ConfigValueKind.Boolean),
  row("Buttons", "buttons", ConfigValueKind.List),
  row("AnswerLabels", "answerLabels", ConfigValueKind.Text),
  row("MetadataIcons", "metadataIcons", ConfigValueKind.Boolean),
  row("QuestionTypeHints", "questionTypeHints", ConfigValueKind.Boolean),
  row("AllowNoIdea", "allowNoIdea", ConfigValueKind.Boolean),
  row("AskConfidence", "askConfidence", ConfigValueKind.Boolean),
  row("QuestionNumbers", "questionNumbers", ConfigValueKind.Boolean),
  row("AllowInput", "allowInput", ConfigValueKind.Boolean),
  row("CodeHighlight", "codeHighlight", ConfigValueKind.Boolean),
  row("AllowScripts", "allowScripts", ConfigValueKind.Boolean),

  // Timers.
  row("DateCreation", "dateCreation", ConfigValueKind.Number),
  row("Hotkeys", "hotkeys", ConfigValueKind.Pairs),
  row("HideTimerGlobal", "hideTimerGlobal", ConfigValueKind.Boolean),
  row("HideTimerQuestion", "hideTimerQuestion", ConfigValueKind.Boolean),
  row("AllowTimerOnSections", "allowTimerOnSections", ConfigValueKind.Boolean),
  row("TimerStrategy", "timerStrategy", ConfigValueKind.Text),
  row("TimerSound", "timerSound", ConfigValueKind.Boolean),
  row("DefaultTimer", "defaultTimer", ConfigValueKind.Number),

  // Media and files.
  row("MediaAutoPlay", "mediaAutoPlay", ConfigValueKind.Boolean),
  row(
    "LoadExternalMediaAsIframe",
    "loadExternalMediaAsIframe",
    ConfigValueKind.Boolean,
  ),
  row("Url", "url", ConfigValueKind.Text),
  row("LinkPrefixes", "linkPrefixes", ConfigValueKind.List),
  row("MediaFormats", "mediaFormats", ConfigValueKind.List),
  row("SubFolderMedia", "subFolderMedia", ConfigValueKind.Text),
  row("SubFolderTheme", "subFolderTheme", ConfigValueKind.Text),
  row("SubFolderQuestions", "subFolderQuestions", ConfigValueKind.Text),
  row("Questions", "questions", ConfigValueKind.List),
  row("BannerImage", "bannerImage", ConfigValueKind.Text),
  row("Icon", "icon", ConfigValueKind.Text),

  // Drawing and balancing a round.
  row("Pool", "pool", ConfigValueKind.Number),
  row("BalanceDifficulty", "balanceDifficulty", ConfigValueKind.Boolean),

  // Points.
  row("ScoringPreset", "scoringPreset", ConfigValueKind.Text),
  row("NegativeMarking", "negativeMarking", ConfigValueKind.Number),
  row("Streaks", "streaks", ConfigValueKind.Boolean),

  // Play policy.
  row("Restricted", "restricted", ConfigValueKind.Boolean),
  row("Lifelines", "lifelines", ConfigValueKind.List),
  row("Teams", "teams", ConfigValueKind.List),
  row("QuizLimit", "quizLimit", ConfigValueKind.Duration),
  row("RoundTimer", "roundTimer", ConfigValueKind.Duration),
  row("RevealMode", "revealMode", ConfigValueKind.Text),
  row("AllowReveal", "allowReveal", ConfigValueKind.Boolean),
  row("Policy", "policy", ConfigValueKind.Text),
  row("Grading", "grading", ConfigValueKind.Text),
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
    key: "forbidInlineLists",
    why: "A parser option. The header is read while parsing, so it would arrive too late for its own file.",
  },
  {
    key: "id",
    why: "The player mounts into this element. A shared quiz file should not pick its own place on the page.",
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
    key: "symbols",
    why: "A parser option. The file must be read before its own symbols are known.",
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

/**
 * Old header names that fold into the setting that replaced them. Still read,
 * never written and never in the docs. An old file opens the same way.
 */
export const CONFIG_DEPRECATED_NAMES: readonly string[] = [
  "KeepQuestionOrder",
  "KeepSectionOrder",
  "KeepAnswerOrder",
  "HidePointsOnAnswers",
  "HideScoreOnAnswers",
  "HotkeysForbidden",
  "SyncPropertiesWithTranslations",
  "ShowPropertiesWithoutDiversity",
  "Toolbar",
  "FilenamePattern",
  "Filenames",
  "AutoDiscoverQuestions",
  "FileExtensions",
];

export const CONFIG_HEADER_NAMES: readonly string[] = CONFIG_HEADER_ROWS.map(
  (row) => row.attribute,
);

/** `maxscore`, `Max_Score` and `MaxScore` all point at `MaxPoints`. */
export function normaliseConfigName(name: string): string {
  return name.replace(/[\s_-]/g, "").toLowerCase();
}

/** Old header name to its current one. `MaxScore` still opens the same door. */
export const CONFIG_HEADER_ALIASES: Readonly<Record<string, string>> =
  Object.fromEntries(
    CONFIG_HEADER_ROWS.flatMap((row) =>
      (row.aliases ?? []).map((alias) => [
        normaliseConfigName(alias),
        row.attribute,
      ]),
    ),
  );

function truthy(value: string): boolean {
  const text = value.trim().toLowerCase();
  return text === "true" || text === "yes" || text === "on" || text === "1";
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
        const number = Number(values[0]);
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

  // Old names, folded into the setting that replaced them.
  if (truthy(valuesOf(header, "KeepQuestionOrder")[0] ?? "")) {
    out["shuffleQuestions"] = false;
  }
  if (truthy(valuesOf(header, "KeepSectionOrder")[0] ?? "")) {
    out["shuffleRounds"] = false;
  }
  // `KeepAnswerOrder` is gone: answers already stay put unless a question
  // asks for `AnswersOrder => shuffle`.
  if (
    truthy(valuesOf(header, "HidePointsOnAnswers")[0] ?? "") ||
    truthy(valuesOf(header, "HideScoreOnAnswers")[0] ?? "")
  ) {
    out["hidePoints"] = out["hidePoints"] === true ? true : "answers";
  }
  if (
    out["syncAll"] === undefined &&
    truthy(valuesOf(header, "SyncPropertiesWithTranslations")[0] ?? "")
  ) {
    out["syncAll"] = true;
  }
  const forbidden = splitList(valuesOf(header, "HotkeysForbidden"));
  if (forbidden.length > 0) {
    const hotkeys = {
      ...(out["hotkeys"] as Record<string, unknown> | undefined),
    };
    for (const action of forbidden) {
      hotkeys[action.toLowerCase()] = [];
    }
    out["hotkeys"] = hotkeys;
  }
  if (out["buttons"] === undefined) {
    const oldToolbar = splitList(valuesOf(header, "Toolbar"));
    if (oldToolbar.length > 0) {
      out["buttons"] = oldToolbar;
    }
  }
  if (out["questions"] === undefined) {
    const names = splitList(valuesOf(header, "Filenames"));
    if (names.length > 0) {
      out["questions"] = names;
    } else if (truthy(valuesOf(header, "AutoDiscoverQuestions")[0] ?? "")) {
      const pattern =
        (valuesOf(header, "FilenamePattern")[0] ?? "").trim() || "questions";
      const extension =
        splitList(valuesOf(header, "FileExtensions"))[0]?.replace(/^\./, "") ||
        "trivia";
      out["questions"] = [`${pattern}-*.${extension}`];
    }
  }
  return out;
}
