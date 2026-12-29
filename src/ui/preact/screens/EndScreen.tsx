/** End screen. Breathe, then decide. */

import type { JSX } from "preact";
import type { Quiz } from "../../../core/session/quiz";
import { PlayMode } from "../../../core/session/session";
import type { EndViewModel } from "../../../core/session/viewModel";
import { Actions } from "../components/Actions";
import { Inline } from "../components/Inline";
import { Media } from "../components/Media";
import { useT } from "../i18n";
import { quizButtons, showsButton } from "../toolbar";

/** The way out of the end screen: back, answers, again, or the results. */
function EndActions({
  quiz,
  canGrade,
}: {
  readonly quiz: Quiz;
  readonly canGrade: boolean;
}): JSX.Element {
  const t = useT();
  const results = canGrade && showsButton(quizButtons(quiz), "grade");
  return (
    <>
      {results ? (
        <button data-thing="button"
          type="button"
          class="pq-primary"
          onClick={() => quiz.showResults()}
        >
          {t("seeResults")}
        </button>
      ) : null}
      {showsButton(quizButtons(quiz), "start") ? (
        <button data-thing="button" type="button" onClick={() => quiz.goToStart()}>
          {t("backToStart")}
        </button>
      ) : null}
      {showsButton(quizButtons(quiz), "answers") ? (
        <button data-thing="button"
          type="button"
          class={results ? undefined : "pq-primary"}
          onClick={() => {
            quiz.setMode(PlayMode.Answers);
            quiz.restart();
            quiz.next();
          }}
        >
          {t("throughAnswers")}
        </button>
      ) : null}
      {showsButton(quizButtons(quiz), "restart") ? (
        <button data-thing="button"
          type="button"
          onClick={() => {
            quiz.restart();
            quiz.next();
          }}
        >
          {t("playAgain")}
        </button>
      ) : null}
    </>
  );
}

export function EndScreen({
  quiz,
  screen,
}: {
  readonly quiz: Quiz;
  readonly screen: EndViewModel;
}): JSX.Element {
  const t = useT();
  // Nothing was typed in, so there is nothing to grade. Read-aloud play is a
  // presentation, not a test.
  const canGrade = quiz.state.interactive;
  return (
    <main data-thing="panel" class="pq-screen pq-screen-end">
      <header class="pq-header">
        <p data-thing="label" class="pq-kicker">{t("thatIsAll")}</p>
        <h1 data-thing="title" class="pq-title" data-pq-heading tabIndex={-1}>
          {screen.title || t("untitled")}
        </h1>
        <p class="pq-description">
          {canGrade
            ? t("answeredOf", {
                answered: screen.answered,
                total: screen.questionCount,
              })
            : t("endReadAloud")}
        </p>
        {screen.comments.length === 0 ? null : (
          <div class="pq-intro">
            <Inline nodes={screen.comments} />
          </div>
        )}
      </header>

      {screen.media.length === 0 ? null : (
        <div class="pq-media-list">
          {screen.media.map((item) => (
            <Media key={item.path} item={item} />
          ))}
        </div>
      )}

      {screen.credits.length === 0 ? null : (
        <p class="pq-credits">{screen.credits.join(" · ")}</p>
      )}

      <div class="pq-progress" aria-hidden="true">
        <span style={`width: ${screen.progress.percent}%`} />
      </div>

      {quiz.config.disableUI === true ? null : (
        <footer class="pq-toolbar">
          <Actions quiz={quiz} />
          <EndActions quiz={quiz} canGrade={canGrade} />
        </footer>
      )}
    </main>
  );
}
