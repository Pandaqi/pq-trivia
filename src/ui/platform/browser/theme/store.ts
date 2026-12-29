/** The one theme on screen, and who wants to hear about a new one. */

import type { ThemeRuntime } from "./runtime";

let active: ThemeRuntime | null = null;
const listeners = new Set<(theme: ThemeRuntime | null) => void>();

export function getTheme(): ThemeRuntime | null {
  return active;
}

/** Replaces the active theme. The old one is destroyed. */
export function setTheme(theme: ThemeRuntime | null): void {
  if (active === theme) {
    return;
  }
  active?.destroy();
  active = theme;
  for (const listener of listeners) {
    listener(theme);
  }
}

export function subscribeTheme(
  listener: (theme: ThemeRuntime | null) => void,
): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
