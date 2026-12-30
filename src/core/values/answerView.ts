/**
 * Answers as the renderer sees them.
 *
 * One place decides what an answer is called, whether it is media, whether it
 * is correct yet, and what its feedback says. The question screen and the
 * print sheet both read this shape.
 */

import { InlineKind, parseInline, type InlineNode } from "../format/inline";
import { answerRefs, type AnswerRef } from "../model/answers";
import {
  OrderMode,
  pointsPerPart,
  QuestionType,
  ScoringMethod,
  type QuestionModel,
} from "../model/question";
import { derivedRng, shuffleAway, shuffleWith } from "../plan/shuffle";
import {
  answerKeyOf,
  mediaForConfig,
  MediaKind,
  parseMediaDescriptor,
  type MediaOptions,
} from "./media";
import { inView, type ValueMask } from "./qval";
import { toMediaViewModel, type MediaViewModel } from "./mediaView";

export interface AnswerViewModel {
  readonly id: string;
  readonly text: string;
  /** The same inline tree the question uses. Links and emphasis work here too. */
  readonly nodes: readonly InlineNode[];
  /** Set when the answer is a media file, like V2 allowed. Otherwise null. */
  readonly media: MediaViewModel | null;
  /** Null in question mode. True or false once answers may be shown. */
  readonly correct: boolean | null;
  /** Points this answer earns, shown in a corner bubble. Null until revealed. */
  readonly points: number | null;
  /** `Feedback =>` for this option. Only after the reveal. */
  readonly feedback: readonly InlineNode[] | null;
}

/** `$` and `FormatText => false` both mean: show the characters, nothing else. */
export function inlineValue(
  value: { readonly text: string; readonly keepAsIs: boolean },
  formatText: boolean,
): readonly InlineNode[] {
  return formatText && !value.keepAsIs
    ? parseInline(value.text).nodes
    : [{ kind: InlineKind.Text, text: value.text }];
}

export function shownQuestion(question: QuestionModel, showAnswers: boolean): QuestionModel {
  const shown = (value: { readonly mask?: ValueMask }) => inView(value.mask, showAnswers);
  const kept = question.answers.map(shown);
  return {
    ...question,
    text: question.text.filter(shown),
    media: question.media.filter(shown),
    hints: question.hints.filter(shown),
    answers: question.answers.filter((_, index) => kept[index]),
    feedback: question.feedback.filter((_, index) => kept[index] !== false),
  };
}

/**
 * Answers in the order the player sees them.
 *
 * Print uses this too. A sheet that lists choices in a different order than the
 * screen is a sheet that answers a different question.
 */
export function orderedAnswerRefs(question: QuestionModel): AnswerRef[] {
  const declared = answerRefs(question);
  const usual = question.type === QuestionType.Choice ? OrderMode.Shuffle : OrderMode.Keep;
  return (question.answersOrder ?? usual) === OrderMode.Shuffle
    ? shuffleWith(declared, derivedRng(question.id, "answers"))
    : declared;
}

/**
 * Sort and rank start shuffled, never in the answer's order. Same stream as
 * the player, so the printed form starts where the quiz starts.
 */
export function sortStartRefs(question: QuestionModel): AnswerRef[] {
  return shuffleAway(
    answerRefs(question),
    derivedRng(question.id, "sort-start"),
  );
}

export function buildAnswers(
  question: QuestionModel,
  showAnswers: boolean,
  mediaOptions: MediaOptions,
  plays: number,
): AnswerViewModel[] {
  const correctTexts = new Set(
    question.correct.map((value) => answerKeyOf(value.text)),
  );
  const refs = orderedAnswerRefs(question);
  const parts = Math.max(question.correct.length, 1);
  const pointsPerAnswer = pointsPerPart(question);
  // All-or-nothing pays nothing until every part is right. A +1 on each card
  // would add up to a score the player can never get.
  const showPoints =
    question.scoring !== ScoringMethod.AllOrNothing || parts === 1;
  const isCorrect = (text: string): boolean => {
    const hit = correctTexts.has(answerKeyOf(text));
    return question.negate ? !hit : hit;
  };

  return refs.map((ref) => {
    const correct = showAnswers ? isCorrect(ref.value.text) : null;
    const descriptor = parseMediaDescriptor(ref.value.text);
    const resolved = mediaForConfig(descriptor, mediaOptions);
    const isMedia = !ref.value.keepAsIs && resolved.kind !== MediaKind.File;
    const feedback = showAnswers ? question.feedback[ref.index] : undefined;
    return {
      id: ref.id,
      text: ref.value.text,
      nodes: inlineValue(ref.value, question.formatText),
      media: isMedia
        ? toMediaViewModel(
            descriptor,
            question.alt,
            mediaOptions,
            question.playLimit,
            plays,
          )
        : null,
      correct,
      points: correct === true && showPoints ? pointsPerAnswer : null,
      feedback: feedback === undefined ? null : parseInline(feedback).nodes,
    };
  });
}
