/**
 * Media as a renderer sees it. Paths resolved, options flattened, nothing that
 * needs a model or a DOM.
 */

import { OrderMode, type QuestionModel } from "../model/question";
import { derivedRng, shuffleWith } from "../plan/shuffle";
import {
  mediaForConfig,
  type MediaDescriptor,
  type MediaKind,
  type MediaOptions,
} from "./media";

export interface MediaViewModel {
  readonly path: string;
  readonly kind: MediaKind;
  readonly alt: string | null;
  readonly credit: string | null;
  /** `name-640.jpg 640w, name-1280.jpg 1280w`, straight from the descriptor. */
  readonly srcset: string | null;
  readonly poster: string | null;
  /** A WebVTT file. Audio without captions excludes people. */
  readonly captions: string | null;
  /** A plain text file, shown under the player. */
  readonly transcript: string | null;
  /** `PlayLimit => 2`. Null means play it as often as you like. */
  readonly playLimit: number | null;
  /** Plays counted in this attempt. */
  readonly plays: number;
}

/** Media in the order the player sees it. Print follows the same stream. */
export function orderedMedia<T>(
  question: QuestionModel,
  items: readonly T[],
): readonly T[] {
  return question.mediaOrder === OrderMode.Shuffle
    ? shuffleWith(items, derivedRng(question.id, "media"))
    : items;
}

export function toMediaViewModel(
  descriptor: MediaDescriptor,
  fallbackAlt: string | null = null,
  media: MediaOptions = {},
  playLimit: number | null = null,
  plays = 0,
): MediaViewModel {
  const resolved = mediaForConfig(descriptor, media);
  const options = resolved.options;
  return {
    path: resolved.path,
    kind: resolved.kind,
    alt: options["alt"] ?? fallbackAlt,
    credit: options["credit"] ?? null,
    srcset: options["srcset"] ?? null,
    poster: options["poster"] ?? null,
    captions: options["captions"] ?? null,
    transcript: options["transcript"] ?? null,
    playLimit,
    plays,
  };
}
