# Languages

This page is for a quiz that people read in more than one language, or for
changing the language of the buttons. A quiz in one language needs none of it.

Two things are translated, and they are separate:

- **Content**: `Language`, `Translation` and `SyncAll` in the quiz file.
- **Interface**: every label, button and status line, in the languages your
  build carries, with your own strings on top.

The file part comes first; the code blocks are for a page you build yourself.

## One file per language

Name the files so the language is in the name:

```txt
questions.en.quiz
questions.nl.quiz
```

That is the whole contract. The last part before the extension is the language
code. Both files need the same rounds in the same order, and their questions
must line up. If you leave the IDs out, questions are linked by position inside
their round. Answers survive the switch.

```ts
await quiz.load({
  type: "files",
  files: [
    { name: "questions.en.quiz", text: english },
    { name: "questions.nl.quiz", text: dutch },
  ],
});
quiz.languages(); // ["EN", "NL"]
quiz.setLanguage("NL");
```

Without JavaScript:

```html
<pq-trivia filenames="questions.en.quiz,questions.nl.quiz"></pq-trivia>
```

The V2 naming pattern works too:
`<pq-trivia filename="questions" file-extensions="trivia">` loads
`questions-0.quiz`, `questions-1.quiz`, and so on.

## Two languages in one file

Give both questions the same `id` and a different `language`:

```txt
### When did the North Sea Flood happen?
id => north-sea-flood
language => en
answers => 1953

### Wanneer was de watersnoodramp?
id => north-sea-flood
language => nl
answers => 1953
```

The `id` is the link, so the order does not have to match. `translation =>
some-id` is an explicit pointer for the rare case where the ID itself is
translated.

## Choosing the language

```ts
const quiz = createQuiz({
  config: {
    languageDefault: "NL",
    languages: ["NL", "EN"],
  },
});
```

- `languageDefault` is the root: shown first, and the one translations copy
  properties from. It fills untagged questions and files; a file's own
  `language` header still names that file's language.
- `languages` is a shortlist. Leave it out and every language found in the
  files is available.
- `quiz.languages()` lists what actually loaded.
- `quiz.setLanguage("EN")` switches the whole quiz. `L` does the same from the
  keyboard, and the start screen shows a picker when there is more than one.

Answers, revealed answers, hints and the current question survive the switch.
Question IDs are shared, so saved attempts work too.

## Sharing properties between translations

```ts
createQuiz({ config: { syncAll: true } });
```

A translation keeps its own text, answers and hints. Everything it leaves at the
default (score, timer, media, layout, background, colour scheme, classes,
grading, placement, flow) is copied from the root language. `sync-all => true`
asks for the same for one question; `sync-all => false` opts one question out.

## The interface

The default build carries every file in `src/i18n/locales/`. Pick the language
with `languageDefault`, or switch with `setLanguage`; the interface follows.
Build with `--languages` to ship only the ones you need, including none. See
[builds](../appendix/builds).

Settings has two dropdowns. The first picks the quiz language, from the files
you loaded. The second picks the interface language, from the ones this build
carries. Leave the second on "Same as quiz" and the buttons follow the quiz.
The interface choice is remembered across reloads, like the layout, including
"Same as quiz". It also wins over `uiLanguage` from the host. A reader who
picked German keeps German, even when the page ships a different default.

A site that passes `lang` wins over all of that, and the second dropdown goes
away. See [inside a site](../appendix/api/create-quiz#inside-a-site).

| Code    | Language            |
| ------- | ------------------- |
| `en`    | English             |
| `nl`    | Dutch               |
| `de`    | German              |
| `fr`    | French              |
| `es`    | Spanish             |
| `it`    | Italian             |
| `pl`    | Polish              |
| `pt-br` | Portuguese (Brazil) |

### Codes and regions

Short codes are the canonical ones. One set of Dutch strings serves both the
Netherlands and Belgium, so there is no `nl-nl`. A region gets its own file only
when the text really differs, which Portuguese does.

Every tag still resolves:

- `pt`, `pt-BR` and `pt_br` all find `pt-br`.
- `nl-BE` finds `nl`.
- `de-AT` finds `de`.

Content works the same way: `language => pt-br` and `questions.pt-br.quiz`
both load as `PT-BR`.

### Override any string

```ts
createQuiz({
  config: {
    languageDefault: "NL",
    translations: {
      nl: {
        next: "Verder",
        startKicker: "Quizavond",
      },
    },
  },
});
```

A missing key shows the key itself. No language silently fills in for another.

```ts
quiz.t("next"); // "Volgende"
quiz.t("pointsLabel", { points: 2, unit: quiz.t("point_few") });
```

Counts name one of three keys: `point_one`, `point_few`, `point_other`.
Polish draws the line at 2–4 and 22–24. A language with a single plural word
repeats it in `_few` and `_other`, so the key is always there.

### Keys worth knowing

| Key                             | Default                        | Translation                             |
| ------------------------------- | ------------------------------ | --------------------------------------- |
| `next` / `previous`             | Next / Previous                | Volgende / Vorige                       |
| `play`                          | Play the questions!            | Speel de quiz!                          |
| `settings`                      | Settings                       | Instellingen                            |
| `results`                       | Results                        | Resultaten                              |
| `correct` / `wrong` / `skipped` | Correct / Wrong / Skipped      | Juist / Fout / Overgeslagen             |
| `questionOf`                    | Question {index} of {total}    | Vraag {index} van {total}               |
| `roundNumber`                   | Round {number}                 | Ronde {number}                          |
| `theme`                         | Theme: {theme}                 | Thema: {theme}                          |
| `timeUp`                        | Time is up. Answers stay open. | De tijd is om. Antwoorden blijven open. |
| `resumeTitle`                   | You have an unfinished attempt | Je hebt een onafgemaakte poging         |
| `bandExcellent`                 | Excellent                      | Uitstekend                              |
| `lockedTitle`                   | Locked quiz                    | Beveiligde quiz                         |

The full table is in `src/i18n/locales/en.ts`. Keys are stable; hosts may use
them in `translations`.

## What is translated and what is not

Question text, answers, hints, sources and explanations are content. They come
from the file in the language you wrote; nothing is machine-translated. Only the
interface, the generated secret question and validation messages have
dictionaries.
