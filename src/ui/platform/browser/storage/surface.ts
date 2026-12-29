import type { QuizConfig } from "../../../../core/quiz/types";

export enum SurfaceSwitch {
  Seamless = "pq-seamless",
  ProgressBar = "pq-progress-bar",
}

export function setStoredSwitch(name: SurfaceSwitch, on: boolean): void {
  try {
    localStorage.setItem(name, on ? "yes" : "no");
  } catch {
  }
}

function storedSwitch(name: SurfaceSwitch): boolean | null {
  try {
    const value = localStorage.getItem(name);
    return value === "yes" || value === "no" ? value === "yes" : null;
  } catch {
    return null;
  }
}

export function seamlessOf(config: QuizConfig): boolean {
  return storedSwitch(SurfaceSwitch.Seamless) ?? config.seamless ?? false;
}

export function progressBarOf(config: QuizConfig): boolean {
  return storedSwitch(SurfaceSwitch.ProgressBar) ?? config.progressBar ?? true;
}

export function surfaceMarks(config: QuizConfig) {
  return {
    "data-pq-seamless": seamlessOf(config) ? "true" : undefined,
    "data-pq-progress-bar": progressBarOf(config) ? undefined : "off",
  };
}
