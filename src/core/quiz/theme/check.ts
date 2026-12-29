/** What is wrong in a theme, with the file and the line. */

import { moodsOf, resolveQuiz } from "./dress";
import type { ThemeSource } from "./source";

export interface ThemeProblem {
  readonly file: string;
  readonly line: number;
  readonly message: string;
  readonly warning?: boolean;
}

export function checkTheme(source: ThemeSource): ThemeProblem[] {
  const found = new Map<string, ThemeProblem>();
  const themes = ["", ...moodsOf(source.texts)].flatMap((mood) => [
    resolveQuiz(source, "light", mood),
    resolveQuiz(source, "dark", mood),
  ]);
  for (const one of themes.flatMap((theme) => theme.problems)) {
    const file = source.files[one.source] ?? source.files.at(-1) ?? "";
    const message = `${one.why}. ${one.fix}`;
    found.set(`${file}:${one.line}:${one.why}`, {
      file,
      line: one.line,
      message,
      ...(one.severity === "warning" ? { warning: true } : {}),
    });
  }
  return [...found.values()];
}
