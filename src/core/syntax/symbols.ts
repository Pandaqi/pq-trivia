/** The signs that mean something inside a value. */

export const SYMBOLS = {
  /** `?question only` */
  questionMask: "?",
  /** `!answer only` */
  answerMask: "!",
  /** `$keep as is` */
  keepAsIs: "$",
  /** `left :: right` belong together. */
  match: "::",
  /** A gap in a cloze question. */
  blank: "[blank]",
} as const;

export type Symbols = typeof SYMBOLS;
