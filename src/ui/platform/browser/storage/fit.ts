import type { Fit, QuizConfig } from "../../../../core/quiz/types";

const STORAGE_KEY = "pq-fit";
const FITS: ReadonlySet<string> = new Set(["grow", "window", "box"]);

export function isFit(value: string): value is Fit {
  return FITS.has(value);
}

export function setStoredFit(fit: Fit): void {
  try {
    if (typeof localStorage === "undefined") {
      return;
    }
    localStorage.setItem(STORAGE_KEY, fit);
  } catch {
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
