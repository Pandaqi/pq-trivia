/** Bundle entry for `dist/v3/player.js`. Core plus the default Preact view. */

export * from "./core";
export {
  createQuiz,
  type CreateQuizOptions,
  type QuizConfig,
  type LoadInput,
  type QuizEventMap,
  type ParseHook,
  type QuizRoundInfo,
  ThemeMode,
} from "../core/quiz";
// The player's `Quiz` is the core one plus a mount: `new Quiz({ text })` is a
// whole page. Core keeps the class without a document.
export { Quiz, type QuizOptions } from "../ui/preact/quiz";
export {
  mountQuiz,
  mountPrintSheet,
  type MountedQuiz,
  type MountOptions,
} from "../ui/preact/mount";
export { PrintSheet } from "../ui/preact/print/PrintSheet";
export { PlayMode, SessionStatus } from "../core/session/session";
export { browserAnswerKey, encryptQuiz } from "../ui/platform/answerKey";
export {
  loadTheme,
  themeFromFiles,
  setTheme,
  getTheme,
  subscribeTheme,
  resolveThemeFolder,
  type ThemeRuntime,
} from "../ui/platform/browser/theme";
export {
  parseThemeSettings,
  backgroundFor,
  type ThemeSettings,
  type ThemeFont,
} from "../core/quiz/theme";
export { downloadText, fileSlug } from "../ui/platform/browser/download";
export {
  applyShareOrder,
  copyQuizJson,
  copyQuizShareLink,
  copyQuizTrivia,
  downloadQuizAttempts,
  downloadQuizCsv,
  downloadQuizGift,
  downloadQuizGrades,
  downloadQuizHandout,
  downloadQuizJson,
  downloadQuizQti,
  downloadQuizTrivia,
  printQuiz,
  shareQuizUrl,
} from "../ui/platform/browser/exports";
export { QuizApp } from "../ui/preact/QuizApp";
export { defineQuizElement, QuizElement } from "../ui/dom/quizElement";
export {
  mount,
  type MountMode,
  type PlaceOptions,
  type Placed,
  type QuizEvents,
} from "../ui/dom/mount";
export { VERSION } from "../core/version";

import { defineQuizElement } from "../ui/dom/quizElement";

// A page that loads the bundle can write `<pq-trivia src="…">` straight away.
if (typeof customElements !== "undefined") {
  defineQuizElement();
}
