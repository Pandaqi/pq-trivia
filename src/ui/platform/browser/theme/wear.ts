/** The one theme a mounted quiz put on, so it can take it off again. */

import type { QuizConfig } from "../../../../core/quiz/types";
import { themeFile } from "../../../../core/quiz/theme/source";
import { loadTheme } from "./runtime";
import { getTheme, setTheme } from "./store";
import type { ThemeRuntime } from "./runtime";

/** A theme name or path, seen from the folder of the quiz. */
export function themePath(config: QuizConfig, name: string): string | null {
  if (config.themeDisabled === true || name.length === 0) return null;
  const file = themeFile(name, config.subFolderTheme ?? "themes/");
  const base = config.url ?? "";
  return base.length === 0 ? file : new URL(file, base).href;
}

export function themeHolder() {
  let run = 0;
  let own: ThemeRuntime | null = null;
  const release = (): void => {
    if (own !== null && getTheme() === own) setTheme(null);
    own = null;
  };
  return {
    /** `replace` off: a theme the reader picked in the meantime stays. */
    async wear(path: string | null, replace: boolean): Promise<void> {
      const mine = ++run;
      if (path === null) {
        release();
        return;
      }
      const theme = await loadTheme(path);
      const taken = !replace && getTheme() !== null && getTheme() !== own;
      if (mine !== run || taken) {
        theme.destroy();
        return;
      }
      own = theme;
      setTheme(theme);
    },
    drop(): void {
      run += 1;
      release();
    },
  };
}
