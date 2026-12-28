# Exporting

Print the quiz on paper, or save it as a file another program can read. Both
read the same plan, so the order on paper matches the order on screen.

## From the page

Settings has an **Export** section and a **Print** section, on any screen. The
results screen keeps a Print button as a shortcut.

For a page you build yourself, the same downloads are functions:

```js
import {
  downloadQuizJson,
  downloadQuizHandout,
  downloadQuizCsv,
  downloadQuizGift,
  downloadQuizQti,
  downloadQuizGrades,
  downloadQuizTrivia,
} from "@pandaqi/pq-trivia";

downloadQuizJson(quiz);     // embedded JSON v3
downloadQuizHandout(quiz);  // one HTML file, answers included
downloadQuizCsv(quiz);      // one row per question
downloadQuizGift(quiz);     // Moodle
downloadQuizQti(quiz);      // Canvas
downloadQuizGrades(quiz);   // results so far, as CSV
downloadQuizTrivia(quiz);   // the source text back
```

Or use the controller:

```js
quiz.export.embedded();
quiz.export.csv();
quiz.export.gift();
quiz.export.qti();
quiz.export.grades(); // null before there is a plan
```

## From the CLI

The commands need the project on your computer. [Install](../appendix/install)
covers that once; the buttons above need none of it.

```bash
bun run src/cli/index.ts build quiz.trivia --format html --out quiz.html
bun run src/cli/index.ts build quiz.trivia --format html --answers --out handout.html
bun run src/cli/index.ts build quiz.trivia --format json --out quiz.json
bun run src/cli/index.ts build quiz.trivia --format gift --out quiz.gift
bun run src/cli/index.ts build quiz.trivia --format qti  --out quiz.xml
bun run src/cli/index.ts build quiz.trivia --format csv  --out questions.csv
```

| Output           | Use                                 |
| ---------------- | ----------------------------------- |
| Embedded JSON v3 | Offline packs, other tools          |
| Standalone HTML  | One file to email or host           |
| HTML + `--answers` | A handout for printing            |
| GIFT / QTI       | Moodle, Canvas, Blackboard          |
| CSV              | Spreadsheets, Kahoot/Quizlet import |
| Offline pack (`pack`) | USB stick, `file://`           |

## Paper matches the screen

Two exports of the same quiz with the same seed hold the same questions in the
same order. Nothing reshuffles on its own.

The print sheet is built from the plan, so the question order, the round order,
the answer order and the shuffled media all match the quiz. Print the answer
form before the quiz night and the letter boxes still match what people see.

Two details worth knowing:

- `AnswersOrder => shuffle` uses the question, not the seed. That question lists
  its answers the same way under every seed, on screen and on paper.
- Sort and rank print their starting shuffle on the form. The answer sheet
  prints the correct order, because that sheet is the key.

The seed is part of the plan, not of the export. Export from the quiz you just
played and you get the order people saw. Change the seed in the header or the
host config, and both the screen and the paper move together.

## Import

A spreadsheet or a Markdown file into Trivia Syntax:

```bash
bun run src/cli/index.ts import questions.csv --out quiz.trivia
bun run src/cli/index.ts import notes.md --format markdown --out quiz.trivia
```

CSV expects a header row. Markdown reads headings as questions and bullets as
answers. The importer reports columns it does not know instead of guessing.

## Count and check

```bash
bun run src/cli/index.ts stats questions/
```

Questions, rounds, points and types, without loading a browser.

## Sharing the order, not the answers

The settings panel copies a link with the seed and the order flags in it:
`?seed=music-night&shuffle=1`. Open it and you get the same plan. Answers never
travel in a URL.

```js
import { shareQuizUrl, copyQuizShareLink } from "@pandaqi/pq-trivia";

shareQuizUrl(quiz); // the full URL, or null outside a page
await copyQuizShareLink(quiz);
```

## Class analytics

One row per question across every attempt saved on the device: attempts,
answered, correct, correct percent, points and average points. The summary at
the top counts graded attempts and the average score.

```js
import { downloadQuizAttempts } from "@pandaqi/pq-trivia";

await downloadQuizAttempts(quiz); // false when nothing is saved
```

The settings panel has **Save class analytics**. The saved attempts are the same
records the resume prompt reads, so nothing is collected twice.

`analyticsCsv(attempts)` is the function behind it. It lives in
`src/core/export/analytics.ts` and is not part of `@pandaqi/pq-trivia/core`; import it
directly if you keep your own list of attempts.

## Grading a stack of answers

```bash
bun run src/cli/index.ts grade quiz.trivia --answers responses.json
bun run src/cli/index.ts grade quiz.trivia --answers responses.json --csv
```

`responses.json` is either a map of question id to response, or
`{ "responses": { … } }`.

## The JSON shape

```json
{
  "schemaVersion": 3,
  "meta": { "title": "Friday Night" },
  "questions": {
    "q1": {
      "type": "choice",
      "text": "Man of Steel?",
      "answers": [{ "id": "a1", "text": "Superman" }],
      "correct": ["a1"]
    }
  }
}
```

Answer ids come from content, not position. Shuffle a question and the ids stay
put.
