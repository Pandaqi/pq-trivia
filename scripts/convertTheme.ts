/**
 * Turns an old `theme.trivia-theme` folder into a `.theme` folder.
 *
 *   bun run scripts/convertTheme.ts <theme folder>...
 *
 * The words every tool shares go into `<folder>.theme`. Whatever has no word
 * stays a `--pq-*` line at the end of `style.css`.
 */

import { readFile, rm, writeFile } from "node:fs/promises";
import { basename, join, resolve } from "node:path";
import { dressTheme } from "../src/core/quiz/theme/dress";

const WORDS: Readonly<Record<string, string>> = {
  paper: "paper",
  slide: "surface",
  ink: "ink",
  muted: "muted",
  line: "line",
  accent: "accent",
  "accent-ink": "accent-ink",
  honey: "second",
  fern: "good",
  wrong: "bad",
  "confetti-1": "mark-1",
  "confetti-2": "mark-2",
  "confetti-3": "mark-3",
  "confetti-4": "mark-4",
  "confetti-5": "mark-5",
};

interface Old {
  label: string;
  stylesheet: string;
  strength: string | null;
  bold: boolean;
  pinned: string | null;
  tokens: Map<string, string>;
  fonts: string[][];
  backgrounds: string[];
  moods: Map<string, Map<string, string>>;
}

function read(text: string): Old {
  const old: Old = {
    label: "Custom theme",
    stylesheet: "style.css",
    strength: null,
    bold: false,
    pinned: null,
    tokens: new Map(),
    fonts: [],
    backgrounds: [],
    moods: new Map(),
  };
  const keys: Readonly<Record<string, (value: string) => void>> = {
    label: (value) => (old.label = value),
    stylesheet: (value) => (old.stylesheet = value),
    backgroundalpha: (value) => (old.strength = value),
    boldheadings: (value) => (old.bold = value === "true" || value === "yes"),
    colorscheme: (value) => (old.pinned = value === "light" || value === "dark" ? value : null),
    font: (value) => old.fonts.push(value.split("|").map((part) => part.trim())),
    background: (value) => old.backgrounds.push(...value.split("|").map((part) => part.trim())),
  };
  let group = "";
  for (const line of text.split(/\r?\n/).map((one) => one.trim())) {
    if (line === "" || line.startsWith("//")) continue;
    if (line.startsWith("###")) {
      group = line.slice(3).trim();
      continue;
    }
    const [key = "", ...rest] = line.split("=>");
    const value = rest.join("=>").trim();
    const name = key.trim();
    const mood = /^colou?r[\s-]*schemes?\s+(.+)$/i.exec(group)?.[1];
    if (rest.length === 0) {
      if (/^backgrounds?$/i.test(group)) old.backgrounds.push(line);
    } else if (name.startsWith("--pq-")) {
      old.tokens.set(name.slice(5), value);
    } else if (mood !== undefined && /^(light|dark|background|text)$/i.test(name)) {
      const found = old.moods.get(mood) ?? new Map<string, string>();
      old.moods.set(mood, found.set(name.toLowerCase(), value));
    } else {
      keys[name.toLowerCase()]?.(value);
    }
  }
  return old;
}

/** Paper's own values, from its stylesheet. */
function paperValues(css: string): Map<string, string> {
  const block = /:where\(:root[^{]*\{([\s\S]*?)\n\}/.exec(css)?.[1] ?? "";
  return new Map(
    [...block.matchAll(/--pq-([\w-]+):\s*([^;]+);/g)].map(([, name = "", raw = ""]) => {
      const value = raw.replace(/\s+/g, " ").trim();
      return [name, /^var\(--theme-[\w-]+, (.*)\)$/.exec(value)?.[1] ?? value];
    }),
  );
}

/** `light-dark(a, b)` as two values. */
function pair(value: string): [string, string] {
  const inner = /^light-dark\((.*)\)$/.exec(value)?.[1];
  if (inner === undefined) return [value, value];
  const [light = "", dark = ""] = inner.split(/,(?![^(]*\))/).map((part) => part.trim());
  return [light, dark];
}

function fontLines(old: Old): string[] {
  const roles = new Map<string, { family: string; files: string[] }>();
  for (const [role = "", family = "", ...rest] of old.fonts) {
    const variant = rest.length > 1 ? (rest[0] ?? "") : "regular";
    const file = rest.at(-1) ?? "";
    const found = roles.get(role) ?? { family, files: [] };
    const style = variant === "regular" ? "" : ` :: ${variant.replace("bold-italic", "bold")}`;
    found.files.push(`${found.files.length === 0 ? `${family} :: ` : ""}${file}${style}`);
    roles.set(role, found);
  }
  const written = [...roles].map(([role, font]) => `${role} => ${font.files.join(" | ")}`);
  for (const role of ["heading", "body", "label"]) {
    const stack = old.tokens.get(`font-${role}`);
    if (stack !== undefined) written.push(`${role} => ${stack.replaceAll('"', "")}`);
  }
  return written;
}

function themeText(old: Old): string {
  const words = [...old.tokens].flatMap(([name, value]) => {
    const word = WORDS[name];
    return word === undefined ? [] : [{ word, both: pair(value) }];
  });
  const part = (title: string, lines: readonly string[]) =>
    lines.length === 0 ? [] : ["", `## ${title}`, ...lines];
  const art = [
    ...(old.backgrounds.length === 0 ? [] : [`background => ${old.backgrounds.join(" | ")}`]),
    ...(old.strength === null ? [] : [`background-strength => ${old.strength}`]),
  ];
  const side = old.pinned === "dark" ? 1 : 0;
  return [
    `# ${old.label}`,
    ...(old.stylesheet === "" ? [] : [`css => ${old.stylesheet}`]),
    ...part("colors", words.map(({ word, both }) => `${word} => ${both[side]}`)),
    ...part("dark", words.map(({ word, both }) => `${word} => ${both[old.pinned === null ? 1 : side]}`)),
    ...part("fonts", fontLines(old)),
    ...part("art", art),
    ...[...old.moods].flatMap(([name, mood]) =>
      part(`mood: ${name}`, [
        `paper => ${mood.get("background") ?? ""}`,
        `surface => ${mood.get("background") ?? ""}`,
        `ink => ${mood.get("text") ?? ""}`,
      ]),
    ),
    ...part("quiz", old.bold ? ["headings => bold"] : []),
    "",
  ].join("\n");
}

/** The `--pq-*` lines the shared words would not give back. */
function leftovers(old: Old, theme: string, paper: Map<string, string>): string {
  const dressed = dressTheme({ texts: [theme], folders: [""], files: ["x.theme"] }, (path) => path);
  const made = new Map(
    [...dressed.css.matchAll(/--([\w-]+):([^;}]+);/g)].map(([, name = "", value = ""]) => [name, value]),
  );
  const painted = [...made.keys()].flatMap((name) => (name.startsWith("pq-") ? [name.slice(3)] : []));
  const given = (name: string) =>
    (made.get(`pq-${name}`) ?? "").replace(/var\(--(theme-[\w-]+)\)/g, (_, inner: string) => made.get(inner) ?? "");
  const lines: string[] = [];
  for (const name of new Set([...old.tokens.keys(), ...painted])) {
    const before = old.tokens.get(name) ?? paper.get(name);
    const set = old.fonts.some(([role]) => name === `font-${role}`);
    if (set || before === undefined || /^(border|border-strong|rule-dot|focus)$/.test(name)) continue;
    const value = old.tokens.has(name) || old.pinned === null ? before : pair(before)[old.pinned === "dark" ? 1 : 0];
    const bare = (one: string) => one.toLowerCase().replace(/["\s]/g, "");
    if (bare(given(name)) !== bare(value)) lines.push(`  --pq-${name}: ${value};`);
  }
  if (old.pinned !== null) lines.push(`  color-scheme: ${old.pinned};`);
  return lines.length === 0 ? "" : `.pq-quiz[data-themed="on"] {\n${lines.join("\n")}\n}\n`;
}

export function convertTheme(text: string, css: string, paperCss: string): { theme: string; css: string } {
  const old = read(text);
  const theme = themeText(old);
  const extra = leftovers(old, theme, paperValues(paperCss));
  return { theme, css: [css.trimEnd(), extra].filter((one) => one !== "").join("\n\n") };
}

if (import.meta.main) {
  const paper = await readFile(join(import.meta.dir, "../src/themes/paper.base.css"), "utf8");
  for (const folder of process.argv.slice(2)) {
    const from = join(folder, "theme.trivia-theme");
    const css = await readFile(join(folder, "style.css"), "utf8").catch(() => "");
    const made = convertTheme(await readFile(from, "utf8"), css.replaceAll("\r\n", "\n"), paper);
    await writeFile(join(folder, `${basename(resolve(folder))}.theme`), made.theme);
    await writeFile(join(folder, "style.css"), made.css);
    await rm(from);
    console.log(`converted ${folder}`);
  }
}
