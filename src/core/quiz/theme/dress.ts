/** A resolved theme, turned into what the player needs. */

import {
  resolveTheme,
  toCss,
  type Display,
  type Theme,
} from "@thewaywardmelody/wayward-syntax/theme";
import { QUIZ_LOOK, slideCss, wearer } from "./look";
import type { ThemeSource } from "./source";
import {
  colourMap,
  declarations,
  feelOf,
  lines,
  wearAttributes,
  wearCss,
  type Url,
} from "@thewaywardmelody/wayward-syntax/theme/web";

export interface Dressed {
  readonly label: string;
  readonly css: string;
  /** The theme's own stylesheet. */
  readonly sheet: string | null;
  readonly moods: readonly string[];
  /** Background images per mood; `""` is no mood. */
  readonly backgrounds: Readonly<Record<string, readonly string[]>>;
  readonly images: readonly string[];
  readonly strength: number | null;
  /** Data attributes for the player's box. */
  readonly attributes: Readonly<Record<string, string>>;
  readonly motion: "none" | null;
  readonly celebrate: string;
  readonly sounds: Readonly<Record<string, string>>;
  readonly volume: number;
}

const PAINT: Readonly<Record<string, string>> = {
  ink: "ink",
  muted: "muted",
  paper: "paper",
  "paper-deep": "raised",
  slide: "surface",
  pop: "raised",
  line: "line",
  "line-strong": "muted",
  strip: "ink",
  "strip-ink": "paper",
  accent: "accent",
  "accent-ink": "accent-ink",
  honey: "second",
  fern: "good",
  berry: "mark-4",
  right: "good",
  wrong: "bad",
  "confetti-1": "mark-1",
  "confetti-2": "mark-2",
  "confetti-3": "mark-3",
  "confetti-4": "mark-4",
  "confetti-5": "mark-5",
};

const soft = (name: string, share: number) =>
  `color-mix(in oklab,var(--theme-${name}) ${share}%,var(--theme-surface))`;

const PAINTED = [
  ...Object.entries(PAINT).map(
    ([pq, name]) => `--pq-${pq}:var(--theme-${name});`,
  ),
  `--pq-honey-soft:${soft("second", 30)};`,
  `--pq-fern-soft:${soft("good", 20)};`,
  "--pq-border:var(--pq-line-w) solid var(--pq-line);",
  "--pq-border-strong:1.5px solid var(--pq-line-strong);",
  "--pq-rule-dot:var(--pq-line-w) dotted var(--pq-line-strong);",
  "--pq-focus:3px solid var(--theme-focus);",
].join("");

const SHAPED: Readonly<Record<string, readonly string[]>> = {
  "font-heading": ["font-heading"],
  "font-body": ["font-body"],
  "font-label": ["font-label"],
  "font-code": ["font-mono"],
  corner: ["r-sm", "r-md", "r-organic", "r-lg"],
  "line-width": ["line-w"],
  space: ["space"],
  shadow: ["shadow-1", "shadow-2"],
};

function shapes(theme: Theme, url: Url): { faces: string; rule: string } {
  const own = {
    ...theme,
    written: theme.written.filter((one) => one !== "colors"),
    art: {},
  };
  const found = declarations(own, url);
  const mapped = [...found.keys()].flatMap((name) =>
    (SHAPED[name] ?? []).map((pq) => `--pq-${pq}:var(--theme-${name});`),
  );
  if (found.has("heading-weight") || found.has("font-heading")) {
    mapped.push(`--pq-heading-weight:${found.get("heading-weight") ?? 400};`);
    mapped.push(`--pq-heading-case:${found.get("heading-case") ?? "none"};`);
  }
  const faces = toCss(own, url)
    .split("\n")
    .filter((line) => line.startsWith("@font-face"));
  return { faces: faces.join("\n"), rule: mapped.join("") + lines(found) };
}

export function moodsOf(texts: readonly string[]): string[] {
  const found = texts.flatMap((text) =>
    [...text.matchAll(/^##\s*mood\s*:\s*(.+?)\s*$/gm)].map(
      ([, name = ""]) => name,
    ),
  );
  return [...new Set(found)];
}

export function resolveQuiz(
  source: ThemeSource,
  display: Display,
  mood = "",
): Theme {
  return resolveTheme([...source.texts], {
    look: QUIZ_LOOK,
    folders: [...source.folders],
    display,
    ...(mood === "" ? {} : { mood }),
  });
}

export function dressTheme(
  source: ThemeSource,
  url: Url,
  selector = ".pq-quiz",
): Dressed {
  const base = resolveQuiz(source, "light");
  const { faces, rule } = shapes(base, url);
  const on = `${selector}[data-themed="on"]`;
  const paint = lines(colourMap(base, resolveQuiz(source, "dark"), url));
  const css = [faces];
  if (rule !== "") css.push(`${selector}[data-themed]{${rule}}`);
  if (paint !== "") css.push(`${on}{${PAINTED}${paint}}`);
  const feel = feelOf(base);
  css.push(wearCss(base, wearer(selector), url), slideCss(selector));
  const printed = resolveQuiz(source, "print");
  if (paint !== "")
    css.push(`@media print{${on}{${lines(colourMap(printed, printed, url))}}}`);
  const worn = `${rule}${paint === "" ? "" : lines(colourMap(printed, printed, url))}`;
  if (worn !== "") css.push(`@media print{.pq-print-sheet{${worn}}}`);
  const pictures = (theme: Theme) => (theme.art["background"] ?? []).map(url);
  const backgrounds: Record<string, string[]> = { "": pictures(base) };
  const moods = moodsOf(source.texts);
  for (const mood of moods) {
    const light = resolveQuiz(source, "light", mood);
    const own = lines(colourMap(light, resolveQuiz(source, "dark", mood), url));
    if (own !== "")
      css.push(
        `${on}[data-mood="${mood.replace(/["\\]/g, "")}"]{${paint === "" ? PAINTED : ""}${own}}`,
      );
    backgrounds[mood] = pictures(light);
  }
  const strength = base.art["background-strength"]?.[0];
  const { "music-volume": volume, ...sounds } = base.sound;
  return {
    label: base.name || "Custom theme",
    css: css.filter(Boolean).join("\n"),
    sheet: sheetOf(base, url),
    moods,
    backgrounds,
    images: [...new Set(Object.values(backgrounds).flat())],
    strength: strength === undefined ? null : Number(strength),
    attributes: wearAttributes(base),
    motion: base.feel["motion"] === "none" ? "none" : null,
    celebrate: feel.celebrate,
    sounds: Object.fromEntries(
      Object.entries(sounds).map(([name, path]) => [name, url(path)]),
    ),
    volume:
      volume === undefined ? 0.6 : Math.min(1, Math.max(0, Number(volume))),
  };
}

const sheetOf = (theme: Theme, url: Url): string | null => {
  const file = theme.own.css ?? theme.css;
  return file === undefined ? null : url(file);
};

/** Stable pick, so a question keeps its background when you go back to it. */
export function backgroundFor(
  list: readonly string[],
  key: string,
): string | null {
  let hash = 2166136261;
  for (let index = 0; index < key.length; index += 1) {
    hash = Math.imul(hash ^ key.charCodeAt(index), 16777619);
  }
  return list[Math.abs(hash) % list.length] ?? null;
}
