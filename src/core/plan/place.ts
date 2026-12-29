/**
 * Where a reader is, as a string, and back again.
 *
 * A site in another language is another page. This carries the question, the
 * answers and the clock across, matched like a language switch matches them.
 */

import { defaultResponse, type Response } from "../session/responses";
import { SessionStatus, type SessionState } from "../session/session";
import { remainingOf } from "../session/timers";

export function carryAcrossLanguages(
  state: SessionState,
  next: { readonly questions: readonly { readonly id: string }[] },
): Partial<SessionState> {
  const old = state.plan;
  if (old === null) {
    return {};
  }
  const byId = new Map(
    old.questions.map((question) => [question.id, question]),
  );
  const pairs = next.questions.map(
    (question, index) =>
      [byId.get(question.id) ?? old.questions[index], question] as const,
  );
  const responses: Record<string, Response> = {};
  const revealed: string[] = [];
  const expired: string[] = [];
  const hints: Record<string, number> = {};
  for (const [before, after] of pairs) {
    if (before === undefined || after === undefined) {
      continue;
    }
    const response = state.responses[before.id];
    if (response !== undefined) {
      responses[after.id] = response;
    }
    if (state.revealed.includes(before.id)) {
      revealed.push(after.id);
    }
    if (state.expired.includes(before.id)) {
      expired.push(after.id);
    }
    const used = state.hints[before.id];
    if (used !== undefined) {
      hints[after.id] = used;
    }
  }
  return {
    responses,
    revealed,
    expired,
    hints,
    index: Math.max(-1, Math.min(state.index, next.questions.length)),
  };
}

const KEPT = [
  "index",
  "step",
  "mode",
  "interactive",
  "startedAt",
  "responses",
  "revealed",
  "expired",
  "hints",
  "confidence",
  "wagers",
  "noIdea",
  "mediaPlays",
  "lifelines",
  "teams",
  "team",
] as const;

/** `null` before the first question: there is nothing to come back to. */
export function placeOf(state: SessionState, now: number): string | null {
  if (state.plan === null || state.index < 0) {
    return null;
  }
  return JSON.stringify({
    ...Object.fromEntries(KEPT.map((name) => [name, state[name]])),
    ids: state.plan.questions.map((question) => question.id),
    remaining: state.timer === null ? null : remainingOf(state.timer, now),
  });
}

type Saved = SessionState & {
  readonly ids: readonly string[];
  readonly remaining: number | null;
};

function read(text: string): Saved | null {
  try {
    const saved = JSON.parse(text) as Saved | null;
    return saved !== null &&
      Number.isInteger(saved.index) &&
      Array.isArray(saved.ids) &&
      typeof saved.responses === "object"
      ? saved
      : null;
  } catch {
    return null;
  }
}

export function restoredState(
  state: SessionState,
  text: string,
  now: number,
): SessionState | null {
  const saved = read(text);
  const plan = state.plan;
  if (saved === null || plan === null) {
    return null;
  }
  const { ids, remaining, ...kept } = saved;
  const carried = carryAcrossLanguages(
    {
      ...state,
      ...kept,
      plan: { ...plan, questions: ids.map((id) => ({ id })) as never },
    },
    plan,
  );
  const total = plan.questions.length;
  const index = Math.max(-1, Math.min(saved.index, total));
  const question = plan.questions[index];
  const limit = question?.timerMs ?? 0;
  return {
    ...state,
    ...kept,
    ...carried,
    responses: Object.fromEntries(
      plan.questions.map((entry) => [
        entry.id,
        carried.responses?.[entry.id] ?? defaultResponse(entry),
      ]),
    ),
    index,
    status:
      index < 0
        ? SessionStatus.Ready
        : index >= total
          ? SessionStatus.Finished
          : SessionStatus.Playing,
    timer:
      question === undefined || limit <= 0 || remaining === null
        ? null
        : {
            questionId: question.id,
            totalMs: limit,
            startedAt: now,
            elapsedMs: Math.max(0, limit - remaining),
          },
  };
}
