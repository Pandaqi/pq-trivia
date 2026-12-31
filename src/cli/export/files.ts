/** What goes into a bundle, before the pictures and the PDFs. */

import { readdir, readFile, stat } from "node:fs/promises";
import { dirname, join, posix } from "node:path";
import type { QuizModel } from "../../core/model/quiz";
import { describe, type WorkInfo } from "../../core/model/describe";
import { isStylesheet, readTheme, type ThemeSource } from "../../core/quiz/theme/source";
import { formatText } from "../../core/syntax/serialize";
import { checkAssets, themeRoot } from "../assets";
import { readExpanded, readText, ROOT } from "../lib";
import { indexPage } from "./page";

export type Files = Record<string, Uint8Array>;

export interface Work {
  readonly info: WorkInfo;
  readonly quiz: QuizModel;
  /** The quiz in one piece, with its seed, as the player gets it. */
  readonly text: string;
  readonly theme: ThemeSource | null;
  /** The theme folder, from the bundle root. */
  readonly themeFolder: string;
  readonly files: Files;
}

/** Something in the work that stops the bundle. */
export class BundleProblem extends Error {}

const bytes = (text: string) => new TextEncoder().encode(text);
const ENGINE = ["pq-trivia.min.js", "pq-qr.min.js"];

async function built(path: string): Promise<Uint8Array> {
  return readFile(join(ROOT, "dist/v3", path)).catch(() => {
    throw new BundleProblem(`dist/v3/${path} is missing. Run \`bun run build\` first.`);
  });
}

/** A seed line in the text, so every copy shuffles and colours the same. */
function withSeed(text: string, seed: string): string {
  if (/^seed\s*=>.*$/im.test(text)) return text.replace(/^seed\s*=>.*$/im, `seed => ${seed}`);
  const title = /^# .*$/m.exec(text);
  const at = title === null ? 0 : title.index + title[0].length;
  return `${text.slice(0, at)}\nseed => ${seed}${text.slice(at)}`;
}

/** Every file under a folder, with forward slashes. */
async function filesUnder(folder: string): Promise<string[]> {
  const entries = await readdir(folder, { recursive: true }).catch(() => [] as string[]);
  const found: string[] = [];
  for (const entry of entries) {
    if ((await stat(join(folder, entry))).isFile()) found.push(entry.replaceAll("\\", "/"));
  }
  return found.sort();
}

interface Theme {
  /** Where it sits in the quiz folder. */
  readonly from: string;
  readonly name: string;
  readonly files: readonly string[];
  /** The theme, its parents included, with paths seen from `from`. */
  readonly source: ThemeSource;
}

/** A theme is a folder, a `.theme` file or one stylesheet. */
async function themeOf(quiz: QuizModel, base: string): Promise<Theme | null> {
  const value = quiz.meta.theme?.trim() ?? "";
  if (value === "") return null;
  const source = await readTheme(
    value,
    (path) => readFile(join(base, path), "utf8").then((text) => text.replaceAll("\r\n", "\n"), () => null),
    themeRoot(quiz),
  );
  if (source === null) return null;
  const main = source.files.at(-1) ?? "";
  const from = posix.dirname(main);
  if (isStylesheet(value)) return { from, name: "", files: [posix.basename(main)], source };
  const files = new Set(await filesUnder(join(base, from)));
  for (const [index, file] of source.files.entries()) {
    const parent = source.folders[index] ?? "";
    if (parent === "") continue;
    files.add(posix.relative(from, file));
    for (const name of await filesUnder(join(base, from, parent))) files.add(posix.join(parent, name));
  }
  return { from, name: posix.basename(from), files: [...files], source };
}

const outside = (path: string) => path.startsWith("..") || /^([a-z]:|\/)/i.test(path);

export async function collect(file: string, seedFlag: string | undefined): Promise<Work> {
  const base = dirname(file);
  const expanded = await readExpanded(file);
  const original = await readText(file);
  // Includes are written out, so the source in the bundle stands on its own.
  const whole = expanded.files.length > 1 ? formatText(expanded.text) : original;
  const facts = describe(whole);
  if (!/^[a-z0-9][a-z0-9-]*$/.test(facts.id)) {
    throw new BundleProblem(`The id "${facts.id}" is no folder name. Use lower case letters, numbers and hyphens.`);
  }
  const seed = seedFlag ?? (facts.seed || facts.id);
  const source = seed === facts.seed ? whole : withSeed(whole, seed);
  const files: Files = { "source/quiz.quiz": bytes(source) };

  const theme = await themeOf(expanded.quiz, base);
  const media = (await checkAssets(expanded.quiz, file)).files;
  for (const path of [...media, ...(theme?.files.map((name) => posix.join(theme.from, name)) ?? [])]) {
    if (outside(path)) {
      throw new BundleProblem(`"${path}" is outside the quiz folder. Move it next to the quiz.`);
    }
    files[`source/${path}`] = await readFile(join(base, path));
  }
  const themeFolder = theme === null || theme.name === "" ? "theme/" : `theme/${theme.name}/`;
  for (const name of theme?.files ?? []) {
    files[posix.join(themeFolder, name)] = await readFile(join(base, theme!.from, name));
  }
  files["theme/paper.css"] = await built("themes/paper.css");
  files["theme/print.css"] = await built("themes/print.css");
  for (const name of ENGINE) {
    files[name === "pq-trivia.min.js" ? "pq-trivia.js" : name] = await built(name);
  }
  const language = facts.languages[0] ?? "en";
  files["index.html"] = bytes(
    indexPage({
      title: facts.title,
      language,
      text: source,
      theme: theme === null ? null : { folder: `../${themeFolder}`, settings: JSON.stringify(theme.source) },
    }),
  );
  return {
    info: { ...facts, seed },
    quiz: expanded.quiz,
    text: source,
    theme: theme === null ? null : theme.source,
    themeFolder,
    files,
  };
}
