/** The signs of the old form. */

export interface Symbols {
  readonly pairing: string;
  readonly inlineList: string;
  readonly title: string;
  readonly section: string;
  readonly question: string;
  readonly block: string;
  readonly comment: string;
}

export const DEFAULT_SYMBOLS: Symbols = {
  pairing: "=>",
  inlineList: "|",
  title: "#",
  section: "##",
  question: "###",
  block: "####",
  comment: "//",
};

export const resolveSymbols = (overrides: Partial<Symbols> = {}): Symbols => ({ ...DEFAULT_SYMBOLS, ...overrides });
