/**
 * Plan: the order things appear in.
 *
 * Author order by default. Shuffle is opt-in. Same content plus seed plus
 * options gives the same plan everywhere.
 */

import { limitQuestions } from "./limit";
import type { QuizModel } from "../model/quiz";
import type { RoundModel } from "../model/round";
import {
  QuestionType,
  questionMaxScore,
  type QuestionModel,
} from "../model/question";
import { createQuestion } from "../model/questionBuilder";
import { SYMBOLS } from "../syntax/symbols";
import type { AstAttribute, AstQuestion } from "../syntax/ast";
import { applyPlacement } from "./order";
import { drawPool } from "./pool";
import { derivedRng, shuffleWith } from "./shuffle";
import { withVariants } from "./variants";
import {
  DiagnosticCodes,
  syntaxWarning,
  type Diagnostic,
} from "../syntax/diagnostics";

export interface PlannedRound {
  readonly id: string;
  readonly name: string;
  readonly secret: string | null;
  /** Index of this round's first item in `plan.questions`. */
  readonly index: number;
  /** Items in the plan, section screen included. */
  readonly count: number;
  /** Real questions in this round, section screens left out. */
  readonly questionCount: number;
  readonly points: number;
  /** The `Pool` that trimmed this round. Null when nothing was drawn. */
  readonly pool: number | null;
  /** IDs that made it through the pool. Empty when the round was left alone. */
  readonly drawn: readonly string[];
  /** `RoundTimer` for the whole round. Null when there is none. */
  readonly roundTimerMs: number | null;
}

export interface QuizPlan {
  readonly seed: string;
  /** False when nobody chose one and `DEFAULT_SEED` filled in. */
  readonly seedExplicit: boolean;
  /** The Start block's `Buttons`, so any screen can honour the gate. */
  readonly buttons: readonly string[];
  readonly questions: readonly QuestionModel[];
  readonly rounds: readonly PlannedRound[];
  readonly maxScore: number;
  readonly total: number;
  readonly diagnostics: readonly Diagnostic[];
}

export interface PlanOptions {
  readonly seed?: string;
  readonly shuffleQuestions?: boolean;
  readonly shuffleRounds?: boolean;
  readonly includeHidden?: boolean;
  /** Applies to questions without their own `Timer`. Milliseconds. */
  readonly defaultTimerMs?: number;
  /** V2's `disableTextFormatting`: every value is shown as written. */
  readonly disableTextFormatting?: boolean;
  /** V2's `addSecretThemeQuestions`: one question per secret round. */
  readonly addSecretThemeQuestions?: boolean;
  /** Text for the generated secret question, already translated. */
  readonly secretQuestionText?: string;
  /** V2's `groupBy`: keep one property value together. */
  readonly groupBy?: string;
  /** V2's `addMissingSectionScreens`: a screen before each round. */
  readonly addMissingSectionScreens?: boolean;
  /** V2's `allowTimerOnSections`: section screens may count down too. */
  readonly allowTimerOnSections?: boolean;
  /** Draw this many questions from every round that names no `Pool`. */
  readonly poolSize?: number | null;
  /** Spread a pool across the difficulty tags instead of taking the shuffle. */
  readonly balanceDifficulty?: boolean;
  /** One timer for every round that names no `RoundTimer`. Milliseconds. */
  readonly roundTimerMs?: number | null;
  /** Stop the quiz after this many played questions. */
  readonly questionLimit?: number | null;
}

function questionValues(question: QuestionModel, key: string): string[] {
  const name = key.trim().toLowerCase();
  if (name === "category" || name === "categories") {
    return [...question.categories];
  }
  if (name === "author" || name === "authors") {
    return [...question.authors];
  }
  if (name === "language") {
    return question.language === null ? [] : [question.language];
  }
  if (name === "type") {
    return [question.type];
  }
  if (name === "round" || name === "section") {
    return question.round === null ? [] : [question.round];
  }
  if (name === "id") {
    return [question.id];
  }
  if (name === "variant") {
    return question.variant === null ? [] : [question.variant];
  }
  if (name === "score") {
    return [String(question.score)];
  }
  return [...(question.extra[name] ?? [])];
}

function applyDefaults(
  question: QuestionModel,
  options: PlanOptions,
): QuestionModel {
  const fallbackTimer =
    options.defaultTimerMs !== undefined && options.defaultTimerMs > 0
      ? options.defaultTimerMs
      : null;
  const formatText =
    options.disableTextFormatting === true ? false : question.formatText;
  return {
    ...question,
    timerMs: question.timerMs ?? fallbackTimer,
    formatText,
  };
}

/**
 * The section screen V2 puts before a round. A real page, not a header: the
 * round's own block gives it comments and media, and the player adds stats.
 */
function sectionQuestion(
  round: RoundModel,
  allowTimer: boolean,
): QuestionModel {
  if (round.source !== null) {
    return {
      ...round.source,
      type: QuestionType.Section,
      round: round.id,
      score: 0,
      hiddenAtPlay: false,
      hiddenAtExport: true,
      timerMs: allowTimer ? round.source.timerMs : 0,
    };
  }
  const location = { file: "<section-screen>", line: 1, column: 1 };
  const attribute = (key: string, value: string): AstAttribute => ({
    key,
    rawKey: key,
    values: [value],
    location,
  });
  const attributes = [
    attribute("Question", round.name),
    attribute("Type", "Section"),
    attribute("ID", `section-${round.id}`),
    attribute("Points", "0"),
    attribute("HiddenAtExport", "true"),
  ];
  if (!allowTimer) {
    attributes.push(attribute("Timer", "0"));
  }
  const node: AstQuestion = { attributes, location };
  return createQuestion(
    node,
    {
      defaultLanguage: null,
      defaultPoints: 0,
      round: round.id,
      symbols: SYMBOLS,
    },
    [],
  );
}

/** The round-question V2 added after a round with a `Secret`. */
function secretQuestion(
  round: { readonly id: string },
  secret: string,
  text: string,
): QuestionModel {
  const location = { file: "<secret-question>", line: 1, column: 1 };
  const attribute = (key: string, value: string): AstAttribute => ({
    key,
    rawKey: key,
    values: [value],
    location,
  });
  const node: AstQuestion = {
    attributes: [
      attribute("Question", text),
      attribute("Answers", secret),
      attribute("Correct", secret),
      attribute("Type", "Open"),
      attribute("Points", "1"),
    ],
    location,
  };
  return createQuestion(
    node,
    {
      defaultLanguage: null,
      defaultPoints: 1,
      round: round.id,
      symbols: SYMBOLS,
    },
    [],
  );
}

export const DEFAULT_SEED = "pq";

export function planQuiz(quiz: QuizModel, options: PlanOptions = {}): QuizPlan {
  const authoredSeed = (options.seed ?? quiz.meta.seed ?? "").trim();
  const seed = authoredSeed.length > 0 ? authoredSeed : DEFAULT_SEED;
  const shuffleQuestions = options.shuffleQuestions ?? false;
  const shuffleRounds = options.shuffleRounds ?? false;
  const includeHidden = options.includeHidden ?? false;

  const diagnostics: Diagnostic[] = [];
  const rounds = quiz.rounds.filter((round) => round.questions.length > 0);
  const orderedRounds = shuffleRounds
    ? shuffleWith(rounds, derivedRng(seed, "rounds"))
    : rounds;

  const questions: QuestionModel[] = [];
  const plannedRounds: PlannedRound[] = [];

  for (const round of orderedRounds) {
    const visible = includeHidden
      ? round.questions
      : round.questions.filter((question) => !question.hiddenAtPlay);
    let shuffled = shuffleQuestions
      ? shuffleWith(visible, derivedRng(seed, `round:${round.id}`))
      : [...visible];
    if (options.groupBy !== undefined && options.groupBy.trim().length > 0) {
      const groups = [
        ...new Set(
          shuffled.map(
            (question) =>
              questionValues(question, options.groupBy ?? "")[0] ?? "",
          ),
        ),
      ];
      const order = shuffleWith(groups, derivedRng(seed, `group:${round.id}`));
      shuffled = shuffled.sort(
        (a, b) =>
          order.indexOf(questionValues(a, options.groupBy ?? "")[0] ?? "") -
          order.indexOf(questionValues(b, options.groupBy ?? "")[0] ?? ""),
      );
    }
    const placed = applyPlacement(shuffled, diagnostics);
    const poolSize = round.source?.pool ?? options.poolSize ?? null;
    const draw = drawPool(
      placed,
      poolSize,
      seed,
      round.id,
      options.balanceDifficulty === true,
    );
    if (poolSize !== null && draw.drawn.length === 0) {
      diagnostics.push(
        syntaxWarning(
          DiagnosticCodes.InvalidNumber,
          `Round "${round.name}" asks for ${poolSize} of its ${draw.available} questions, so it keeps them all.`,
          { suggestion: "Lower `Pool`, or add more questions." },
        ),
      );
    }
    const items = draw.questions.map((question) =>
      withVariants(applyDefaults(question, options), seed),
    );
    if (
      options.addMissingSectionScreens !== false &&
      !round.implicit &&
      round.name.trim().length > 0
    ) {
      items.unshift(
        applyDefaults(
          sectionQuestion(round, options.allowTimerOnSections === true),
          options,
        ),
      );
    }
    if (options.addSecretThemeQuestions === true && round.secret !== null) {
      items.push(
        secretQuestion(round, round.secret, options.secretQuestionText ?? ""),
      );
    }
    const playable = items.filter(
      (question) => question.type !== QuestionType.Section,
    );
    plannedRounds.push({
      id: round.id,
      name: round.name,
      secret: round.secret,
      index: questions.length,
      count: items.length,
      questionCount: playable.length,
      points: playable.reduce(
        (total, question) => total + questionMaxScore(question),
        0,
      ),
      pool: draw.drawn.length === 0 ? null : poolSize,
      drawn: draw.drawn,
      roundTimerMs: round.source?.roundTimerMs ?? options.roundTimerMs ?? null,
    });
    questions.push(...items);
  }

  const limited = limitQuestions(questions, plannedRounds, options.questionLimit);
  const maxScore = limited.questions.reduce(
    (total, question) => total + questionMaxScore(question),
    0,
  );

  return {
    seed,
    seedExplicit: authoredSeed.length > 0,
    buttons: quiz.start?.buttons ?? [],
    questions: limited.questions,
    rounds: limited.rounds,
    maxScore,
    // Sections are pages, not questions. Counts follow V2.
    total: limited.questions.filter(
      (question) => question.type !== QuestionType.Section,
    ).length,
    diagnostics,
  };
}
