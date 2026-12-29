/** The theme of a quiz on disk: wrong words, weak contrast, missing files. */

import { readFile, stat } from "node:fs/promises";
import { dirname, join, posix } from "node:path";
import { checkTheme, type ThemeProblem } from "../core/quiz/theme/check";
import { moodsOf, resolveQuiz } from "../core/quiz/theme/dress";
import { readTheme, type ThemeSource } from "../core/quiz/theme/source";

export interface ThemeReport {
  readonly label: string | null;
  readonly problems: readonly ThemeProblem[];
}

const isFile = (path: string) => stat(path).then((found) => found.isFile(), () => false);

/** Every file the theme asks for, seen from the theme's folder. */
function wanted(source: ThemeSource): string[] {
  const themes = ["", ...moodsOf(source.texts)].map((mood) => resolveQuiz(source, "light", mood));
  return [
    ...new Set(
      themes.flatMap((theme) => [
        ...Object.values(theme.art).flat(),
        ...Object.values(theme.fonts).flatMap((font) => font.files.map((one) => one.file)),
        ...Object.values(theme.icons),
        ...Object.entries(theme.sound).flatMap(([name, path]) => (name === "music-volume" ? [] : [path])),
        ...(theme.css === undefined ? [] : [theme.css]),
      ]),
    ),
  ].filter((path) => !/^-?\d*\.?\d+$/.test(path));
}

/** The line that names a file. The newest theme that does wins. */
function lineOf(source: ThemeSource, path: string): { file: string; line: number } {
  for (let index = source.texts.length - 1; index >= 0; index -= 1) {
    const folder = source.folders[index] ?? "";
    const name = folder === "" ? path : path.replace(`${folder}/`, "");
    const at = (source.texts[index] ?? "").split("\n").findIndex((line) => line.includes(name));
    if (at >= 0) return { file: source.files[index] ?? "", line: at + 1 };
  }
  return { file: source.files.at(-1) ?? "", line: 0 };
}

export async function checkThemeFiles(
  quizFile: string,
  value: string,
  root: string,
): Promise<ThemeReport> {
  const base = dirname(quizFile);
  const read = (path: string) =>
    readFile(join(base, path.replace(/[?#].*$/, "")), "utf8").then(
      (text) => text.replace(/^\uFEFF/, "").replaceAll("\r\n", "\n"),
      () => null,
    );
  const source = await readTheme(value, read, root);
  if (source === null) {
    const file = value.includes("/") ? value : `${root}${value}`;
    return { label: null, problems: [{ file, line: 0, message: `missing theme: ${file}` }] };
  }
  const problems: ThemeProblem[] = [...checkTheme(source)];
  const home = posix.dirname(source.files.at(-1) ?? "");
  const sheetOnly = source.files.length === 1 && value.includes(".css");
  for (const path of wanted(source)) {
    const full = posix.join(home, path.replace(/[?#].*$/, ""));
    if (await isFile(join(base, full))) continue;
    const where = sheetOnly ? { file: "theme", line: 0 } : lineOf(source, path);
    problems.push({ ...where, message: `missing file: ${full}` });
  }
  return { label: resolveQuiz(source, "light").name || "Custom theme", problems };
}
