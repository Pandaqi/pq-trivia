import type { JSX } from "preact";
import { QuestionType, type QuestionModel } from "../../../core/model/question";
import { orderedAnswerRefs } from "../../../core/values/answerView";
import type { FormRound } from "./PrintForm";
import { valueNodes } from "./PrintOptions";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

function answer(question: QuestionModel, blank: boolean): JSX.Element | null {
  const right = question.correct.map((value) => value.text);
  const options = orderedAnswerRefs(question).map((ref) => ref.value.text);
  const lettered = question.type === QuestionType.Choice || question.type === QuestionType.OddOneOut;
  if (lettered && right.every((text) => options.includes(text))) {
    const mark = (text: string) => (blank ? undefined : right.includes(text) ? "pq-key-right" : "pq-key-other");
    return (
      <span class="pq-key-letters">
        {options.map((text, index) => (
          <span class={mark(text)}>{LETTERS[index]}</span>
        ))}
      </span>
    );
  }
  if (blank) return null;
  const ordered = question.type === QuestionType.Sort || question.type === QuestionType.Match;
  if (!ordered && right.length > 1) {
    return (
      <ol>
        {right.map((text) => (
          <li>{valueNodes(text)}</li>
        ))}
      </ol>
    );
  }
  return <>{valueNodes(right.join(" → "))}</>;
}

export function PrintKey({
  questions,
  rounds,
  title,
  quizTitle,
  blank,
  roundPageBreak,
}: {
  readonly questions: readonly QuestionModel[];
  readonly rounds: readonly FormRound[];
  readonly title: string;
  readonly quizTitle: string;
  /** The form players fill in: the same table, nothing given away. */
  readonly blank: boolean;
  readonly roundPageBreak: boolean;
}): JSX.Element {
  const inRound = new Set(rounds.map((round) => round.id));
  const loose = questions.filter((question) => question.round === null || !inRound.has(question.round));
  const groups = [{ id: "", name: "", items: loose }, ...rounds.map((round) => ({ id: round.id, name: round.name, items: questions.filter((question) => question.round === round.id) }))];
  return (
    <section class="pq-print-flow">
      <div class="pq-print-flow-inner">
        <h1 class="pq-key-title">{title}</h1>
        <p class="pq-key-quiz">({quizTitle})</p>
        {groups.filter((group) => group.items.length > 0).map((group) => (
          <table class={`pq-key${roundPageBreak ? " pq-form-new-page" : ""}`} key={group.id}>
            {group.name === "" ? null : <caption>{group.name}</caption>}
            <tbody>
              {group.items.map((question) => (
                <tr key={question.id}>
                  <td class="pq-key-number">{questions.indexOf(question) + 1}.</td>
                  <td>{answer(question, blank)}</td>
                  <td class="pq-key-points">{question.score}★</td>
                </tr>
              ))}
            </tbody>
          </table>
        ))}
      </div>
    </section>
  );
}
