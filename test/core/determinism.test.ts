/**
 * One seed, one quiz.
 *
 * The player, the print sheet and the exports all read the same plan. These
 * tests pin that down: build the quiz twice with the same seed and every
 * question, round and answer must come back in the same order.
 */

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import {
  buildPrintModel,
  PrintPageKind,
} from "../../src/core/export/printModel";
import { visiblePlan } from "../../src/core/export/visible";
import { QuestionType } from "../../src/core/model/question";
import { derivedRng, shuffleAway } from "../../src/core/plan/shuffle";
import type { QuizPlan } from "../../src/core/plan/plan";
import { createQuiz } from "../../src/core/quiz";
import { ScreenKind } from "../../src/core/session/viewModel";

const TEXT = `Title => Seed test
Seed => night-one
ShuffleQuestions => true
ShuffleRounds => true

## Alpha

Question => Pick one.
Type => Choice
Answers => Alpha | Bravo | Charlie | Delta
Correct => Bravo
AnswersOrder => shuffle

Question => Put these in order.
Type => Sort
Answers => First | Second | Third | Fourth

Question => Rank these.
Type => Rank
Answers => One | Two | Three | Four

Question => Which year?
Type => Range
Answers => 1989
Range => 1
Media => one.png
Media => two.png
MediaOrder => shuffle

## Beta

Question => Pick another.
Type => Choice
Answers => Echo | Foxtrot | Golf | Hotel
Correct => Golf
AnswersOrder => shuffle

Question => Type the city.
Answers => Berlin

Question => A hint question.
Answers => 42
Type => Range
Hint => It is a number.

Question => Last one.
Answers => Yes | No
Type => Choice
Correct => No
`;

type LoadedQuiz = ReturnType<typeof createQuiz>;

async function load(seed?: string): Promise<LoadedQuiz> {
  const quiz = createQuiz(seed === undefined ? {} : { config: { seed } });
  await quiz.load({ type: "text", text: TEXT });
  return quiz;
}

let first: LoadedQuiz;
let second: LoadedQuiz;

beforeAll(async () => {
  first = await load();
  second = await load();
});

afterAll(() => {
  first.destroy();
  second.destroy();
});

function planOf(quiz: ReturnType<typeof createQuiz>): QuizPlan {
  const plan = quiz.state.plan;
  if (plan === null) {
    throw new Error("the quiz did not build a plan");
  }
  return plan;
}

/** Everything that decides what a player sees, in order. */
function fingerprint(plan: QuizPlan) {
  return {
    seed: plan.seed,
    maxScore: plan.maxScore,
    rounds: plan.rounds.map((round) => ({
      id: round.id,
      name: round.name,
      count: round.count,
    })),
    questions: plan.questions.map((question) => ({
      id: question.id,
      round: question.round,
      type: question.type,
      score: question.score,
      timerMs: question.timerMs,
      text: question.text.map((value) => value.text),
      answers: question.answers.map((value) => value.text),
      correct: question.correct.map((value) => value.text),
      media: question.media.map((value) => value.path),
    })),
  };
}

function printed(plan: QuizPlan, quiz: ReturnType<typeof createQuiz>) {
  const meta = quiz.meta;
  if (meta === null) {
    throw new Error("the quiz has no meta");
  }
  return buildPrintModel(visiblePlan(plan), meta);
}

function printedQuestions(document: ReturnType<typeof buildPrintModel>) {
  return document.pages
    .filter((page) => page.kind === PrintPageKind.Question)
    .flatMap((page) => page.questions);
}

function printsOnPaper(plan: QuizPlan): string[] {
  return visiblePlan(plan)
    .questions.filter(
      (question) =>
        !question.printFlags.some(
          (flag) => flag.trim().toLowerCase() === "hide",
        ),
    )
    .map((question) => question.id);
}

describe("one seed, one quiz", () => {
  test("the same seed builds exactly the same plan", () => {
    expect(fingerprint(planOf(first))).toEqual(fingerprint(planOf(second)));
  });

  test("the header seed is the seed the plan uses", () => {
    expect(planOf(first).seed).toBe("night-one");
  });

  test("a host seed wins over the header", async () => {
    const quiz = await load("host-seed");
    expect(planOf(quiz).seed).toBe("host-seed");
  });

  test("no seed still means the same quiz every time", async () => {
    const bare = TEXT.replace("Seed => night-one", "");
    const build = async () => {
      const quiz = createQuiz();
      await quiz.load({ type: "text", text: bare });
      const plan = planOf(quiz);
      quiz.destroy();
      return plan;
    };
    expect(fingerprint(await build())).toEqual(fingerprint(await build()));
  });

  test("the seed really shuffles something", async () => {
    const plain = createQuiz({
      config: { shuffleQuestions: false, shuffleRounds: false },
    });
    await plain.load({ type: "text", text: TEXT });
    const author = planOf(plain).questions.map((question) => question.id);
    plain.destroy();

    expect(planOf(first).questions.map((question) => question.id)).not.toEqual(
      author,
    );

    const other = await load("another-night");
    expect(planOf(first).questions.map((q) => q.id)).not.toEqual(
      planOf(other).questions.map((q) => q.id),
    );
    other.destroy();
  });
});

describe("paper follows the player", () => {
  test("print is byte-for-byte the same for the same seed", () => {
    const docA = printed(planOf(first), first);
    const docB = printed(planOf(second), second);
    expect(docA).toEqual(docB);
    expect(docA.seed).toBe("night-one");
  });

  test("questions print in the plan's order, round by round", () => {
    const plan = planOf(first);
    const doc = printed(plan, first);
    expect(printedQuestions(doc).map((question) => question.id)).toEqual(
      printsOnPaper(plan),
    );

    const roundPages = doc.pages.filter(
      (page) => page.kind === PrintPageKind.Round,
    );
    expect(roundPages.map((page) => page.roundName)).toEqual(
      visiblePlan(plan).rounds.map((round) => round.name),
    );
  });

  test("every printed question sits in its own round", async () => {
    const plan = planOf(first);
    const byId = new Map(
      plan.questions.map((question) => [question.id, question]),
    );
    for (const question of printedQuestions(printed(plan, first))) {
      const source = byId.get(question.id);
      const round = plan.rounds.find((entry) => entry.id === source?.round);
      expect(question.roundName).toBe(round?.name ?? null);
    }
  });

  test("the answer form lists choices in the order the screen shows them", async () => {
    const plan = planOf(first);
    const pageById = new Map(
      printedQuestions(printed(plan, first)).map((question) => [
        question.id,
        question,
      ]),
    );
    for (let index = 0; index < plan.questions.length; index += 1) {
      const question = plan.questions[index];
      if (
        question === undefined ||
        question.type === QuestionType.Section ||
        question.type === QuestionType.Sort ||
        question.type === QuestionType.Rank
      ) {
        continue;
      }
      first.goTo(index);
      const screen = first.currentScreen();
      if (screen === null || screen.kind !== ScreenKind.Question) {
        continue;
      }
      const page = pageById.get(screen.id);
      expect(page?.answers.map((answer) => answer.text)).toEqual(
        screen.answers.map((answer) => answer.text),
      );
    }
  });

  test("sort and rank start in the same order on paper as on screen", async () => {
    const plan = planOf(first);
    const pageById = new Map(
      printedQuestions(printed(plan, first)).map((question) => [
        question.id,
        question,
      ]),
    );
    const sorted = plan.questions.filter(
      (question) =>
        question.type === QuestionType.Sort ||
        question.type === QuestionType.Rank,
    );
    expect(sorted.length).toBe(2);
    for (const question of sorted) {
      first.goTo(plan.questions.indexOf(question));
      const screen = first.currentScreen();
      if (screen === null || screen.kind !== ScreenKind.Question) {
        continue;
      }
      const start = shuffleAway(
        screen.answers,
        derivedRng(screen.id, "sort-start"),
      ).map((answer) => answer.text);
      const page = pageById.get(question.id);
      expect(page?.answers.map((answer) => answer.text)).toEqual(start);
      expect(start).not.toEqual(question.answers.map((answer) => answer.text));
    }
  });

  test("a shuffled media list prints in the screen's order", async () => {
    const plan = planOf(first);
    const doc = printed(plan, first);
    const question = plan.questions.find(
      (entry) => entry.media.length > 1 && entry.mediaOrder !== null,
    );
    if (question === undefined) {
      throw new Error("the fixture lost its shuffled media question");
    }
    first.goTo(plan.questions.indexOf(question));
    const screen = first.currentScreen();
    if (screen === null || screen.kind !== ScreenKind.Question) {
      throw new Error("expected a question screen");
    }
    const page = printedQuestions(doc).find(
      (entry) => entry.id === question.id,
    );
    expect(page?.media.map((media) => media.path)).toEqual(
      screen.media.map((media) => media.path),
    );
  });

  test("the form and the answer key letter the same options", async () => {
    const plan = planOf(first);
    const meta = first.meta;
    if (meta === null) {
      throw new Error("the quiz has no meta");
    }
    const form = buildPrintModel(visiblePlan(plan), meta, {
      variant: "form",
    });
    const key = buildPrintModel(visiblePlan(plan), meta, {
      variant: "answers",
    });
    const keyById = new Map(
      printedQuestions(key).map((question) => [question.id, question]),
    );
    for (const question of printedQuestions(form)) {
      if (
        question.type === QuestionType.Sort ||
        question.type === QuestionType.Rank
      ) {
        continue;
      }
      const keyQuestion = keyById.get(question.id);
      expect(keyQuestion).toBeDefined();
      expect(question.answers.map((answer) => answer.text)).toEqual(
        keyQuestion?.answers.map((answer) => answer.text) ?? [],
      );
    }
  });

  test("the answer key keeps the authored order for sort and rank", async () => {
    const plan = planOf(first);
    const meta = first.meta;
    if (meta === null) {
      throw new Error("the quiz has no meta");
    }
    const answers = buildPrintModel(visiblePlan(plan), meta, {
      variant: "answers",
    });
    const pageById = new Map(
      printedQuestions(answers).map((question) => [question.id, question]),
    );
    for (const question of plan.questions.filter(
      (entry) =>
        entry.type === QuestionType.Sort || entry.type === QuestionType.Rank,
    )) {
      expect(pageById.get(question.id)?.answers.map((a) => a.text)).toEqual(
        question.answers.map((answer) => answer.text),
      );
    }
  });
});

describe("exports follow the same plan", () => {
  test("gift, qti and csv are the same for the same seed", () => {
    expect(first.export.gift()).toBe(second.export.gift());
    expect(first.export.qti()).toBe(second.export.qti());
    expect(first.export.csv()).toBe(second.export.csv());
  });

  test("gift writes one block per printed question, in order", async () => {
    const plan = planOf(first);
    const gift = first.export.gift();
    const blocks = gift.match(/::Q\d+::/g) ?? [];
    expect(blocks.length).toBe(printsOnPaper(plan).length);
  });
});
