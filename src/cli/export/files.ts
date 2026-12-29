/** What goes into a bundle, before the pictures and the PDFs. */

import { readdir, readFile, stat } from "node:fs/promises";
import { basename, dirname, join, posix } from "node:path";
import type { QuizModel } from "../../core/model/quiz";
import { describe, type WorkInfo } from "../../core/model/describe";
import { parseThemeSettings, type ThemeSettings } from "../../core/quiz/theme";
import { formatText } from "../../core/syntax/serialize";
import { checkAssets } from "../assets";
import { readExpanded, ROOT } from "../lib";
import { indexPage } from "./page";

export type Files = Record<string, Uint8Array>;

export interface Work {
  readonly info: WorkInfo;
  readonly quiz: QuizModel;
  /** The quiz in one piece, with its seed, as the player gets it. */
  readonly text: string;
  readonly theme: ThemeSettings | null;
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
  readonly text: string;
}

/** A theme is a folder, or one stylesheet. */
async function themeOf(quiz: QuizModel, base: string): Promise<Theme | null> {
  const theme = quiz.meta.theme?.trim() ?? "";
  if (theme === "") return null;
  if (/\.css$/i.test(theme)) {
    const file = basename(theme);
    return { from: dirname(theme), name: "", files: [file], text: `Stylesheet => ${file}` };
  }
  const root = quiz.meta.config["subFolderTheme"];
  const from = posix.join(
    theme.includes("/") ? "" : typeof root === "string" ? root : "themes",
    theme,
  );
  const files = await filesUnder(join(base, from));
  if (files.length === 0) return null;
  const text = await readFile(join(base, from, "theme.trivia-theme"), "utf8").catch(
    () => "Stylesheet => style.css",
  );
  return { from, name: basename(from), files, text };
}

const outside = (path: string) => path.startsWith("..") || /^([a-z]:|\/)/i.test(path);

export async function collect(file: string, seedFlag: string | undefined): Promise<Work> {
  const base = dirname(file);
  const expanded = await readExpanded(file);
  const original = await readFile(file, "utf8");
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
    files[`${themeFolder}${name}`] = await readFile(join(base, theme!.from, name));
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
      theme: theme === null ? null : { folder: `../${themeFolder}`, settings: theme.text },
    }),
  );
  return {
    info: { ...facts, seed },
    quiz: expanded.quiz,
    text: source,
    theme: theme === null ? null : parseThemeSettings(theme.text),
    themeFolder,
    files,
  };
}
