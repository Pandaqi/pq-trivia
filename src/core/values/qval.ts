/**
 * A question value: text plus masks.
 *
 * `?` question-only, `!` answer-only, `$` keep as is. Weird, but useful.
 */

import { unescapeValue } from "./coerce";

export enum ValueMask {
  All = "all",
  Question = "question",
  Answer = "answer",
}

export interface QuestionValue {
  readonly text: string;
  readonly mask: ValueMask;
  readonly keepAsIs: boolean;
}

export interface MaskSymbols {
  readonly questionMask: string;
  readonly answerMask: string;
  readonly keepAsIs: string;
}

export function parseQuestionValue(
  raw: string,
  symbols: MaskSymbols,
): QuestionValue {
  let text = raw.trim();
  let mask = ValueMask.All;
  let keepAsIs = false;

  const first = text.charAt(0);
  if (first.length > 0 && first === symbols.questionMask) {
    text = text.slice(1).trim();
    mask = ValueMask.Question;
  } else if (
    first.length > 0 &&
    first === symbols.answerMask &&
    // `![alt](src)` is a Markdown image, not an answer-only mask.
    !text.startsWith(`${symbols.answerMask}[`)
  ) {
    text = text.slice(1).trim();
    mask = ValueMask.Answer;
  } else if (first.length > 0 && first === symbols.keepAsIs) {
    text = text.slice(1).trim();
    keepAsIs = true;
  }

  return { text: unescapeValue(text), mask, keepAsIs };
}

/** Short name for the common case: raw attribute value in, masked value out. */
export function pickValue(raw: string, symbols: MaskSymbols): QuestionValue {
  return parseQuestionValue(raw, symbols);
}

export function formatQuestionValue(
  value: QuestionValue,
  symbols: MaskSymbols,
): string {
  if (value.mask === ValueMask.Question) {
    return `${symbols.questionMask}${value.text}`;
  }
  if (value.mask === ValueMask.Answer) {
    return `${symbols.answerMask}${value.text}`;
  }
  if (value.keepAsIs) {
    return `${symbols.keepAsIs}${value.text}`;
  }
  return value.text;
}

/** Whether a value belongs on screen, given whether the answer is up. */
export function inView(mask: ValueMask | undefined, showAnswers: boolean): boolean {
  return (mask ?? ValueMask.All) === ValueMask.All || mask === (showAnswers ? ValueMask.Answer : ValueMask.Question);
}
