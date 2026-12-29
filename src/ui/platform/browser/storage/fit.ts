/**
 * How the player fits the page. The page wins, then the reader's saved choice,
 * then the quiz (`fit => window`), then the default of who mounts it.
 */

import type { Fit, QuizConfig } from "../../../../core/quiz/types";

const STORAGE_KEY = "pq-fit";
const FITS: ReadonlySet<string> = new Set(["grow", "window", "box"]);

export function isFit(value: string): value is Fit {
  return FITS.has(value);
}

/** A choice made in the settings panel. Survives a reload. */
export function setStoredFit(fit: Fit): void {
  try {
    if (typeof localStorage === "undefined") {
      return;
    }
    localStorage.setItem(STORAGE_KEY, fit);
  } catch {
    // Private mode, quota, a locked-down browser. The screen still changed.
  }
}

export function storedFit(): Fit | null {
  try {
    if (typeof localStorage === "undefined") {
      return null;
    }
    const value = localStorage.getItem(STORAGE_KEY);
    return value !== null && isFit(value) ? value : null;
  } catch {
    return null;
  }
}

export function fitOf(config: QuizConfig, fallback: Fit = "grow"): Fit {
  const wanted = config.host?.fit ?? storedFit() ?? config.fit ?? fallback;
  return isFit(wanted) ? wanted : "grow";
}
