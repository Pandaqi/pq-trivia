/**
 * Display mode and motion, as attributes on the player's own box. CSS does the
 * rest. Nothing is written on a page the player does not own.
 *
 * The page's choice wins. Without one the reader's saved choice does, then the
 * author's `color-mode`, then the device.
 */

import { ThemeMode, type QuizConfig } from "../../../core/quiz/types";

const STORAGE_KEY = "pq-display";
const MODES: ReadonlySet<string> = new Set(Object.values(ThemeMode));

/** A choice made in the settings panel. Survives a reload. */
export function setStoredDisplay(mode: ThemeMode): void {
  try {
    if (mode === ThemeMode.Auto) {
      localStorage.removeItem(STORAGE_KEY);
    } else {
      localStorage.setItem(STORAGE_KEY, mode);
    }
  } catch {
    // Private mode, quota, a locked-down browser. The screen still changes.
  }
}

export function storedDisplay(): ThemeMode | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value !== null && MODES.has(value) ? (value as ThemeMode) : null;
  } catch {
    return null;
  }
}

/** `ownsPage`: a standalone quiz may colour the page around its box too. */
export function paintSettings(
  box: Element,
  config: QuizConfig,
  ownsPage: boolean,
): void {
  const mode = config.host?.display ?? storedDisplay() ?? config.themeMode;
  const shown = mode === ThemeMode.Auto ? undefined : mode;
  for (const [name, value] of [
    ["data-pq-display", shown],
    ["data-pq-motion", config.host?.motion],
  ] as const) {
    if (value === undefined) {
      box.removeAttribute(name);
    } else {
      box.setAttribute(name, value);
    }
  }
  if (ownsPage) {
    box.ownerDocument.documentElement.style.colorScheme =
      shown === undefined ? "" : shown === "dark" ? "dark" : "light";
  }
}
