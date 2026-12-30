# Syntax

A quiz is a text file that ends in `.quiz`. `key => value` lines and a heading
ladder:

```txt
# The quiz title
## A round
### A question
#### a long list
```

That is the whole grammar. Everything below is optional.

Settings sit directly under their heading. Other lines there belong to the
question text. A setting after text is read as text.

## The header

```txt
# The Big Music Quiz
maker => Pandaqi
language => en
seed => vinyl-night
```

`# Title` names the quiz. Everything above the first question or round is the
header.

Any global setting also works here: `media-formats => jpg | png`,
`shuffle-questions => true`, `only-rounds => Round two`. The
[reference](reference.html) lists every header spelling and its config key.

If a page builds the player in code, the same key passed there wins over the
file.

## The seed

`seed => vinyl-night` fixes the order. The same text and the same seed build the
same plan: same rounds, same questions, same variants. Print and export read
that plan, so the paper matches the screen.

## A question

```txt
### Which superhero is called the Man of Steel?
type => choice
answers => Superman | Batman | Spider-Man
correct => Superman
points => 2
explain => Clark Kent, mild-mannered reporter.
```

- The `###` line is the question. Text under the settings adds to it.
- `answers` is a list. One answer means open, several mean choice, unless `type`
  says otherwise.
- `correct` marks the right ones. For list and sort, order matters.
- `explain` shows on the reveal and in the results.

A list can be written three ways, all equivalent:

```txt
answers => a | b | c
```

```txt
answers =>
  a
  b
  c
```

```txt
#### answers
a
b
c
```

Use whichever reads best. Inside a `####` block, a `|` is just a character.

## Rounds

```txt
## Warm-up

### ...
```

`## Name` starts a round. Questions before the first round go into a round
called `General`. `section => Warm-up` puts one question in a round without
starting a new one there.

One `#` means "start of the quiz". A second `#` is a second quiz, and one file
holds one quiz. The parser keeps the first title and warns about the second.

## Types

Pick one with `type`. Without it, one answer is open and several are choice.

| Type             | You write                                  | They do                                  |
| ---------------- | ------------------------------------------ | ---------------------------------------- |
| `open`           | one answer                                 | type it                                  |
| `choice`         | several answers                            | pick one                                 |
| `list`           | several answers                            | type them, any order                     |
| `range`          | one number                                 | type a number                            |
| `estimate`       | one number, `range => 500`                 | guess, close counts                      |
| `sort`           | answers in the right order                 | reorder all of them                      |
| `rank`           | answers in the right order                 | reorder, points per neighbouring pair    |
| `match`          | `left :: right`                            | connect the pairs                        |
| `cloze`          | `[blank]` in the question                  | fill the blanks                          |
| `matrix`         | `rows` plus a scale in `answers`           | answer every row                         |
| `parts`          | `parts => open :: Name :: 2`               | fill in each part                        |
| `classification` | `buckets` and `correct => item :: bucket`  | sort items into buckets                  |
| `diagram`        | `targets` and `correct => label :: target` | place labels on an image                 |
| `hotspot`        | one point per answer, `answers => 30,40`   | click the image                          |
| `odd-one-out`    | several answers, the odd one in `correct`  | pick it, then say why                    |
| `section`        | a round heading                            | turn the page                            |
| `start` / `end`  | a slide                                    | bookend the quiz                         |

### Numbers

`range` is the simple one: a number, with an error margin.

```txt
### In which year did the Berlin Wall fall?
type => range
answers => 1989
range => 0
```

`range => 2` accepts 1987 to 1991. `type => range` is implied by `range`, but
an explicit `type` wins.

`estimate` grades like `range` and adds a `unit` that is printed next to the
number but never graded. Writers often give it a wide margin.

```txt
### How far away is the moon?
type => estimate
answers => 384400
range => 500
unit => km
```

Add `slider => 380000..390000` for a slider. Add `suggest => 1969 | 1968` to
offer autocomplete suggestions while they type.

### Choice extras

`negate => true` flips the choice: `correct` lists the true statements, and the
player picks the one that is false. Good for "which one is not a planet".

```txt
### Which one is not a planet?
type => choice
answers => Mars | Venus | Pluto
correct => Mars | Venus
negate => true
```

`feedback` takes one line per answer and shows it after the reveal.

```txt
answers => Mars | Venus | Pluto
correct => Pluto
feedback => A rocky neighbour. | Also rocky. | Not a planet any more.
```

### Matrix

`rows` is one statement each. `answers` is the scale. `multiple => true`
allows more than one tick per row.

```txt
### Mark each claim.
type => matrix
answers => True | False
rows => The sky is blue | Water is dry
correct => True | False
```

No `answers` means the scale is `True | False`.

### Parts

Each part gets its own input and its own share of the points. The format is
`kind :: label :: weight`, with one `answers` line per part. Kinds are `open` and
`number`.

```txt
### Name the band and the singer.
type => parts
parts => open :: Band :: 2 | open :: Singer :: 1
answers => The Beatles
answers => Paul McCartney
```

### Classification

`buckets` names the groups. `correct` says where every answer goes.

```txt
### Put these in the right bucket.
type => classification
answers => Apple | Carrot
buckets => Fruit | Vegetable
correct => Apple :: Fruit | Carrot :: Vegetable
```

### Hotspot and diagram

Both work on an image. A point is `label @ x,y`, in percent of the image.

`hotspot` has one answer point per spot. `hit-radius` says how close a click must
land; the default is 8.

```txt
### Where is the lighthouse?
type => hotspot
media => map.png { alt="A coastline map" }
answers => 30,40
hit-radius => 6
```

`diagram` places named labels on named targets.

```txt
### Label the parts.
type => diagram
media => door.png { alt="A diagram of a door" }
answers => Handle | Hinge
targets => Handle spot @ 30,50 | Hinge spot @ 70,50
correct => Handle :: Handle spot | Hinge :: Hinge spot
```

### Odd one out

`correct` holds the odd answer. A second accepted answer is the reason, so the
pick and the reason each score half.

```txt
### Which one is not a planet?
type => odd-one-out
answers => Mars | Venus | Pluto
correct => Pluto
also-accept => pluto is a dwarf planet
```

## Media

```txt
media => crowd.jpg { alt="A packed hall", credit="Jane Doe" }
media => intro.mp3 { captions="intro.en.vtt", transcript="intro.txt" }
```

An answer that is only a file is shown as that media:

```txt
answers => photo.jpg | intro.mp3 | A text answer
```

Images lazy-load. Audio and video never autoplay with sound. Give every image
`alt` text; that is what a screen reader says. `captions` adds a WebVTT track,
`transcript` adds plain text under the player.

`play-limit => 1` lets a clip play once per question.

A parser cannot see the disk. Run `check <file>` and it checks every
local path, including answer media, posters, captions and transcripts. It also
reports images without `alt`.

Media paths resolve against the page, not the quiz file. Keep the page next to
the quiz, or set `media-address` when the files live somewhere else.

## Inline formatting

```txt
### **Bold**, *italic*, `code`, [link](https://example.com)
answers => ![A small photo](photo.jpg) | Second choice
```

Formatting becomes nodes, not HTML. Raw HTML is off by default.

An answer that starts with `!` is an answer-only line. An image
`![alt](src)` is left alone.

## Steps

Show a question in parts:

```txt
### Which year is this clip from?
media => intro.mp4
answers => 1969 | 1972 | 1975
steps => media | question | answers
```

- Step one shows the video. Step two brings the question. Step three brings the
  answers.
- A part stays. Step three still shows the video.
- Parts: `media`, `question`, `answers`, `comments`, `hints`, `sources`,
  `explanation`.
- `all` means everything that is left: `steps => media | all`.
- A part you do not name joins the last step, so the screen always ends complete.

Put an animation between two parts to say how the next one arrives:

```txt
steps => media | fade | question | slide-up | answers
```

The name stays in force until another one changes it. These are the same names
`transition` takes: `fade`, `slide-up`, `slide-left`, `slide-right`, `zoom-in`,
`zoom-out`, `flip-x`, `wipe`, `blur-in`, `shake`, `pulse`, `none`.

One list for the whole quiz lives in the header:

```txt
default-steps => media | question | answers
default-step-transition => fade
```

A question's own `steps` wins.

To move on: the **Next step** button, the next-question key, or a video that
finishes. Revealing the answer shows everything at once.

## Masks

```txt
### ?What the players read
answers => ?shown before | !shown after | $keep *as* written
```

`?` and `!` switch a question or an answer between the question view and the
answer view. `$` keeps a value exactly as typed.

## Time

```txt
timer => 1:30
round-timer => 10m
quiz-time => 45m
```

`timer` is one question. `default-timer` in the header covers questions without
one; `timer => 0` means no timer. `round-timer` puts one clock on a round.
`quiz-time` puts one on the whole quiz, and counts up when there is none.

When time runs out the question is marked expired and answers stay open.

## Languages

```txt
language => nl
id => north-sea-flood
sync-all => true
translation => other-id
```

`language` marks which translation a block belongs to. Blocks with the same `id`
are the same question in different languages. Without an `id`, questions line up
by position inside their round. `sync-all` copies properties the question left
alone from the root language.

One file per language: `questions.en.quiz`, `questions.nl.quiz`. The last
part before the extension is the language code.

See [languages](../guides/languages.html).

## Sources

```txt
source => https://example.com/study | The 1989 book, chapter 4
```

Small print under the question. Off on the start screen, where it would spoil a
quiz. Turn it on with `show-sources => true`.

## Flow

```txt
when => score >= 12
unlock => round-two
continue => onCorrect
```

- `when` hides a block until the expression is true. It understands
  `score >= 12`, `correct(question-id)`, `wrong(question-id)`,
  `answered(question-id)`, `round = "round-id"`, and `and`, `or`, `not`.
- `unlock` waits for a round ID.
- `continue` takes `always`, `onCorrect` or `onWrong`.

No `eval`, no `Function`. A bad expression keeps the question and leaves a
diagnostic.

## Widgets

```txt
script => widgets/map.html
height => 30em
print-fallback => Look at the map in the original quiz.
```

Sandboxed. They only run when the host sets `allowScripts: true`.
`print-fallback` is what paper says when the widget cannot print.

## Including files

```txt
include => banks/music.quiz
```

`bank.quiz#Bonus` takes one round. Includes are a CLI preprocessor. The browser never fetches a surprise file.

## Pools and difficulty

```txt
## Round three
pool => 10

### Who wrote Hey Jude?
answers => Paul McCartney
difficulty => 2
```

`pool => 10` draws ten of the round's questions. Seeded, so the same seed draws
the same ten, and the report says which ones. `balance-difficulty => true`
spreads the draw across `difficulty` tags instead of taking whatever the shuffle
gives. Difficulty runs 1 to 5, or `easy`, `medium`, `hard`.

## Variants

One line per slot. `{1}` and `{2}` in the text take the value picked for that
slot, so the same question comes back differently each play.

```txt
### In {1}, who sang {2}?
answers => Paul McCartney | Paul Simon
variants => 1969 | 1970
variants => Hey Jude | Let It Be
```

Picked from the seed. On screen and on paper it is the same value, because the
print sheet reads the plan.

## Host notes and teams

```txt
note => Ask the B-side first. Someone always knows it.
```

`note` is for the host. It never reaches the player view model and never gets
printed.

```txt
# Quiz night
streaks => true
scoring-preset => negative
negative-marking => 0.25
lifelines => 50/50 | extra-time | ask-room
teams => The Regulars | Quizzy McQuizface

### Bet on it?
wager => true
buzzer => true
answers => Yes
```

- `streaks` pays 1.5x from three right in a row and 2x from six.
- `scoring-preset => negative` costs a slice of the question for a wrong answer.
- A lifeline costs points, and restricted mode turns them off.
- `teams` keeps each team's own answers. Solo is still the default.
- `wager` lets a player bet points before the reveal.
- `buzzer` is for the live room: first correct answer wins.

## Hiding and ordering

```txt
hidden-at-play => true
hidden-at-export => true
place-at => 2
answers-order => shuffle
media-order => keep
```

`hidden-at-play` keeps a block out of the plan without deleting it.
`hidden-at-export` leaves it out of exports. `place-at`, `place-before` and
`place-after` fix the order. `answers-order` and `media-order` take `keep` or
`shuffle`. Choices are shuffled unless you say `keep`; every other answer keeps
its order. A question's own order wins over the quiz-wide shuffle, so one
question can keep its answers while the rest move. Answer order follows the
question, not the seed, so it stays the same in every export.

## Comments

```txt
// This line is not shown.
```

## Every attribute

The [reference](reference.html) is generated from
`src/core/syntax/attributeRegistry.ts`, the same table the parser and the wizard
use. If it is not there, it does not exist.
