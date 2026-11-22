/** Three config layers: the file at the bottom, the host above it, live on top. */

import type { ConfigPatch, QuizConfig } from "../quiz/types";

export function mergeConfig(...layers: readonly QuizConfig[]): QuizConfig {
  return Object.assign({}, ...layers) as QuizConfig;
}

/**
 * `undefined` removes a live override, so the file or host value shows again
 * instead of being shadowed by nothing.
 */
export function applyConfigPatch(
  live: QuizConfig,
  patch: ConfigPatch,
): QuizConfig {
  const next: Record<string, unknown> = { ...live };
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) {
      delete next[key];
    } else {
      next[key] = value;
    }
  }
  return next as QuizConfig;
}
