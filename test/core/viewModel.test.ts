import { InteractivePolicy, nextCheck } from "../../src/core/session/policies";
import { describe, expect, test } from "bun:test";
import { buildAnswers } from "../../src/core/values/answerView";
import { InlineKind } from "../../src/core/format/inline";
import { MediaKind } from "../../src/core/values/media";
import { ScoringMethod } from "../../src/core/model/question";
import { buildQuiz } from "../../src/core/model/quiz";
import { planQuiz } from "../../src/core/plan/plan";
import {
  createSessionState,
  PlayMode,
  progressOf,
  sessionReducer,
} from "../../src/core/session/session";
import { questionScreen } from "../../src/core/session/viewModel";

const plan = planQuiz(
  buildQuiz(`### Pick one
type => choice
answers => A | B | C
correct => A
points => 2

### Fill [blank] and [blank].
type => cloze
answers => one | two
points => 4
scoring => partial
`),
);

const first = plan.questions[0];
if (first === undefined) {
  throw new Error("fixture lost its question");
}

function view(): Parameters<typeof questionScreen>[2] {
  return {
    index: 0,
    total: plan.questions.length,
    progress: progressOf(createSessionState()),
    roundName: null,
    roundSecret: null,
    roundNumber: null,
    roundPosition: 0,
    roundQuestionCount: plan.questions.length,
    roundPoints: 0,
    seed: plan.seed,
    isRoundStart: false,
    authorsDiverse: false,
    categoriesDiverse: false,
  };
}

function loaded(): ReturnType<typeof createSessionState> {
  return sessionReducer(
    createSessionState(),
    { type: "load/success", plan },
    0,
  );
}

describe("answer content", () => {
  test("markdown, links and images survive in answers", () => {
    const quiz = planQuiz(
      buildQuiz(
        `### Pick
type => choice
answers => **Bold** [link](https://example.com) | shot.png | ![tiny](dot.svg)
answers-order => keep
`,
      ),
    );
    const question = quiz.questions[0];
    if (question === undefined) {
      throw new Error("fixture lost its question");
    }
    const screen = questionScreen(question, loaded(), view());
    const kinds = (index: number): string[] =>
      screen.answers[index]?.nodes.map((node) => node.kind) ?? [];

    expect(kinds(0)).toContain(InlineKind.Strong);
    expect(kinds(0)).toContain(InlineKind.Link);
    expect(kinds(2)).toContain(InlineKind.Image);
    expect(screen.answers[1]?.media?.path).toBe("shot.png");
    expect(screen.answers[1]?.media?.kind).toBe(MediaKind.Image);
    expect(screen.answers[0]?.media).toBeNull();
  });

  test("a media answer is correct by path, not by its alt text", () => {
    const quiz = planQuiz(
      buildQuiz(`### Pick the map
type => choice
answers => map.png { alt="A map" } | other.png
correct => map.png
`),
    );
    const question = quiz.questions[0];
    if (question === undefined) {
      throw new Error("fixture lost its question");
    }
    const answers = buildAnswers(question, true, {}, 0);
    expect(answers[0]?.correct).toBe(true);
    expect(answers[1]?.correct).toBe(false);
  });
});

describe("answer order", () => {
  const shown = (attributes: string) => {
    const [question] = planQuiz(buildQuiz(`### Which\n${attributes}answers => A | B | C | D | E | F\n`)).questions;
    return buildAnswers(question!, false, {}, 0).map((answer) => answer.text);
  };
  const written = ["A", "B", "C", "D", "E", "F"];

  test("choices are shuffled unless the quiz says otherwise", () => {
    expect(shown("")).not.toEqual(written);
    expect(shown("").sort()).toEqual(written);
  });

  test("answers-order => keep holds the written order", () => {
    expect(shown("answers-order => keep\n")).toEqual(written);
  });

  test("a list is not a choice and keeps its order", () => {
    expect(shown("type => list\n")).toEqual(written);
  });
});

describe("question options", () => {
  const plan = planQuiz(
    buildQuiz(
      `### Shuffle these
type => choice
answers => A | B | C | D
correct => A
answers-order => shuffle
media-order => shuffle
media => one.png | two.png
`,
    ),
  );
  const question = plan.questions[0];
  if (question === undefined) {
    throw new Error("fixture lost its question");
  }

  test("AnswersOrder => shuffle really shuffles, the same way every time", () => {
    const first = questionScreen(question, loaded(), view()).answers.map(
      (answer) => answer.text,
    );
    const second = questionScreen(question, loaded(), view()).answers.map(
      (answer) => answer.text,
    );
    expect(first).toEqual(second);
    expect(first).not.toEqual(["A", "B", "C", "D"]);
    expect([...first].sort()).toEqual(["A", "B", "C", "D"]);
  });

  test("MediaOrder => shuffle applies to media", () => {
    const screen = questionScreen(question, loaded(), view());
    expect(screen.media.map((item) => item.path)).toEqual([
      "two.png",
      "one.png",
    ]);
  });

  test("FormatText => false leaves text alone", () => {
    const quiz = planQuiz(
      buildQuiz(
        `### **Not bold**
answers => **Not bold** | $photo.png
format-text => false
`,
      ),
    );
    const plain = quiz.questions[0];
    if (plain === undefined) {
      throw new Error("fixture lost its question");
    }
    const screen = questionScreen(plain, loaded(), view());
    expect(screen.formatText).toBe(false);
    expect(screen.title.map((node) => node.kind)).toEqual([InlineKind.Text]);
    expect(screen.answers[0]?.nodes[0]?.kind).toBe(InlineKind.Text);
    expect(screen.answers[1]?.media).toBeNull();
  });

  test("audio and video answers are recognised by extension", () => {
    const quiz = planQuiz(
      buildQuiz(
        `### Pick
type => choice
answers => song.mp3 | clip.mp4 | cover.webp | text
answers-order => keep
`,
      ),
    );
    const mediaQuestion = quiz.questions[0];
    if (mediaQuestion === undefined) {
      throw new Error("fixture lost its question");
    }
    const screen = questionScreen(mediaQuestion, loaded(), view());
    expect(
      screen.answers.map((answer) =>
        answer.media === null ? null : answer.media.kind,
      ),
    ).toEqual([MediaKind.Audio, MediaKind.Video, MediaKind.Image, null]);
  });
});

describe("answer points", () => {
  test("question mode carries no points in the view model", () => {
    const screen = questionScreen(first, loaded(), view());
    expect(screen.answers.map((answer) => answer.points)).toEqual([
      null,
      null,
      null,
    ]);
    expect(screen.answers.map((answer) => answer.correct)).toEqual([
      null,
      null,
      null,
    ]);
  });

  test("answer mode puts the score on the correct answer only", () => {
    const state = sessionReducer(
      loaded(),
      { type: "mode/set", mode: PlayMode.Answers },
      0,
    );
    const screen = questionScreen(first, state, view());
    expect(screen.answers.map((answer) => answer.points)).toEqual([
      2,
      null,
      null,
    ]);
  });

  test("media folders, formats and link prefixes follow the config", () => {
    const mediaPlan = planQuiz(
      buildQuiz(`### Look
media => photo.jpg | https://example.test/loud.png
`),
    );
    const question = mediaPlan.questions[0];
    if (question === undefined) {
      throw new Error("media fixture lost its question");
    }
    const screen = questionScreen(
      question,
      createSessionState(),
      {
        index: 0,
        total: 1,
        progress: progressOf(createSessionState()),
        roundName: null,
        roundSecret: null,
        roundNumber: null,
        roundPosition: 0,
        roundQuestionCount: 1,
        roundPoints: 1,
        seed: "pq",
        isRoundStart: false,
        authorsDiverse: false,
        categoriesDiverse: false,
      },
      { subFolderMedia: "media/", mediaFormats: ["png"] },
    );
    expect(screen.media.map((item) => item.path)).toEqual([
      "media/photo.jpg",
      "https://example.test/loud.png",
    ]);
    expect(screen.media.map((item) => item.kind)).toEqual([
      MediaKind.File,
      MediaKind.Image,
    ]);
  });

  test("partial scoring splits the points between correct answers", () => {
    const cloze = plan.questions[1];
    if (cloze === undefined) {
      throw new Error("fixture lost its question");
    }
    const state = sessionReducer(
      loaded(),
      { type: "mode/set", mode: PlayMode.Answers },
      0,
    );
    expect(cloze.scoring).toBe(ScoringMethod.Partial);
    expect(
      questionScreen(cloze, state, view()).answers.map((a) => a.points),
    ).toEqual([2, 2]);
  });
});

describe("suggestions", () => {
  test("only Suggest feeds autocomplete, never AlsoAccept", () => {
    const quiz = planQuiz(
      buildQuiz(
        `### Who painted this?
answers => Vincent van Gogh
also-accept => Van Gogh | Vincent
`,
      ),
    );
    const question = quiz.questions[0];
    if (question === undefined) {
      throw new Error("fixture lost its question");
    }
    expect(
      questionScreen(question, createSessionState(), view()).suggestions,
    ).toEqual([]);
  });

  test("an explicit Suggest list is the only list offered", () => {
    const quiz = planQuiz(
      buildQuiz(
        `### Who painted this?
answers => Vincent van Gogh
suggest => Van Gogh | Vincent
`,
      ),
    );
    const question = quiz.questions[0];
    if (question === undefined) {
      throw new Error("fixture lost its question");
    }
    expect(
      questionScreen(question, createSessionState(), view()).suggestions,
    ).toEqual(["Van Gogh", "Vincent"]);
  });
});

describe("question numbers", () => {
  test("a question starts with its number", () => {
    expect(questionScreen(first, loaded(), view()).numberPrefix).toBe("1. ");
  });

  test("the number is the playable one, not the raw index", () => {
    const screen = questionScreen(first, loaded(), { ...view(), number: 7 });
    expect(screen.numberPrefix).toBe("7. ");
  });

  test("a round screen wears the round's number", () => {
    const rounds = planQuiz(
      buildQuiz(`## Round two

### Who is superman?
answers => Clark Kent
`),
    );
    const section = rounds.questions[0];
    if (section === undefined) {
      throw new Error("fixture lost its section screen");
    }
    const screen = questionScreen(section, loaded(), {
      ...view(),
      roundNumber: 2,
    });
    expect(screen.numberPrefix).toBe("2. ");
  });

  test("QuestionNumbers => false leaves the title bare", () => {
    const screen = questionScreen(first, loaded(), {
      ...view(),
      numbers: false,
    });
    expect(screen.numberPrefix).toBe("");
  });
});

describe("masks: ? is for the question view, ! for the answer view", () => {
  const masked = planQuiz(
    buildQuiz(`### Who sings this
answers => Darlene Love
media => ?before.webp | !after.webp | always.webp
comment => ?Listen well. | !She did.
`),
  ).questions[0]!;

  const seen = (mode: PlayMode) => {
    const screen = questionScreen(masked, { ...createSessionState(), mode }, view());
    return {
      media: screen.media.map((m) => m.path),
      comments: screen.comments.map((n) => ("text" in n ? n.text : "")),
    };
  };

  test("asking shows nothing that gives it away", () => {
    expect(seen(PlayMode.Questions)).toEqual({
      media: ["before.webp", "always.webp"],
      comments: ["Listen well."],
    });
  });

  test("the answer view swaps them", () => {
    expect(seen(PlayMode.Answers)).toEqual({
      media: ["after.webp", "always.webp"],
      comments: ["She did."],
    });
  });
});

describe("showing the answer never traps the player", () => {
  const asking = { ...loaded(), index: 0, interactive: true };

  test("unanswered and open, Next asks for an answer", () => {
    expect(nextCheck(asking, InteractivePolicy.Required).issues.length).toBeGreaterThan(0);
  });

  test("once revealed there is nothing left to answer, so Next moves on", () => {
    const revealed = { ...asking, revealed: [plan.questions[0]!.id] };
    expect(nextCheck(revealed, InteractivePolicy.Required)).toEqual({ issues: [], blocked: false });
  });
});
