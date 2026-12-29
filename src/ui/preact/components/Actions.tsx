/** Rows of buttons: the ones a host registered, and the ways into a quiz. */

import type { JSX } from "preact";
import type { Quiz } from "../../../core/session/quiz";
import { PlayMode } from "../../../core/session/session";
import { useT } from "../i18n";
import { quizButtons, showsButton } from "../toolbar";

/** Host-registered buttons, pinned ones first. Empty means nothing renders. */
export function Actions({ quiz }: { readonly quiz: Quiz }): JSX.Element | null {
  const actions = quiz.actions.list();
  if (actions.length === 0) {
    return null;
  }
  return (
    <>
      {actions.map((action) => (
        <button data-thing="button"
          key={action.id}
          type="button"
          class="pq-action"
          data-pq-action={action.id}
          title={action.title ?? action.label}
          onClick={() => action.run(quiz)}
        >
          {action.label}
        </button>
      ))}
    </>
  );
}

/**
 * The ways in, for people. `Play` answers in the player, `Play together`
 * reads to a room. Without typing, reading to a room is all there is to play.
 */
export function StartActions({
  quiz,
  begin,
}: {
  readonly quiz: Quiz;
  readonly begin: (mode: PlayMode, interactive: boolean) => void;
}): JSX.Element {
  const t = useT();
  const buttons = quizButtons(quiz);
  const solo =
    quiz.config.allowInput !== false && showsButton(buttons, "interactive");
  return (
    <div class="pq-start-actions">
      {solo ? (
        <button data-thing="button"
          type="button"
          class="pq-primary"
          onClick={() => begin(PlayMode.Questions, true)}
        >
          {t("playInteractive")}
        </button>
      ) : null}
      {showsButton(buttons, "play") ? (
        <button data-thing="button"
          type="button"
          class={solo ? undefined : "pq-primary"}
          data-pq-action="start"
          onClick={() => begin(PlayMode.Questions, false)}
        >
          {t(solo ? "playQuestions" : "playInteractive")}
        </button>
      ) : null}
      {showsButton(buttons, "answers") ? (
        <button data-thing="button" type="button" onClick={() => begin(PlayMode.Answers, false)}>
          {t("playAnswers")}
        </button>
      ) : null}
    </div>
  );
}
