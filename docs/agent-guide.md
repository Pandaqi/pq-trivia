# pq-trivia in one page

A quiz is one plain text file that ends in `.quiz`.

## The format

- `# Title` once, then settings, one per line: `key => value`.
- `## Round` starts a round, `### Question` a question.
- Settings sit directly under their heading. Other lines there belong to the question text.
- Several values: `a | b | c`. Things that belong together: `left :: right`.
- A long value: `#### answers` under a question, then one value per line.
- A setting on a round (`points`, `timer`, `type`, `grade`, `mode`, `media`) counts for all its questions.

Question settings you need most: `type`, `answers`, `correct`, `also-accept`, `explain`, `hint`, `points`, `media`.
Types: `open`, `choice`, `multiple`, `list`, `sort`, `rank`, `match`, `cloze`, `matrix`, `classification`, `parts`, `range`, `estimate`, `diagram`, `hotspot`, `odd-one-out`.
Without `type` it is guessed: `[blank]` is a cloze, `::` a match, otherwise open.

## Commands

| Command | Does |
|---|---|
| `pq-trivia new <id>` | Makes `<id>.quiz` to start from |
| `pq-trivia check <file>` | Finds mistakes: line, what, why, how to fix |
| `pq-trivia preview <file>` | Makes a page that plays on this computer |
| `pq-trivia export <file>` | The finished bundle: page, pictures, PDFs. Needs Chrome or Edge. `--zip`, `--site` |

Add `--json` for `{ ok, problems, data }`. Exit 0 is good, 1 a mistake in the quiz, 2 wrong use.

## In a web page

`<pq-trivia src="my.quiz" lang="en" mode="play"></pq-trivia>`, or `mount(element, { text })` from the package.

`mode` is `play`, `teach` (same as play for now), `test` (answers stay hidden) or `print` (paper).

## Three examples

Choose one:

```
# Planets
id => planets
language => en

### Which planet is closest to the sun?
type => choice
answers => Mercury | Venus | Mars
correct => Mercury
```

Type the answer, with a second spelling:

```
# Space

### Who was the first person on the moon?
answers => Neil Armstrong
also-accept => Armstrong

### The first moon landing was in [blank].
answers => 1969
```

Rounds, pairs and a range:

```
# Music night

## Bands
points => 2

### Match the artist to the album.
answers => The Beatles :: Abbey Road | Daft Punk :: Discovery

### In which year did the Berlin Wall fall?
type => range
answers => 1989
range => 1
```
